import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { TestGeneratorService } from '../services/test-generator.service';
import { TimerService } from '../services/timer.service';
import { SpeechService } from '../services/speech.service';
// FIX: Corrected the import path for AiService.
import { AiService } from '../services/gemini.service';
import { FullTestStateService } from './full-test-state.service';
import { StreakService } from '../services/streak.service';

@Injectable()
export class FullTestOrchestratorService implements OnDestroy {
  private state = inject(FullTestStateService);
  private testGeneratorService = inject(TestGeneratorService);
  private timerService = inject(TimerService);
  private speechService = inject(SpeechService);
  private aiService = inject(AiService);
  private streakService = inject(StreakService);
  
  private subs = new Subscription();
  private waitingForSpeech = signal(false);
  private isPart4ReadingPeriodActive = signal(false);
  private hasPart4DirectionsBeenSpoken = signal(false);
  private justSpokeQ10FirstTime = signal(false);

  constructor() {
    this.subs.add(
      this.timerService.preparationFinished$.subscribe(() => {
        if (this.isPart4ReadingPeriodActive()) {
          this.isPart4ReadingPeriodActive.set(false); // Consume the flag
          const question = this.state.currentQuestion();
          if (question && question.content.part === 'Part 4: Respond to questions using information provided') {
            const speechText = `Question ${question.questionNumber}: ${question.content.question}`;
            this.waitingForSpeech.set(true);
            this.speechService.speak(speechText);
            // The speechEnd$ handler will correctly start the 3s prep timer now.
          }
        } else {
          // Original logic for all other cases
          const question = this.state.currentQuestion();
          if (question) {
            this.timerService.startResponding(question.respTime);
            this.speechService.startRecording();
          }
        }
      })
    );
    
    this.subs.add(
      this.timerService.responseFinished$.subscribe(() => {
        setTimeout(() => this.speechService.stopRecording(), 1000);
      })
    );

    this.subs.add(
      this.speechService.audioRecorded$.subscribe(async ({ audioBase64, mimeType }) => {
        const transcript = await this.aiService.transcribeAudio(audioBase64, mimeType);
        this.handleAnswer(transcript);
      })
    );
    
    this.subs.add(
      this.speechService.error$.subscribe(err => {
        this.state.error.set(err);
        this.timerService.stop();
      })
    );

    this.subs.add(
      this.speechService.speechEnd$.subscribe(() => {
        if (this.waitingForSpeech()) {
          this.waitingForSpeech.set(false);
          const question = this.state.currentQuestion();
          if (!question) return;

          const content = question.content;
          const isPart4 = content.part === 'Part 4: Respond to questions using information provided';
          const isQ10 = isPart4 && question.questionNumber === 10;

          // Special handling for Q10, which must be spoken twice.
          if (isQ10 && !this.justSpokeQ10FirstTime()) {
            this.justSpokeQ10FirstTime.set(true);
            // Speak it again after a short delay
            setTimeout(() => {
              // Re-check state to ensure we are still in the correct context
              const currentQ = this.state.currentQuestion();
              if (this.state.state() === 'running' && currentQ?.questionNumber === 10 && currentQ.content.part === 'Part 4: Respond to questions using information provided') {
                const speechText = `Question 10: ${currentQ.content.question}`;
                this.waitingForSpeech.set(true);
                this.speechService.speak(speechText);
              }
            }, 800);
            return; // Don't start the prep timer yet.
          }

          const isInitialPart4 = isPart4 && question.questionNumber === 8;

          // Check if it's the directions speech at the start of Part 4
          if (isInitialPart4 && !this.hasPart4DirectionsBeenSpoken()) {
              this.hasPart4DirectionsBeenSpoken.set(true);
              this.isPart4ReadingPeriodActive.set(true);
              this.timerService.startPreparation(45); // Special 45s prep for reading the table
          } else {
              // This handles all other cases:
              // - After Q8 is spoken (prepTime is 3s)
              // - After Q9, Q10 (second time) are spoken
              // - After any other part's spoken intro
              this.timerService.startPreparation(question.prepTime); 
          }
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.cleanup();
  }

  async prepareTest() {
    this.state.state.set('generating');
    this.state.error.set(null);
    try {
      const fullTest = await this.testGeneratorService.generateFullTest();
      this.state.test.set(fullTest);
      this.state.state.set('ready');
    } catch (e) {
      console.error('Failed to generate test', e);
      this.state.error.set('Could not generate the test. Please try again.');
      this.state.state.set('idle');
    }
  }
  
  startTest() {
    this.state.state.set('running');
    this.state.currentQuestionIndex.set(0);
    this.state.answers.set([]);
    this.hasPart4DirectionsBeenSpoken.set(false); // Reset state for a new test run
    this.justSpokeQ10FirstTime.set(false);
    this.startCurrentQuestionSequence();
  }

  startCurrentQuestionSequence() {
    const question = this.state.currentQuestion();
    if (!question) return;

    // FIX: Refactored to use direct property checks on a constant `content` variable.
    // This allows TypeScript's control flow analysis to correctly narrow the union type.
    const content = question.content;
    const part = content.part;
    let speechText: string | null = null;
    
    if (part === 'Part 3: Respond to questions' && question.questionNumber === 5) {
      speechText = `Now, you will answer three questions based on a scenario. You have 3 seconds to prepare for each question. You will have 15 seconds to respond to questions 5 and 6, and 30 seconds to respond to question 7. Scenario: ${content.scenario}. Question 5: ${content.question}`;
    } else if (part === 'Part 4: Respond to questions using information provided' && question.questionNumber === 8) {
      speechText = `You will now answer three questions based on the information provided. You will have 45 seconds to read the information before the questions begin. Begin preparing now.`;
    } else if (part === 'Part 5: Express an opinion') {
      speechText = `Now, you will give your opinion about a topic. You will have 45 seconds to prepare your response, and then 60 seconds to speak. The topic is: ${content.topic}`;
    } else if (part === 'Part 3: Respond to questions' || part === 'Part 4: Respond to questions using information provided') {
      speechText = `Question ${question.questionNumber}: ${content.question}`;
    }

    if (speechText) {
      this.waitingForSpeech.set(true);
      this.speechService.speak(speechText);
    } else {
      // For parts 1 & 2, which have no spoken intro, just start the timer directly.
      this.timerService.startPreparation(question.prepTime);
    }
  }

  private handleAnswer(transcript: string) {
    const question = this.state.currentQuestion();
    if (question) {
      this.state.answers.update(a => [...a, { question, transcript }]);
      const nextIndex = this.state.currentQuestionIndex() + 1;
      const test = this.state.test();
      if (test && nextIndex < test.questions.length) {
        this.state.currentQuestionIndex.set(nextIndex);
        this.startCurrentQuestionSequence();
      } else {
        this.finishTest();
      }
    }
  }

  private async finishTest() {
    this.state.state.set('scoring');
    try {
      const testResult = await this.testGeneratorService.scoreTest(this.state.answers());
      this.state.result.set(testResult);
      this.state.state.set('results');
      this.streakService.recordPracticeSession();
    } catch(e) {
      console.error('Failed to score test', e);
      this.state.error.set('Could not score your test results. Please try again.');
      this.state.state.set('ready');
    }
  }

  requestExit(): void {
    this.state.isConfirmingExit.set(true);
  }

  cancelExit(): void {
    this.state.isConfirmingExit.set(false);
  }

  confirmExit(exitCallback: () => void): void {
    this.cleanup();
    this.state.isConfirmingExit.set(false);
    exitCallback();
  }

  private cleanup(): void {
    this.timerService.stop();
    this.speechService.stopRecording();
    this.speechService.stopSpeaking();
  }
}