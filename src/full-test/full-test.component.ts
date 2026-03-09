import { Component, ChangeDetectionStrategy, inject, output, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TimerService } from '../services/timer.service';
import { BookmarkService } from '../services/bookmark.service';
import { SavedMessage } from '../app.models';
import { TestResult } from './test.models';
import { InfoTableComponent } from '../chat/info-table.component';
import { FullTestStateService } from './full-test-state.service';
import { FullTestOrchestratorService } from './full-test-orchestrator.service';
import { SpeechService } from '../services/speech.service';

@Component({
  selector: 'app-full-test',
  template: `
<div class="w-full h-full bg-white flex flex-col">
@switch (state()) {
  @case ('idle') {
    <div class="flex-grow flex flex-col items-center justify-center text-center p-8">
        <div class="w-20 h-20 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mb-6 ring-8 ring-indigo-50">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        </div>
        <h1 class="text-3xl font-bold text-stone-800">Full TOEIC Speaking Mock Test</h1>
        <p class="text-zinc-800 my-4 text-lg max-w-2xl">
          This is a complete simulation of the TOEIC speaking test. You will be guided through all 11 questions with official timings.
          Ensure you are in a quiet environment before you begin.
        </p>
        <div class="my-4 p-4 bg-zinc-50 border border-zinc-200 rounded-lg max-w-md text-left text-sm space-y-2">
            <p><strong>Part 1:</strong> Read a text aloud (2 questions)</p>
            <p><strong>Part 2:</strong> Describe a picture (2 questions)</p>
            <p><strong>Part 3:</strong> Respond to questions (3 questions)</p>
            <p><strong>Part 4:</strong> Respond with information (3 questions)</p>
            <p><strong>Part 5:</strong> Express an opinion (1 question)</p>
        </div>
        <button (click)="orchestratorService.prepareTest()" class="mt-4 bg-indigo-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-300 transition-all text-lg shadow-lg">
          Prepare Test
        </button>
         <button (click)="exitTest.emit()" class="mt-4 text-sm text-zinc-500 hover:text-zinc-800">
            Back to Practice Modes
        </button>
    </div>
  }
  @case ('generating') {
    <div class="flex-grow flex flex-col items-center justify-center text-center p-8">
        <svg class="animate-spin h-10 w-10 text-indigo-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <h2 class="text-2xl font-semibold text-stone-800">Generating Your Test...</h2>
        <p class="text-zinc-800 mt-2">Please wait while we prepare a unique set of questions for you.</p>
    </div>
  }
  @case ('ready') {
    <div class="flex-grow flex flex-col items-center justify-center text-center p-8">
       <div class="w-20 h-20 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-6 ring-8 ring-green-50">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 class="text-3xl font-bold text-stone-800">Your Test is Ready!</h1>
        <p class="text-zinc-800 my-4 text-lg max-w-2xl">The test will begin as soon as you click the button below. Good luck!</p>
        @if (stateService.error(); as errorMessage) {
            <p class="text-red-600 bg-red-50 p-3 rounded-lg">{{errorMessage}}</p>
        }
        <button (click)="orchestratorService.startTest()" class="mt-4 bg-green-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300 transition-all text-lg shadow-lg">
          Start Test Now
        </button>
        <button (click)="exitTest.emit()" class="mt-4 text-sm text-zinc-500 hover:text-zinc-800">
            Cancel
        </button>
    </div>
  }
  @case ('running') {
    @if(stateService.currentQuestion(); as q) {
      <div class="flex flex-col h-full">
        <!-- Header -->
        <header class="p-4 bg-white border-b border-zinc-200 flex-shrink-0 z-10 shadow-sm flex items-center justify-between">
            <h2 class="font-semibold text-zinc-800 text-base">
                {{ q.content.part }} - Question {{ q.questionNumber }} of 11
            </h2>
            <div class="flex items-center gap-4">
              <div class="flex items-center gap-2 py-1 px-3 bg-zinc-100 rounded-lg w-fit text-lg font-medium">
                  @if(timerState() === 'preparing') {
                    <span class="text-amber-600">Preparing...</span>
                  } @else if(timerState() === 'responding') {
                    <span class="text-red-600">Responding...</span>
                  } @else {
                     <span class="text-zinc-800">Time:</span>
                  }
                  <span class="font-mono font-semibold text-zinc-800 w-14 text-center">{{ formatTime(timerCountdown()) }}</span>
              </div>
              <div class="w-px h-6 bg-zinc-200"></div>
              <div>
                @if (!stateService.isConfirmingExit()) {
                    <button (click)="orchestratorService.requestExit()" class="w-8 h-8 flex items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 transition-colors" aria-label="Leave test">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                } @else {
                    <div class="flex items-center gap-2 animate-fade-in">
                        <span class="text-sm font-medium text-zinc-800">Leave test?</span>
                        <button (click)="confirmExit()" class="px-3 py-1 text-sm font-semibold rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors">Yes</button>
                        <button (click)="orchestratorService.cancelExit()" class="px-3 py-1 text-sm font-medium rounded-full bg-zinc-200 text-zinc-800 hover:bg-zinc-300 transition-colors">No</button>
                    </div>
                }
              </div>
            </div>
        </header>
        <!-- Content -->
        <div class="flex-grow p-6 overflow-y-auto bg-zinc-50">
            <div class="max-w-4xl mx-auto space-y-6">
              @if (stateService.part4TableContent(); as table) {
                <app-info-table 
                  [tableTitle]="table.title" 
                  [tableMarkdown]="table.markdown">
                </app-info-table>
              }

              @switch (q.content.part) {
                @case ('Part 1: Read a text aloud') {
                   <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
                    <h3 class="font-semibold text-lg mb-2">Read the text below aloud.</h3>
                    <p class="text-2xl leading-relaxed text-stone-800">{{ q.content.text }}</p>
                   </div>
                }
                @case ('Part 2: Describe a picture') {
                    <div class="w-full aspect-[4/3] rounded-lg overflow-hidden shadow-lg border border-zinc-200">
                        <img [src]="q.content.imageUrl" alt="TOEIC practice image" class="w-full h-full object-cover">
                    </div>
                }
                @case ('Part 3: Respond to questions') {
                    <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
                        @if(q.questionNumber === 5) {
                            <p class="text-base text-zinc-500 mb-2">Scenario:</p>
                            <p class="text-lg italic text-stone-800 mb-4">{{ q.content.scenario }}</p>
                            <div class="w-full h-px bg-zinc-200 my-4"></div>
                        }
                        <h3 class="font-semibold text-lg mb-2">Listen and respond to the question.</h3>
                        <p class="text-2xl leading-relaxed text-stone-800">{{ q.content.question }}</p>
                   </div>
                }
                @case ('Part 4: Respond to questions using information provided') {
                  <!-- Question text is intentionally hidden for Part 4 to simulate the real test -->
                }
                @case ('Part 5: Express an opinion') {
                    <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
                        <h3 class="font-semibold text-lg mb-2">Express your opinion on the following topic.</h3>
                        <p class="text-2xl leading-relaxed text-stone-800">{{ q.content.topic }}</p>
                    </div>
                }
              }
            </div>
        </div>
        <!-- Footer -->
        <div class="p-6 bg-white border-t border-zinc-200 flex-shrink-0 text-center">
            <button [disabled]="true" class="relative w-20 h-20 rounded-full text-white transition-all" [class.bg-red-500]="isRecording()" [class.bg-blue-600]="!isRecording()">
                <span class="absolute inset-0 bg-black/10 rounded-full animate-ping" [class.hidden]="!isRecording()"></span>
                <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 mx-auto relative" viewBox="0 0 24 24" fill="currentColor">
                  @if (isRecording()) {
                    <path d="M6 6h12v12H6z"></path>
                  } @else {
                    <path d="M12 14c1.654 0 3-1.346 3-3V5c0-1.654-1.346-3-3-3S9 3.346 9 5v6c0 1.654 1.346 3 3 3zm5-3c0 2.757-2.243 5-5 5s-5-2.243-5-5H5c0 3.529 2.612 6.447 6 6.926V22h2v-4.074c3.388-.479 6-3.397 6-6.926h-2z"></path>
                  }
                </svg>
            </button>
        </div>
      </div>
    }
  }
  @case ('scoring') {
    <div class="flex-grow flex flex-col items-center justify-center text-center p-8">
        <svg class="animate-spin h-10 w-10 text-indigo-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <h2 class="text-2xl font-semibold text-stone-800">Calculating Your Score...</h2>
        <p class="text-zinc-800 mt-2">Echo is carefully analyzing your responses. This may take a moment.</p>
    </div>
  }
  @case ('results') {
    @if(stateService.result(); as res) {
      <div class="flex flex-col h-full">
         <header class="p-4 bg-white border-b border-zinc-200 flex-shrink-0 z-10 shadow-sm flex items-center justify-between">
            <h2 class="font-semibold text-zinc-800 text-base">
                Your Mock Test Results
            </h2>
         </header>
         <div class="flex-grow p-6 overflow-y-auto bg-zinc-50">
            <div class="max-w-4xl mx-auto space-y-6">
                <!-- Score -->
                <div class="text-center bg-white p-8 rounded-xl shadow-lg border border-zinc-200">
                    <p class="text-sm font-semibold text-zinc-500 uppercase tracking-wider">Estimated Score</p>
                    <p class="text-7xl font-bold text-indigo-600 my-2">{{ res.score }} <span class="text-3xl text-zinc-400 font-medium">/ 200</span></p>
                </div>
                <!-- Overall Feedback -->
                <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
                    <h3 class="font-bold text-lg mb-2 text-stone-800">Overall Feedback</h3>
                    <div class="prose prose-sm max-w-none text-zinc-800" [innerHTML]="renderMarkdown(res.feedback)"></div>
                </div>
                <!-- Breakdown -->
                 <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
                    <h3 class="font-bold text-lg mb-4 text-stone-800">Feedback by Part</h3>
                    <div class="space-y-4">
                        @for(breakdown of res.breakdown; track breakdown.part) {
                            <div>
                                <h4 class="font-semibold text-stone-800">{{ breakdown.part }}</h4>
                                <div class="prose prose-sm max-w-none text-zinc-800" [innerHTML]="renderMarkdown(breakdown.feedback)"></div>
                            </div>
                        }
                    </div>
                </div>
                <div class="text-center pt-4 flex items-center justify-center gap-4">
                  <button 
                    (click)="saveResult(res)"
                    [disabled]="isResultSaved(res)"
                    class="flex items-center gap-2 font-bold py-2 px-6 rounded-lg transition-all focus:outline-none focus:ring-4 disabled:opacity-70 disabled:cursor-not-allowed"
                    [class.bg-white]="!isResultSaved(res)"
                    [class.text-indigo-600]="!isResultSaved(res)"
                    [class.border-2]="!isResultSaved(res)"
                    [class.border-indigo-600]="!isResultSaved(res)"
                    [class.hover:bg-indigo-50]="!isResultSaved(res)"
                    [class.focus:ring-indigo-300]="!isResultSaved(res)"
                    [class.bg-green-100]="isResultSaved(res)"
                    [class.text-green-800]="isResultSaved(res)"
                    [class.border-2]="isResultSaved(res)"
                    [class.border-green-200]="isResultSaved(res)">
                    @if(isResultSaved(res)) {
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                      </svg>
                      <span>Result Saved</span>
                    } @else {
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-3.13L5 18V4z" />
                      </svg>
                      <span>Save Result</span>
                    }
                  </button>
                  <button (click)="exitTest.emit()" class="bg-indigo-600 text-white font-bold py-2.5 px-6 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-300 transition-all">
                    Finish Review
                  </button>
                </div>
            </div>
         </div>
      </div>
    } @else {
        <div class="flex-grow flex flex-col items-center justify-center text-center p-8">
            <p>No results available.</p>
             <button (click)="exitTest.emit()" class="mt-4 text-sm text-zinc-500 hover:text-zinc-800">
                Back to Practice Modes
            </button>
        </div>
    }
  }
}
</div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [TimerService, FullTestOrchestratorService],
  imports: [CommonModule, InfoTableComponent],
  styles: [`
    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .animate-fade-in {
      animation: fade-in 0.2s ease-out forwards;
    }
  `],
})
export class FullTestComponent implements OnDestroy {
  // Public services for template binding and delegation
  public stateService = inject(FullTestStateService);
  public orchestratorService = inject(FullTestOrchestratorService);
  
  // Services used only in the component logic
  private bookmarkService = inject(BookmarkService);
  private timerService = inject(TimerService); // For formatting
  private speechService = inject(SpeechService); // For isRecording state

  // Outputs
  // FIX: Replaced incorrect signal piping with a proper output emitter.
  testInProgress = output<boolean>();
  exitTest = output<void>();

  // --- Directly expose state from services to the template ---
  state = this.stateService.state;
  isRecording = this.speechService.isRecording;
  timerState = this.timerService.state;
  timerCountdown = this.timerService.countdown;

  constructor() {
    // FIX: Use an effect to emit the test progress status whenever the state changes.
    effect(() => {
      const s = this.stateService.state();
      this.testInProgress.emit(s !== 'idle' && s !== 'results');
    });
  }
  
  ngOnDestroy(): void {
    // The orchestrator service, which holds the subscriptions, will be destroyed with the component
    this.stateService.resetState();
  }

  confirmExit(): void {
    this.orchestratorService.confirmExit(() => this.exitTest.emit());
  }

  formatTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  renderMarkdown(markdown: string): string {
    if (!markdown) {
      return '';
    }

    const lines = markdown.split('\n');
    let html = '';
    let inList = false;

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.startsWith('* ')) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        const itemContent = trimmedLine.substring(2).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html += `<li>${itemContent}</li>`;
      } else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        if (trimmedLine) {
          const pContent = trimmedLine.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
          html += `<p>${pContent}</p>`;
        }
      }
    }

    if (inList) {
      html += '</ul>';
    }

    return html;
  }

  private formatResultToMessage(result: TestResult): SavedMessage {
    const text = `Full Mock Test Result: ${result.score}/200\n\n${result.feedback}`;
    
    const feedback = result.breakdown
        .map(b => `* **${b.part}**\n${b.feedback}`)
        .join('\n\n');

    return {
        role: 'model',
        text,
        feedback,
        type: 'test-result',
    };
  }

  saveResult(result: TestResult): void {
    const messageToSave = this.formatResultToMessage(result);
    this.bookmarkService.addBookmark(messageToSave);
  }

  isResultSaved(result: TestResult): boolean {
    const messageToSave = this.formatResultToMessage(result);
    return this.bookmarkService.isBookmarked(messageToSave);
  }
}
