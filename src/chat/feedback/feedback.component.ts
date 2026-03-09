import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';

interface FeedbackLine {
  parts: { text: string; isStrong: boolean }[];
}

@Component({
  selector: 'app-feedback',
  template: `
    <div class="border border-zinc-200 bg-white mt-3 p-4 rounded-2xl w-full shadow-sm">
      <h4 class="font-bold text-sm mb-2 text-zinc-800 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
        </svg>
        Feedback
      </h4>
      <ul class="space-y-1 text-xl list-disc list-outside text-zinc-800 pl-5">
        @for (line of parsedFeedback(); track $index) {
          <li>
            @for (part of line.parts; track $index) {
              @if (part.isStrong) {
                <strong class="font-semibold text-stone-800">{{ part.text }}</strong>
              } @else {
                <span>{{ part.text }}</span>
              }
            }
          </li>
        }
      </ul>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackComponent {
  feedbackText = input.required<string>();

  parsedFeedback = computed(() => {
    const text = this.feedbackText();
    if (!text) {
      return [];
    }

    const lines = text.split('* ').filter(line => line.trim().length > 0);
    
    return lines.map(line => {
      const parts = line.trim().split('**');
      const feedbackLine: FeedbackLine = { parts: [] };
      parts.forEach((part, index) => {
        if (part) {
          feedbackLine.parts.push({
            text: part,
            isStrong: index % 2 === 1,
          });
        }
      });
      return feedbackLine;
    });
  });
}