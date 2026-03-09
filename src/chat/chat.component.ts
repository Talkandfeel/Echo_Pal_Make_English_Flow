import { Component, ChangeDetectionStrategy, OnInit, OnDestroy, effect, untracked, inject, output, viewChild, ElementRef, signal, computed, input } from '@angular/core';
import { Message, PracticeMode } from '../app.models';
import { SpeechService } from '../services/speech.service';
import { TimerService } from '../services/timer.service';
import { AiService } from '../services/gemini.service';
import { Subject, takeUntil, Subscription, take } from 'rxjs';
import { ModeSelectionComponent } from './mode-selection.component';
import { ChatHeaderComponent } from './chat-header.component';
import { ChatBodyComponent } from './chat-body.component';
import { ChatInputComponent } from './chat-input.component';
import { RespondQuestionPromptComponent } from './respond-question-prompt.component';
import { InfoTableComponent } from './info-table.component';
import { ChatStateService } from './services/chat-state.service';
import { ChatOrchestratorService } from './services/chat-orchestrator.service';
import { RespondWithInfoService } from './services/respond-with-info.service';
import { BookmarkService } from '../services/bookmark.service';
import { StreakService } from '../services/streak.service';

export interface RespondQuestionState {
  scenario: string;
  questions: string[];
  userAnswers: string[];
  currentQuestionIndex: number;
}

