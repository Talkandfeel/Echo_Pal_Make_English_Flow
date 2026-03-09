import { Injectable, signal, computed, Signal, effect } from '@angular/core';

// Using a more specific interface for the public state
export interface StreakState {
  showPopup: boolean;
  currentStreak: number;
  practiceDays: string[]; // YYYY-MM-DD
}

interface StreakData {
  currentStreak: number;
  lastPracticeDate: string | null; // YYYY-MM-DD
  lastModalShownDate: string | null; // YYYY-MM-DD
  practiceDays: string[]; // YYYY-MM-DD
}

@Injectable({
  providedIn: 'root',
})
export class StreakService {
  private readonly storageKey = 'echo-pal-streak-data';

  // PRIVATE writable signal, the single source of truth
  private readonly _data = signal<StreakData>({
    currentStreak: 0,
    lastPracticeDate: null,
    lastModalShownDate: null,
    practiceDays: [],
  });
  
  // PUBLIC readonly signal for consumption by components
  public readonly state: Signal<StreakState>;

  constructor() {
    this.loadFromLocalStorage();

    // The public state is a computed signal derived from the private data
    this.state = computed(() => {
      const data = this._data();
      const today = this.getTodayYYYYMMDD();
      
      // Show the popup if the user has a streak but hasn't seen the popup today
      const shouldShowPopup = data.lastModalShownDate !== today && data.currentStreak > 0;

      return {
        showPopup: shouldShowPopup,
        currentStreak: data.currentStreak,
        practiceDays: data.practiceDays,
      };
    });

    // Effect to save to localStorage whenever the private data signal changes
    effect(() => {
      this.saveToLocalStorage(this._data());
    });
    
    // If local storage was empty, save the initial state to initialize it.
    if (localStorage.getItem(this.storageKey) === null) {
      this.saveToLocalStorage(this._data());
    }
  }

  private getTodayYYYYMMDD(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  private isYesterday(dateString: string): boolean {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const year = yesterday.getFullYear();
    const month = String(yesterday.getMonth() + 1).padStart(2, '0');
    const day = String(yesterday.getDate()).padStart(2, '0');
    return dateString === `${year}-${month}-${day}`;
  }
  
  private loadFromLocalStorage(): void {
    let data: StreakData = {
      currentStreak: 0,
      lastPracticeDate: null,
      lastModalShownDate: null,
      practiceDays: [],
    };

    try {
      const savedData = localStorage.getItem(this.storageKey);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        // Basic data validation
        if (typeof parsedData.currentStreak === 'number' && 'lastPracticeDate' in parsedData) {
          data = parsedData;
        }
      }
    } catch (e) {
      console.error('Failed to parse streak data, resetting.', e);
      localStorage.removeItem(this.storageKey);
    }

    // After loading or initializing, always check if the streak is broken
    const today = this.getTodayYYYYMMDD();
    if (data.lastPracticeDate && !this.isYesterday(data.lastPracticeDate) && data.lastPracticeDate !== today) {
      // Streak is broken, reset it.
      data.currentStreak = 0;
      data.practiceDays = [];
    }

    this._data.set(data);
  }

  private saveToLocalStorage(data: StreakData): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save streak data to local storage', e);
    }
  }

  public recordPracticeSession(): void {
    const today = this.getTodayYYYYMMDD();
    const currentData = this._data();

    // Idempotent: If already practiced today, do nothing.
    if (currentData.lastPracticeDate === today) {
      return;
    }

    let newStreak = currentData.currentStreak;
    let newPracticeDays = [...currentData.practiceDays];

    if (currentData.lastPracticeDate && this.isYesterday(currentData.lastPracticeDate)) {
      // Streak continues
      newStreak++;
    } else {
      // Streak broken or first practice
      newStreak = 1;
      newPracticeDays = []; // Reset days for a new streak
    }

    // Add today to practice days and keep only the last 7
    if (!newPracticeDays.includes(today)) {
      newPracticeDays.push(today);
    }
    if (newPracticeDays.length > 7) {
      newPracticeDays = newPracticeDays.slice(-7);
    }

    this._data.update(data => ({
      ...data,
      currentStreak: newStreak,
      lastPracticeDate: today,
      practiceDays: newPracticeDays,
    }));
  }

  public markPopupAsSeen(): void {
    const today = this.getTodayYYYYMMDD();
    this._data.update(data => ({
      ...data,
      lastModalShownDate: today,
    }));
  }
}