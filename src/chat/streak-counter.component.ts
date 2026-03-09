import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { StreakService } from '../services/streak.service';

@Component({
  selector: 'app-streak-counter',
  standalone: true,
  template: `
    @if (streakService.state().currentStreak > 0) {
      <div 
        class="flex items-center gap-1.5" 
        [title]="streakService.state().currentStreak + '-day streak!'"
        role="status"
        aria-live="polite">
        <span class="text-lg leading-none" aria-hidden="true">🔥</span>
        <span class="font-bold text-zinc-800 text-base leading-none">{{ streakService.state().currentStreak }}</span>
        <span class="sr-only">{{ streakService.state().currentStreak }} day streak</span>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StreakCounterComponent {
  streakService = inject(StreakService);
}
