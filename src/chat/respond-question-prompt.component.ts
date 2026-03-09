import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { RespondQuestionState } from './chat.component';

@Component({
  selector: 'app-respond-question-prompt',
  template: `
    @if (state(); as s) {
      @if (s.currentQuestionIndex < s.questions.length) {
        <div class="p-4 bg-white border-t border-b border-zinc-200 flex-shrink-0">
          <div class="max-w-4xl mx-auto text-center">
            <p class="text-sm font-semibold text-zinc-800 uppercase tracking-wider mb-2">
              Question {{ s.currentQuestionIndex + 5 }} of 7
            </p>
            <p class="text-lg text-stone-800 font-medium">
              {{ s.questions[s.currentQuestionIndex] }}
            </p>
          </div>
        </div>
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RespondQuestionPromptComponent {
  state = input.required<RespondQuestionState | null>();
}