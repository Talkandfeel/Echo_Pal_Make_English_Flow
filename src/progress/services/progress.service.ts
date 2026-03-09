import { Injectable, inject } from '@angular/core';
import { AiService } from '../../services/gemini.service';
import { ProgressStateService } from './progress-state.service';

@Injectable({
  providedIn: 'root',
})
export class ProgressService {
  private aiService = inject(AiService);
  private state = inject(ProgressStateService);

  async generateReport(): Promise<void> {
    this.state.isLoading.set(true);
    this.state.error.set(null);
    try {
      const feedbackForReport = this.state.savedFeedback();
      const result = await this.aiService.generateProgressPlan(feedbackForReport);
      this.state.report.set(result);
      this.state.lastReportFeedbackCount.set(feedbackForReport.length);
      this.state.checkedActions.set(new Set()); // Reset checklist on new report
    } catch (e) {
      this.state.error.set('Sorry, I had trouble generating your progress plan. Please try again.');
      console.error(e);
    } finally {
      this.state.isLoading.set(false);
    }
  }
}