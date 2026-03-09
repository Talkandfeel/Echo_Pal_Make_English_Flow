import { Injectable, signal, computed, WritableSignal, inject } from '@angular/core';
import { Message, PracticeMode } from '../../app.models';
import { RespondQuestionState } from '../chat.component';
import { SpeechService } from '../../services/speech.service';
import { TimerService } from '../../services/timer.service';

export interface RespondWithInfoState {
  tableTitle: string;
  tableMarkdown: string;
  questions: string[];
  userAnswers: string[];
  currentQuestionIndex: number;
  isInitialPreparationDone: boolean;
}

@Injectable()
export class ChatStateService {
  private speechService = inject(SpeechService);
  private timerService = inject(TimerService);

  // --- Core State Signals ---
  conversation: WritableSignal<Message[]> = signal([]);
  isLoading = signal(false);
  isGeneratingImage = signal(false);
  generatedImage = signal<string | null>(null);
  practiceMode = signal<PracticeMode | null>(null);
  respondQuestionState = signal<RespondQuestionState | null>(null);
  respondWithInfoState = signal<RespondWithInfoState | null>(null);

  // --- Model Answer Feature State ---
  modelAnswer = signal<string | null>(null);
  lastTopic = signal<string | null>(null);
  lastImagePrompt = signal<string | null>(null);
  lastRespondQuestionState = signal<RespondQuestionState | null>(null);

  // --- Computed (Derived) State ---
  isTimedMode = computed(() => {
    const mode = this.practiceMode();
    return mode === 'respond-question' || mode === 'express-opinion' || mode === 'describe-image' || mode === 'respond-with-info';
  });

  canShowModelAnswer = computed(() => {
    const mode = this.practiceMode();
    if (mode === 'respond-with-info') return false; // Not supported for this mode

    // FIX: Replace .at(-1) with array[array.length - 1] for wider compatibility.
    const conversation = this.conversation();
    const lastMessage = conversation[conversation.length - 1];
    return !!(this.isTimedMode() && lastMessage?.role === 'model' && lastMessage.feedback);
  });

  statusMessage = computed(() => {
    // FIX: Replace .at(-1) with array[array.length - 1] for wider compatibility.
    const conversation = this.conversation();
    const lastMessage = conversation[conversation.length - 1];

    if (!this.speechService.isSupported()) return 'Speech recognition is not supported in your browser.';
    if (this.isGeneratingImage()) return 'Echo is creating an image for you...';
    if (this.isLoading()) return 'Echo is thinking...';
    if (this.speechService.isSpeaking()) return "Listen to what I'm saying...";
    if (this.timerService.state() === 'preparing') return 'Get ready...';
    if (this.timerService.state() === 'responding') return 'Recording... Speak now!';
    if (this.speechService.isRecording()) return 'Listening...';

    if (this.isTimedMode() && lastMessage?.role === 'model' && lastMessage.feedback) {
       if (this.modelAnswer()) {
         return 'Session complete. Review the feedback and model answer.';
       }
      return "Session complete. Click 'Show Model Answer' for an example.";
    }

    if (this.practiceMode() === 'respond-question' && this.respondQuestionState() !== null) {
      return 'The session will proceed automatically.';
    }
    if (this.practiceMode() === 'respond-with-info' && this.respondWithInfoState() !== null) {
      return 'The session will proceed automatically.';
    }
    if (this.isTimedMode()) {
      return 'Click the microphone to start the timer.';
    }
    if (this.practiceMode() === 'conversation' && this.conversation().length === 0) {
      return 'Click the mic to start our conversation!';
    }
    return "Click the mic when you're ready to speak.";
  });

  // --- State Mutation Methods ---
  addMessage(message: Message) {
    this.conversation.update(c => [...c, message]);
  }

  setConversation(messages: Message[]) {
    this.conversation.set(messages);
  }

  resetSessionState() {
    this.conversation.set([]);
    this.generatedImage.set(null);
    this.isGeneratingImage.set(false);
    this.respondQuestionState.set(null);
    this.respondWithInfoState.set(null);
    this.modelAnswer.set(null);
    this.lastTopic.set(null);
    this.lastImagePrompt.set(null);
    this.lastRespondQuestionState.set(null);
  }
}