import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { PracticeMode } from '../app.models';

@Component({
  selector: 'app-chat-input',
  template: `
    <div class="p-6 bg-white border-t border-zinc-200 flex-shrink-0">
      <div class="max-w-4xl mx-auto text-center">
        @if (isSpeechSupported()) {
        <p class="text-zinc-800 text-sm mb-4 h-5">{{ statusMessage() }}</p>
        <button (click)="micClick.emit()" [disabled]="isLoading() || isGeneratingImage() || (isTimedMode() && timerState() !== 'idle') || practiceMode() === 'respond-with-info'" class="relative w-20 h-20 rounded-full text-white transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl" [class.bg-red-500]="isRecording()" [class.scale-110]="isRecording()" [class.bg-blue-600]="!isRecording()" [class.hover:bg-blue-700]="!isRecording()">
          <span class="absolute inset-0 bg-black/10 rounded-full animate-ping" [class.hidden]="!isRecording()"></span>
          <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 mx-auto relative" viewBox="0 0 24 24" fill="currentColor">
            @if (isRecording()) {
              <path d="M6 6h12v12H6z"></path>
            } @else {
              <path d="M12 14c1.654 0 3-1.346 3-3V5c0-1.654-1.346-3-3-3S9 3.346 9 5v6c0 1.654 1.346 3 3 3zm5-3c0 2.757-2.243 5-5 5s-5-2.243-5-5H5c0 3.529 2.612 6.447 6 6.926V22h2v-4.074c3.388-.479 6-3.397 6-6.926h-2z"></path>
            }
          </svg>
        </button>
        } @else {
        <p class="text-red-500 font-semibold">{{ statusMessage() }}</p>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatInputComponent {
  isSpeechSupported = input.required<boolean>();
  statusMessage = input.required<string>();
  isLoading = input.required<boolean>();
  isGeneratingImage = input.required<boolean>();
  isTimedMode = input.required<boolean>();
  timerState = input.required<'idle' | 'preparing' | 'responding'>();
  isRecording = input.required<boolean>();
  practiceMode = input<PracticeMode | null>();

  micClick = output<void>();
}