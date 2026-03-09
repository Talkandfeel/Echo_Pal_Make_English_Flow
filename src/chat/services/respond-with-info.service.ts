import { Injectable, OnDestroy, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { ChatService } from '../../services/chat.service';
import { TimerService } from '../../services/timer.service';
import { SpeechService } from '../../services/speech.service';
import { ChatStateService, RespondWithInfoState } from './chat-state.service';
import { Message } from '../../app.models';

@Injectable()
export class RespondWithInfoService implements OnDestroy {
  private chatService = inject(ChatService);
  private timerService = inject(TimerService);
  private speechService = inject(SpeechService);
  private state = inject(ChatStateService);

  private subs = new Subscription();
  private isInitialPrep = false;
  private justSpokeQ10FirstTime = false;
  private isSpeakingDirections = false;

  constructor() {
    this.subs.add(this.timerService.preparationFinished$.subscribe(() => this.onPreparationFinished()));
    this.subs.add(this.speechService.speechEnd$.subscribe(() => this.onSpeechEnd()));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  async startSession(): Promise<void> {
    this.state.isLoading.set(true);
    try {
      const infoData = await this.chatService.generateInfoPractice();
      if (this.state.practiceMode() !== 'respond-with-info') return;

      const newState: RespondWithInfoState = {
        tableTitle: infoData.tableTitle,
        tableMarkdown: infoData.tableMarkdown,
        questions: infoData.questions,
        userAnswers: [],
        currentQuestionIndex: 0,
        isInitialPreparationDone: false
      };
      this.state.respondWithInfoState.set(newState);

      // Speak the directions. The timer will be started by onSpeechEnd.
      this.isSpeakingDirections = true;
      const testDirections = "In this part of the test, you will answer three questions based on the information provided. You will have 45 seconds to read the information before the questions begin. Begin preparing now.";
      this.speechService.speak(testDirections);

    } catch (error) {
      console.error('Error starting "Respond with Info" session:', error);
      const errorMessage: Message = { role: 'model', text: 'Sorry, I had trouble starting the session. Please try again.' };
      this.state.setConversation([errorMessage]);
    } finally {
      this.state.isLoading.set(false);
    }
  }

  async processAnswer(transcript: string): Promise<void> {
    const rwiState = this.state.respondWithInfoState();
    if (!rwiState) return;

    const updatedAnswers = [...rwiState.userAnswers, transcript];
    const nextIndex = rwiState.currentQuestionIndex + 1;

    this.state.respondWithInfoState.update(s => s ? { ...s, userAnswers: updatedAnswers, currentQuestionIndex: nextIndex } : null);

    if (nextIndex >= rwiState.questions.length) {
      await this.finishSession(rwiState, updatedAnswers);
    } else {
      this.startQuestionSequence(nextIndex);
    }
  }

  private onPreparationFinished(): void {
    const rwiState = this.state.respondWithInfoState();
    if (!rwiState || this.state.practiceMode() !== 'respond-with-info') return;

    if (this.isInitialPrep) {
      this.isInitialPrep = false; // Consume the flag
      this.state.respondWithInfoState.update(s => s ? { ...s, isInitialPreparationDone: true } : null);
      this.startQuestionSequence(0);
      return;
    }

    const responseTime = rwiState.currentQuestionIndex < 2 ? 15 : 30; // Q8, Q9 = 15s. Q10 = 30s.
    this.timerService.startResponding(responseTime);
    this.speechService.startRecording();
  }

  private onSpeechEnd(): void {
    const rwiState = this.state.respondWithInfoState();
    if (!rwiState || this.state.practiceMode() !== 'respond-with-info' || this.state.isLoading()) return;

    // Handle the end of the initial test directions speech.
    if (this.isSpeakingDirections) {
      this.isSpeakingDirections = false; // Consume the flag
      this.isInitialPrep = true;
      this.timerService.startPreparation(45);
      return;
    }

    // This logic handles the timed preparation *after* a question has been spoken.
    if (rwiState.currentQuestionIndex < rwiState.questions.length) {
      // Special handling for Q10 (index 2), which must be spoken twice.
      if (rwiState.currentQuestionIndex === 2 && !this.justSpokeQ10FirstTime) {
        this.justSpokeQ10FirstTime = true;
        // Speak it again after a short delay by re-adding the message to the conversation
        setTimeout(() => {
          if (this.state.practiceMode() === 'respond-with-info') {
             const questionMessage: Message = {
              role: 'model',
              text: rwiState.questions[2],
            };
            this.state.addMessage(questionMessage);
          }
        }, 800);
        return; // Don't start the prep timer yet.
      }

      if (this.justSpokeQ10FirstTime) {
        this.justSpokeQ10FirstTime = false; // Reset for next session
      }
      this.timerService.startPreparation(3);
    }
  }

  private startQuestionSequence(index: number): void {
    const rwiState = this.state.respondWithInfoState();
    if (!rwiState) return;
    const questionText = rwiState.questions[index];
    const questionMessage: Message = {
      role: 'model',
      text: questionText,
    };
    this.state.addMessage(questionMessage);
    // The component's effect will now handle speaking this message.
  }

  private async finishSession(currentState: RespondWithInfoState, finalAnswers: string[]): Promise<void> {
    this.state.isLoading.set(true);
    try {
        const feedbackMessage = await this.chatService.getFeedbackForInfoResponses(
            currentState.tableMarkdown,
            currentState.questions,
            finalAnswers
        );
        if (this.state.practiceMode() !== 'respond-with-info') return;
        this.state.addMessage(feedbackMessage);
    } catch (error) {
        console.error('Error getting feedback for "Respond with Info":', error);
        const errorMessage: Message = { role: 'model', text: 'Sorry, I had trouble generating feedback for your answers.' };
        this.state.addMessage(errorMessage);
    } finally {
        this.state.isLoading.set(false);
    }
  }
}