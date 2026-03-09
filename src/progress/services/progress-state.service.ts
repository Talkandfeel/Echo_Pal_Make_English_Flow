import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { BookmarkService } from '../../services/bookmark.service';
import { ProgressReport } from '../../app.models';

interface StoredProgressState {
  report: ProgressReport | null;
  lastReportFeedbackCount: number;
  checkedActions: string[];
}

@Injectable({
  providedIn: 'root',
})
export class ProgressStateService {
  private bookmarkService = inject(BookmarkService);
  private readonly storageKey = 'toeic-progress-state';

  // --- State Signals ---
  report = signal<ProgressReport | null>(null);
  isLoading = signal(false);
  error = signal<string | null>(null);
  lastReportFeedbackCount = signal<number>(0);
  checkedActions = signal<Set<string>>(new Set());

  constructor() {
    this.loadFromLocalStorage();
    effect(() => {
      const stateToSave: StoredProgressState = {
        report: this.report(),
        lastReportFeedbackCount: this.lastReportFeedbackCount(),
        checkedActions: Array.from(this.checkedActions()),
      };
      this.saveToLocalStorage(stateToSave);
    });
  }

  private loadFromLocalStorage(): void {
    try {
      const savedData = localStorage.getItem(this.storageKey);
      if (savedData) {
        const parsedData: StoredProgressState = JSON.parse(savedData);
        if (parsedData.report) {
          this.report.set(parsedData.report);
        }
        if (parsedData.lastReportFeedbackCount) {
          this.lastReportFeedbackCount.set(parsedData.lastReportFeedbackCount);
        }
        if (parsedData.checkedActions) {
          this.checkedActions.set(new Set(parsedData.checkedActions));
        }
      }
    } catch (e) {
      console.error('Failed to parse progress state from local storage', e);
      localStorage.removeItem(this.storageKey);
    }
  }

  private saveToLocalStorage(state: StoredProgressState): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save progress state to local storage', e);
    }
  }

  // --- Computed Signals ---
  savedFeedback = computed(() => {
    return this.bookmarkService.bookmarkedMessages()
      .filter(m => m.feedback && m.feedback.trim() !== '')
      .map(m => m.feedback!);
  });

  status = computed<'insufficient' | 'ready' | 'report'>(() => {
    if (this.report()) {
      return 'report';
    }
    if (this.savedFeedback().length < 5) {
      return 'insufficient';
    }
    return 'ready';
  });

  allActionItems = computed(() => {
    const r = this.report();
    if (!r) {
      return [];
    }
    return r.improvementAreas.flatMap(a => a.actionPlan);
  });

  canRefresh = computed(() => {
    return this.savedFeedback().length > this.lastReportFeedbackCount();
  });

  // --- State Mutation ---
  toggleAction(action: string): void {
    this.checkedActions.update(set => {
      const newSet = new Set(set);
      if (newSet.has(action)) {
        newSet.delete(action);
      } else {
        newSet.add(action);
      }
      return newSet;
    });
  }
}