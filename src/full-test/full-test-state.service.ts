import { Injectable, signal, computed } from '@angular/core';
import { FullTest, TestQuestion, UserAnswer, TestResult, RespondWithInfoContent } from './test.models';

export type TestState = 'idle' | 'generating' | 'ready' | 'running' | 'scoring' | 'results';

@Injectable({
  providedIn: 'root',
})
export class FullTestStateService {
  // --- Writable State Signals ---
  state = signal<TestState>('idle');
  test = signal<FullTest | null>(null);
  answers = signal<UserAnswer[]>([]);
  result = signal<TestResult | null>(null);
  currentQuestionIndex = signal(0);
  error = signal<string | null>(null);
  isConfirmingExit = signal(false);

  // --- Computed (Derived) State Signals ---
  currentQuestion = computed<TestQuestion | null>(() => {
    const test = this.test();
    const index = this.currentQuestionIndex();
    return test ? test.questions[index] : null;
  });

  part4TableContent = computed<{ title: string, markdown: string } | null>(() => {
    const question = this.currentQuestion();
    if (question?.content.part === 'Part 4: Respond to questions using information provided') {
      const content = question.content as RespondWithInfoContent;
      return {
        title: content.tableTitle,
        markdown: content.tableMarkdown
      };
    }
    return null;
  });

  // --- State Mutation Methods ---
  resetState(): void {
    this.state.set('idle');
    this.test.set(null);
    this.answers.set([]);
    this.result.set(null);
    this.currentQuestionIndex.set(0);
    this.error.set(null);
    this.isConfirmingExit.set(false);
  }
}
