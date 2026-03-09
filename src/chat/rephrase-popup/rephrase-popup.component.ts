import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';

@Component({
  selector: 'app-rephrase-popup',
  template: `
    <div class="absolute bottom-full right-0 mb-2 w-80 bg-white rounded-xl shadow-2xl border border-zinc-200 p-4 z-30 animate-fade-in-up text-left">
      <div class="flex justify-between items-center mb-3">
        <h5 class="font-semibold text-zinc-800 text-base">Rephrase Suggestions</h5>
        <button (click)="close.emit()" class="text-zinc-400 hover:text-zinc-600 p-1 rounded-full" aria-label="Close suggestions">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>
      @if (isLoading()) {
        <div class="flex items-center justify-center p-4">
          <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse mx-1" style="animation-delay: 0.1s;"></div>
          <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style="animation-delay: 0.2s;"></div>
        </div>
      } @else {
        <ul class="space-y-3">
          @for (suggestion of suggestions(); track $index) {
            <li class="text-zinc-800 text-base border-b border-zinc-100 pb-3 last:border-b-0 last:pb-0">
              {{ suggestion }}
            </li>
          }
          @if (suggestions().length === 0) {
            <p class="text-zinc-800 text-center py-2">No suggestions available.</p>
          }
        </ul>
      }
    </div>
  `,
  styles: [`
    @keyframes fade-in-up {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    .animate-fade-in-up {
      animation: fade-in-up 0.2s ease-out forwards;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RephrasePopupComponent {
  suggestions = input.required<string[]>();
  isLoading = input.required<boolean>();
  close = output<void>();
}