@Component({
  selector: 'app-chat',
  imports: [
    ModeSelectionComponent,
    ChatHeaderComponent,
    ChatBodyComponent,
    ChatInputComponent,
    RespondQuestionPromptComponent,
    InfoTableComponent,
  ],
  providers: [TimerService, ChatStateService, ChatOrchestratorService, RespondWithInfoService],
  template: `
 @if (practiceMode() === null) {
   <app-mode-selection (modeSelected)="selectMode($event)" (startFullTest)="startFullTest.emit()"></app-mode-selection>
 } @else {
   <main class="flex flex-col flex-grow min-h-0 bg-[#fff7f9]">
     <app-chat-header
       [practiceMode]="practiceMode()"
       [isTimedMode]="isTimedMode()"
       [timerState]="timerState()"
       [timerCountdown]="timerCountdown()"
       [preparationTimerDuration]="preparationTimerDuration()"
       [responseTimerDuration]="responseTimerDuration()"
       [isGeneratingImage]="isGeneratingImage()"
       [isLoading]="isLoading()"
       [isRecording]="isRecording()"
       (newSession)="startNewSession()"
       (changeTopic)="changeTopic()"
       (generateNewImage)="generateNewImage()"
       (adjustTimer)="adjustResponseTimer($event)">
     </app-chat-header>

     <div #scrollContainer class="flex-grow min-h-0 overflow-y-auto">
       @if (practiceMode() === 'respond-with-info' && respondWithInfoState(); as state) {
         <div class="p-6 pb-4">
           <app-info-table 
             [tableTitle]="state.tableTitle" 
             [tableMarkdown]="state.tableMarkdown">
           </app-info-table>
           <div class="mt-4 flex justify-end">
             <button 
               (click)="onSaveTable()" 
               [disabled]="isCurrentTableBookmarked()" 
               class="flex items-center gap-2 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 hover:text-blue-600 hover:border-blue-300 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">
               @if(isCurrentTableBookmarked()) {
                 <span class="text-lg">📌</span>
                 <span>Saved</span>
               } @else {
                 <span class="text-lg">🔖</span>
                 <span>Save Table</span>
               }
             </button>
           </div>
         </div>
       }

       <app-chat-body
         [practiceMode]="practiceMode()"
         [isGeneratingImage]="isGeneratingImage()"
         [generatedImage]="generatedImage()"
         [conversation]="conversation()"
         [isLoading]="isLoading()"
         [isSpeaking]="isSpeaking()"
         [modelAnswer]="modelAnswer()"
         [canShowModelAnswer]="canShowModelAnswer()"
         (stopSpeaking)="stopSpeaking()"
         (requestModelAnswer)="requestModelAnswer()"
         (playModelAnswer)="playModelAnswer()">
       </app-chat-body>
     </div>

     @if (practiceMode() === 'respond-question') {
       <app-respond-question-prompt [state]="respondQuestionState()"></app-respond-question-prompt>
     }

     <app-chat-input
       [isSpeechSupported]="isSpeechSupported()"
       [statusMessage]="statusMessage()"
       [isLoading]="isLoading()"
       [isGeneratingImage]="isGeneratingImage()"
       [isTimedMode]="isTimedMode()"
       [timerState]="timerState()"
       [isRecording]="isRecording()"
       [practiceMode]="practiceMode()"
       (micClick)="handleMicClick()">
     </app-chat-input>
   </main>
 }
  `,
  styles: [`
/* Add styles for the new respond-with-info mode */
:host {
  display: flex;
  flex-direction: column;
  height: 100%;
}
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full'
  }
})
export class ChatComponent implements OnInit, OnDestroy {
  private speechService = inject(SpeechService);
  private timerService = inject(TimerService);
  private aiService = inject(AiService);
  private state = inject(ChatStateService);
  private orchestrator = inject(ChatOrchestratorService);
  private bookmarkService = inject(BookmarkService);
  private streakService = inject(StreakService);

  initialMode = input<PracticeMode | null>(null);
  chatModeInitialized = output<void>();

  practiceModeChange = output<boolean>();
  startFullTest = output<void>();

  // Expose state signals to the template for binding
  practiceMode = this.state.practiceMode;
  conversation = this.state.conversation;
  isLoading = this.state.isLoading;
  isGeneratingImage = this.state.isGeneratingImage;
  generatedImage = this.state.generatedImage;
  respondQuestionState = this.state.respondQuestionState;
  respondWithInfoState = this.state.respondWithInfoState;
  modelAnswer = this.state.modelAnswer;
  isTimedMode = this.state.isTimedMode;
  canShowModelAnswer = this.state.canShowModelAnswer;
  statusMessage = this.state.statusMessage;
  isRecording = this.speechService.isRecording;
  isSpeaking = this.speechService.isSpeaking;
  isSpeechSupported = this.speechService.isSupported;
  timerState = this.timerService.state;
  timerCountdown = this.timerService.countdown;

  scrollContainer = viewChild<ElementRef>('scrollContainer');
  private destroy$ = new Subject<void>();
  private speechSubscription: Subscription | null = null;
  
  // UI-specific state for timer configuration
  preparationTimerDuration = signal(45);
  responseTimerDuration = signal(60);

  isCurrentTableBookmarked = computed(() => {
    const rwiState = this.state.respondWithInfoState();
    if (!rwiState) {
      return false;
    }
    const tableToSave = {
      role: 'model' as const,
      type: 'info-table' as const,
      text: rwiState.tableTitle,
      feedback: rwiState.tableMarkdown,
      audioUrl: undefined,
    };
    return this.bookmarkService.isBookmarked(tableToSave);
  });
  
  constructor() {
    effect(() => {
      const mode = this.initialMode();
      if (mode && this.practiceMode() === null) {
          this.selectMode(mode);
          this.chatModeInitialized.emit();
      }
    });
    
    // This effect manages speaking the AI's response for all modes.
    // It is centralized here to ensure consistent behavior.
    effect(() => {
      this.speechSubscription?.unsubscribe();
      
      const conversation = this.state.conversation();
      const lastMessage = conversation[conversation.length - 1];
      
      if (lastMessage?.role === 'model' && lastMessage.text) {
        this.speechService.stopSpeaking(); // Stop previous speech before starting new.
        this.speechService.speak(lastMessage.text);

        // If the message has feedback, speak it after the main text.
        if (lastMessage.feedback) {
          this.speechSubscription = this.speechService.speechEnd$.pipe(take(1)).subscribe(() => {
            if (!this.isRecording() && this.practiceMode() !== null) {
              this.speechService.speak(lastMessage.feedback!);
            }
          });
        }
      }
    });

    effect(() => {
      this.practiceModeChange.emit(this.state.practiceMode() !== null);
    });

    effect(() => {
      // When conversation changes, scroll to bottom, except in 'respond-with-info' mode.
      this.state.conversation(); // depend on conversation signal
      if (this.state.practiceMode() !== 'respond-with-info') {
        this.scrollToBottom();
      }
    });

    effect(() => {
        const rqState = this.state.respondQuestionState();
        if(rqState && rqState.currentQuestionIndex < rqState.questions.length) {
            this.presentNextQuestion();
        }
    });
  }

  ngOnInit() {
    this.speechService.audioRecorded$
      .pipe(takeUntil(this.destroy$))
      .subscribe(async ({ audioBase64, mimeType, audioUrl }) => {
        if (this.state.practiceMode() === null) return;
        this.state.isLoading.set(true);
        try {
          const transcript = await this.aiService.transcribeAudio(audioBase64, mimeType);
          
          if (this.state.practiceMode() === null) {
            this.state.isLoading.set(false);
            return;
          }

          if (transcript.trim().toLowerCase() === 'no voice in recording') {
            const noVoiceMessage: Message = { role: 'model', text: 'I couldn\'t hear anything. Please make sure your microphone is working and try again.' };
            this.state.addMessage(noVoiceMessage);
            this.state.isLoading.set(false);
          } else {
            await this.orchestrator.handleTranscript(transcript, audioUrl);
          }
        } catch (error) {
          console.error('Error transcribing audio:', error);
          const errorMessage: Message = { role: 'model', text: 'Sorry, I had trouble understanding your audio. Please try again.' };
          this.state.addMessage(errorMessage);
          this.state.isLoading.set(false);
        }
      });
      
    this.speechService.error$
      .pipe(takeUntil(this.destroy$))
      .subscribe(error => {
         console.error(`Speech service error: ${error}`);
         this.timerService.stop();
         this.state.respondQuestionState.set(null);
         this.state.respondWithInfoState.set(null);
      });

    this.speechService.speechEnd$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        const conversation = this.state.conversation();
        const lastMessage = conversation[conversation.length - 1];
        const mode = this.state.practiceMode();
        
        // This component only handles the timer logic for certain timed modes.
        // 'respond-with-info' is handled entirely by its own service.
        if (mode === 'respond-with-info') {
          return;
        }

        // For other timed modes, start the next prep timer after the model speaks.
        if (this.isTimedMode() && lastMessage?.role === 'model' && !lastMessage.feedback) {
          this.startPreparationTimer();
        }
      });

    this.timerService.preparationFinished$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.practiceMode() === 'respond-with-info') {
            return; // Handled by RespondWithInfoService
        }

        // Default behavior for other timed modes.
        this.timerService.startResponding(this.responseTimerDuration());
        this.speechService.startRecording();
      });
      
    this.timerService.responseFinished$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        setTimeout(() => this.speechService.stopRecording(), 1000);
      });
  }

  ngOnDestroy() {
    this.recordPractice();
    this.destroy$.next();
    this.destroy$.complete();
    this.speechSubscription?.unsubscribe();
    this.speechService.stopSpeaking();
    this.timerService.stop();
  }

  async selectMode(mode: PracticeMode) {
    this.speechService.stopSpeaking();
    this.resetTimersForMode(mode);
    await this.orchestrator.selectMode(mode);
  }

  startNewSession() {
    this.recordPractice();
    this.speechService.stopSpeaking();
    this.speechService.stopRecording();
    this.state.practiceMode.set(null);
    this.state.resetSessionState();
    this.timerService.stop();
  }

  async changeTopic() {
    this.speechService.stopSpeaking();
    this.timerService.stop();
    await this.orchestrator.changeTopic();
  }
  
  async generateNewImage() {
    this.speechService.stopSpeaking();
    this.timerService.stop();
    await this.orchestrator.generateNewImage("Great, here's a new picture. Please describe it.");
  }
  
  async requestModelAnswer() {
    await this.orchestrator.requestModelAnswer();
    setTimeout(() => this.scrollToBottom(), 100);
  }
  
  playModelAnswer() {
    const answer = this.state.modelAnswer();
    if (answer) {
      this.speechService.speak(answer);
    }
  }

  handleMicClick() {
    if (this.isLoading() || this.isGeneratingImage() || (this.practiceMode() === 'respond-question' && this.respondQuestionState() !== null) || this.practiceMode() === 'respond-with-info') return;

    // FIX: Replace .at(-1) with array[array.length - 1] for wider compatibility.
    const conversation = this.conversation();
    const lastMessage = conversation[conversation.length - 1];
    if (this.isTimedMode() && lastMessage?.role === 'model' && lastMessage.feedback) {
        return;
    }

    if (this.isRecording()) {
      this.speechService.stopRecording();
    } else {
      this.speechService.stopSpeaking();
      if (this.isTimedMode()) {
        this.startPreparationTimer();
      } else {
        // This is conversation mode. Enable auto-stop.
        this.speechService.startRecording(true);
      }
    }
  }
  
  stopSpeaking() {
      this.speechService.stopSpeaking();
  }
  
  adjustResponseTimer(amount: number) {
    if (this.timerState() !== 'idle') return;
    const newDuration = this.responseTimerDuration() + amount;
    if (newDuration >= 5 && newDuration <= 180) {
      this.responseTimerDuration.set(newDuration);
    }
  }

  onSaveTable() {
    const rwiState = this.state.respondWithInfoState();
    if (rwiState) {
      this.bookmarkService.addBookmark({
        role: 'model',
        type: 'info-table',
        text: rwiState.tableTitle,
        feedback: rwiState.tableMarkdown,
      });
    }
  }

  private recordPractice(): void {
    // A practice session is only recorded if a mode was active and the user
    // had at least one interaction (i.e., the conversation is not empty).
    if (this.practiceMode() !== null && this.conversation().length > 0) {
      this.streakService.recordPracticeSession();
    }
  }

  private presentNextQuestion() {
    const state = this.respondQuestionState();
    if (!state) return;

    const questionText = state.questions[state.currentQuestionIndex];
    // FIX: Replace .at(-1) with array[array.length - 1] for wider compatibility.
    const conversation = this.conversation();
    const lastMessage = conversation[conversation.length - 1];
    if (lastMessage?.text.includes(questionText)) {
        return;
    }

    const index = state.currentQuestionIndex;
    
    this.preparationTimerDuration.set(3);
    this.responseTimerDuration.set(index < 2 ? 15 : 30);
    
    const messageText = index === 0
      ? `In this part of the test. You will have 3 seconds to prepare and 15 seconds to respond to Q5 and Q6, and 30-second to respond to Q7. Let's begin.\n\nScenario: ${state.scenario}\n\nQuestion 5: ${questionText}`
      : `Question ${index + 5}: ${questionText}`;
    
    const questionMessage: Message = { role: 'model', text: messageText };
    this.state.addMessage(questionMessage);
  }
  
  startPreparationTimer() {
    if (!this.isTimedMode() || this.timerState() !== 'idle') return;
    this.timerService.startPreparation(this.preparationTimerDuration());
  }

  private resetTimersForMode(mode: PracticeMode | null) {
    this.timerService.stop();
    switch(mode) {
      case 'express-opinion': 
        this.preparationTimerDuration.set(45);
        this.responseTimerDuration.set(60);
        break;
      case 'describe-image': 
        this.preparationTimerDuration.set(45);
        this.responseTimerDuration.set(30);
        break;
      case 'respond-question':
        this.preparationTimerDuration.set(3);
        this.responseTimerDuration.set(15); // Default for first question
        break;
      case 'respond-with-info':
        this.preparationTimerDuration.set(45); // Initial prep
        // Response times are per-question
        break;
    }
  }

  scrollToBottom(): void {
    try {
      const container = this.scrollContainer()?.nativeElement;
      if (container) {
        setTimeout(() => { container.scrollTop = container.scrollHeight; }, 0);
      }
    } catch (err) {
      console.error(err);
    }
  }
}
