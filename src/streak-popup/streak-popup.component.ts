import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { StreakService } from '../services/streak.service';

@Component({
  selector: 'app-streak-popup',
  standalone: true,
  template: `
    <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full flex flex-col animate-scale-in text-center overflow-hidden">
        <div class="p-8 pb-4">
            <div class="relative inline-block mb-4">
              <svg class="w-32 h-32" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <radialGradient id="flameGradient" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                    <stop offset="0%" stop-color="#FDE047"/>
                    <stop offset="100%" stop-color="#F97316"/>
                  </radialGradient>
                </defs>
                <circle cx="50" cy="50" r="50" fill="url(#flameGradient)"/>
              </svg>
              <span class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl font-bold text-white drop-shadow-lg" style="text-shadow: 0 2px 4px rgba(0,0,0,0.25);">{{ streakService.state().currentStreak }}</span>
            </div>
            <h2 class="text-3xl font-bold text-stone-800">Day Streak!</h2>
            <p class="text-zinc-800 mt-2 text-lg">
              @if(streakService.state().currentStreak > 1) {
                Amazing! You've kept your practice streak alive.
              } @else {
                Great start! Let's build a new practice habit.
              }
            </p>
        </div>
        
        <div class="px-8 pb-6">
          <p class="text-sm font-medium text-zinc-500 mb-2">Your week at a glance</p>
          <div class="flex justify-center gap-2">
            @for (day of weekDays(); track $index) {
              <div 
                class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm"
                [class.bg-orange-400]="day.practiced"
                [class.text-white]="day.practiced"
                [class.bg-zinc-100]="!day.practiced"
                [class.text-zinc-400]="!day.practiced">
                {{ day.label }}
              </div>
            }
          </div>
        </div>

        <div class="p-6 pt-0 bg-zinc-50 border-t border-zinc-200">
          <button 
            (click)="closePopup()"
            class="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300 transition-all duration-200 shadow-lg shadow-blue-500/30">
            Let's Practice!
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .animate-fade-in {
      animation: fade-in 0.2s ease-out forwards;
    }
    @keyframes scale-in {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .animate-scale-in {
      animation: scale-in 0.2s ease-out forwards;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StreakPopupComponent {
  streakService = inject(StreakService);
  
  private readonly dayLabels = ['Su', 'M', 'Tu', 'W', 'Th', 'F', 'Sa'];

  weekDays = computed(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // Sunday - 0, Monday - 1, ...
    const practiceDaysSet = new Set(this.streakService.state().practiceDays);

    const week: { label: string, practiced: boolean }[] = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date();
      // Go back `(dayOfWeek - i)` days from today to find the date for this column
      date.setDate(today.getDate() - (dayOfWeek - i));
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;

      week.push({
        label: this.dayLabels[date.getDay()],
        practiced: practiceDaysSet.has(dateString),
      });
    }
    return week;
  });

  closePopup(): void {
    this.streakService.markPopupAsSeen();
  }
}
