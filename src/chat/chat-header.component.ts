import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { PracticeMode } from '../app.models';
import { StreakCounterComponent } from './streak-counter.component';

@Component({
  selector: 'app-chat-header',
  standalone: true,
  imports: [StreakCounterComponent],
  template: `<header class="p-4 bg-white border-b border-zinc-200 flex-shrink-0 z-10 shadow-sm">
  <!-- Top Row: Title and New Session -->
  <div class="flex items-center justify-between gap-4">
    <h2 class="font-semibold text-zinc-800 text-base min-w-0 truncate">
      @switch (practiceMode()) {
        @case ('conversation') { <span>Freestyle Conversation</span> }
        @case ('respond-question') { <span>Answer Questions</span> }
        @case ('express-opinion') { <span>Share Your Opinion</span> }
        @case ('describe-image') { <span>Describe an Image</span> }
        @case ('respond-with-info') { <span>Respond with Info</span> }
      }
    </h2>
    <div class="flex items-center gap-4 flex-shrink-0">
      <div class="bg-zinc-100 border border-zinc-200 rounded-full px-3 py-1.5">
        <app-streak-counter></app-streak-counter>
      </div>
      <button (click)="newSession.emit()" class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
        </svg>
        <span>Home</span>
      </button>
    </div>
  </div>

  <!-- Bottom Row: Timer and context actions -->
  @if (isTimedMode()) {
    <div class="flex items-center justify-between mt-3">
      <!-- Timer -->
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 py-1 px-2 bg-zinc-100 rounded-lg w-fit">
          @if (timerState() === 'idle') {
            @if (practiceMode() !== 'respond-question') {
              <span class="text-sm font-medium text-zinc-800">Prep: {{ formatTime(preparationTimerDuration()) }}</span>
              <div class="w-px h-4 bg-zinc-300"></div>
              <span class="text-sm font-medium text-zinc-800">Speak:</span>
              <button (click)="adjustTimer.emit(-5)" [disabled]="responseTimerDuration() <= 5" class="w-6 h-6 flex items-center justify-center text-zinc-800 bg-white rounded-md shadow-sm border border-zinc-200 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-400">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clip-rule="evenodd"></path></svg>
              </button>
              <span class="text-sm font-mono font-semibold text-zinc-800 w-12 text-center">{{ formatTime(responseTimerDuration()) }}</span>
              <button (click)="adjustTimer.emit(5)" [disabled]="responseTimerDuration() >= 180" class="w-6 h-6 flex items-center justify-center text-zinc-800 bg-white rounded-md shadow-sm border border-zinc-200 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-400">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clip-rule="evenodd"></path></svg>
              </button>
            } @else {
               <span class="text-sm font-medium text-zinc-800">Get ready...</span>
            }
          } @else {
            @if(timerState() === 'preparing') {
              <span class="text-sm font-semibold text-amber-600">Preparing...</span>
            } @else {
              <span class="text-sm font-semibold text-red-600">Responding...</span>
            }
            <span class="text-lg font-mono font-semibold text-zinc-800 w-14 text-center" [class.text-red-500]="timerCountdown() <= 10 && timerState() === 'responding'">{{ formatTime(timerCountdown()) }}</span>
          }
        </div>
      </div>

      <!-- Contextual Buttons -->
      <div class="flex items-center gap-2 flex-shrink-0">
        @if (practiceMode() === 'describe-image') {
          <button (click)="generateNewImage.emit()" [disabled]="isGeneratingImage() || isLoading() || isRecording() || timerState() !== 'idle'" class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clip-rule="evenodd" />
              </svg>
              <span>New Image</span>
          </button>
        }
        @if (practiceMode() === 'respond-question' || practiceMode() === 'express-opinion' || practiceMode() === 'respond-with-info') {
          <button (click)="changeTopic.emit()" [disabled]="isLoading() || isRecording() || timerState() !== 'idle'" class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 2a1 1 0 011 1v1.172l1.343-1.342a1 1 0 111.414 1.414l-3.05 3.05a1 1 0 01-1.414 0l-3.05-3.05a1 1 0 111.414-1.414L9 4.172V3a1 1 0 011-1zm0 16a1 1 0 01-1-1v-1.172l-1.343 1.342a1 1 0 11-1.414-1.414l3.05-3.05a1 1 0 011.414 0l3.05 3.05a1 1 0 11-1.414 1.414L11 15.828V17a1 1 0 01-1-1zM2 10a1 1 0 011-1h1.172l-1.342-1.343a1 1 0 111.414-1.414l3.05 3.05a1 1 0 010 1.414l-3.05 3.05a1 1 0 11-1.414-1.414L4.172 11H3a1 1 0 01-1-1zm16 0a1 1 0 01-1 1h-1.172l1.342 1.343a1 1 0 11-1.414 1.414l-3.05-3.05a1 1 0 010-1.414l3.05-3.05a1 1 0 111.414 1.414L15.828 9H17a1 1 0 011 1z" clip-rule="evenodd" />
              </svg>
              <span>{{ practiceMode() === 'respond-with-info' ? 'New Topic' : 'Change Topic' }}</span>
          </button>
        }
      </div>
    </div>
  }
</header>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatHeaderComponent {
  practiceMode = input.required<PracticeMode | null>();
  isTimedMode = input.required<boolean>();
  timerState = input.required<'idle' | 'preparing' | 'responding'>();
  timerCountdown = input.required<number>();
  preparationTimerDuration = input.required<number>();
  responseTimerDuration = input.required<number>();
  isGeneratingImage = input.required<boolean>();
  isLoading = input.required<boolean>();
  isRecording = input.required<boolean>();

  newSession = output<void>();
  changeTopic = output<void>();
  generateNewImage = output<void>();
  adjustTimer = output<number>();

  formatTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
}