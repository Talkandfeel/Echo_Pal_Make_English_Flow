import { Component, ChangeDetectionStrategy, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PracticeMode } from '../app.models';
import { ProgressStateService } from './services/progress-state.service';
import { ProgressService } from './services/progress.service';

@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="w-full h-full bg-zinc-50 flex flex-col">
  <!-- Header -->
  <div class="flex items-center justify-between p-6 border-b border-zinc-200 flex-shrink-0 bg-white">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      </div>
      <h1 class="text-xl font-bold text-stone-900">Personal Progress Plan</h1>
    </div>
    @if (state.status() === 'report') {
      <button 
        (click)="service.generateReport()"
        [disabled]="!state.canRefresh() || state.isLoading()"
        class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed">
        @if (state.isLoading()) {
          <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-zinc-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>Refreshing...</span>
        } @else {
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.899 2.186l-1.42.355a5.002 5.002 0 00-8.59-1.832V5a1 1 0 01-2 0V3a1 1 0 011-1zm12 15a1 1 0 01-1-1v-2.101a7.002 7.002 0 01-11.899-2.186l1.42-.355a5.002 5.002 0 008.59 1.832V15a1 1 0 012 0v2a1 1 0 01-1-1z" clip-rule="evenodd"></path>
          </svg>
          <span>Refresh Report</span>
        }
      </button>
    }
  </div>

  <!-- Content Area -->
  <div class="flex-grow overflow-y-auto p-6">
    <div class="max-w-4xl mx-auto">
      @switch (state.status()) {
        @case ('insufficient') {
          <div class="text-center flex flex-col items-center justify-center h-full pt-16">
            <div class="w-20 h-20 rounded-full bg-zinc-200 text-zinc-500 flex items-center justify-center mb-6 ring-8 ring-zinc-100">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h2 class="text-3xl font-bold text-stone-800">Unlock Your Personal Progress Plan!</h2>
            <p class="text-zinc-800 my-4 text-lg max-w-2xl">The more you practice, the smarter Echo gets. Save at least <strong class="font-semibold text-stone-900">5 feedback items</strong> from your practice sessions to generate your first AI-powered improvement plan.</p>
            <p class="text-base text-zinc-500">(You've saved {{ state.savedFeedback().length }} so far)</p>
            <button (click)="goToPractice()" class="mt-8 bg-blue-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300 transition-all text-lg shadow-lg">
              Start Practicing
            </button>
          </div>
        }
        @case ('ready') {
           <div class="text-center flex flex-col items-center justify-center h-full pt-16">
            <div class="w-20 h-20 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-6 ring-8 ring-blue-50">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
            </div>
            <h2 class="text-3xl font-bold text-stone-800">Ready for Your Personalized Plan?</h2>
            <p class="text-zinc-800 my-4 text-lg max-w-2xl">Based on your {{ state.savedFeedback().length }} saved feedback items, Echo can create a tailored plan to help you improve.</p>
            @if(state.isLoading()) {
              <div class="mt-8 flex flex-col items-center">
                <svg class="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p class="text-zinc-800 mt-4 text-base">Echo is reviewing your feedback...</p>
              </div>
            } @else {
              <button (click)="service.generateReport()" class="mt-8 bg-blue-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300 transition-all text-lg shadow-lg">
                Generate My Progress Plan
              </button>
            }
          </div>
        }
        @case ('report') {
          @if (state.report(); as r) {
            <div class="space-y-8 animate-fade-in">
              <!-- AI Coach Summary -->
              <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200 flex items-start gap-5">
                <div class="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-7 h-7 text-blue-600" viewBox="0 0 24 24" fill="currentColor"><path d="M3 10h3v4H3zm4-3h3v10H7zm4 6h3v-4h-3zm4-3h3v4h-3zm4-2h3v6h-3z"></path></svg>
                </div>
                <div>
                  <h3 class="font-bold text-lg text-stone-800">AI Coach Summary</h3>
                  <p class="text-zinc-800 text-lg mt-1" [innerHTML]="renderMarkdown(r.overallSummary)"></p>
                </div>
              </div>

              <!-- Key Improvement Areas -->
              <div>
                <h3 class="text-xl font-bold text-stone-800 mb-4">Your Top Areas to Focus On</h3>
                <div class="grid md:grid-cols-2 gap-6">
                  @for (area of r.improvementAreas; track area.title) {
                    <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
                      <h4 class="font-semibold text-lg text-stone-800">{{ area.title }}</h4>
                      <p class="text-zinc-800 text-lg mt-1" [innerHTML]="renderMarkdown(area.explanation)"></p>
                    </div>
                  }
                </div>
              </div>

              <!-- Action Plan -->
              <div>
                <h3 class="text-xl font-bold text-stone-800 mb-4">Your Path to Improvement</h3>
                <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
                  <ul class="space-y-4">
                    @for (action of state.allActionItems(); track action) {
                      <li class="flex items-start gap-3">
                        <input 
                          type="checkbox" 
                          [id]="action" 
                          [checked]="state.checkedActions().has(action)"
                          (change)="toggleAction(action)"
                          class="mt-1.5 h-5 w-5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 cursor-pointer">
                        <label 
                          [for]="action" 
                          class="text-zinc-800 text-lg flex-1 cursor-pointer transition-colors"
                          [class.line-through]="state.checkedActions().has(action)"
                          [class.text-zinc-400]="state.checkedActions().has(action)">
                          @for(part of parseActionPlan(action); track $index) {
                            @if (part.isLink) {
                              <button (click)="goToPractice(part.mode)" class="font-semibold text-blue-600 hover:text-blue-700 underline">{{ part.text }}</button>
                            } @else {
                              @if (part.isBold) {
                                <strong>{{ part.text }}</strong>
                              } @else {
                                <span>{{ part.text }}</span>
                              }
                            }
                          }
                        </label>
                      </li>
                    }
                  </ul>
                </div>
              </div>
            </div>
          }
        }
      }
      @if (state.error(); as errorMessage) {
        <div class="mt-8 flex flex-col items-center justify-center text-center text-zinc-800 bg-red-50 p-6 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-red-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <p class="font-semibold text-red-700">Oops! Something went wrong.</p>
            <p>{{ errorMessage }}</p>
        </div>
      }
    </div>
  </div>
</div>
  `,
  providers: [ProgressStateService, ProgressService],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressComponent {
  // Expose services to the template. The component orchestrates UI interactions.
  public state = inject(ProgressStateService);
  public service = inject(ProgressService);

  navigateTo = output<{ view: 'chat'; mode?: PracticeMode }>();

  private practiceModeMap: { [key: string]: PracticeMode } = {
    'Describe an Image': 'describe-image',
    'Freestyle Conversation': 'conversation',
    'Respond to Questions': 'respond-question',
    'Respond with Info': 'respond-with-info',
    'Express an Opinion': 'express-opinion',
  };

  renderMarkdown(text: string): string {
    if (!text) {
      return '';
    }
    // Convert **bold** to <strong> tags.
    // This is a simplified parser; for more complex needs, a library would be better.
    // It's important to be aware of potential XSS if the source isn't trusted.
    // Here we trust the Gemini prompt to not inject malicious HTML.
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  }

  parseActionPlan(text: string): { text: string; isLink: boolean; isBold?: boolean; mode?: PracticeMode }[] {
    const parts: { text: string; isLink: boolean; isBold?: boolean; mode?: PracticeMode }[] = [];
    const modeNames = Object.keys(this.practiceModeMap).map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    // Regex to find either a mode name, or a bolded section.
    const regex = new RegExp(`(${modeNames}|\\*\\*.*?\\*\\*)`, 'gi');

    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      // Add the text before the current match as a plain part
      if (match.index > lastIndex) {
        parts.push({ text: text.substring(lastIndex, match.index), isLink: false });
      }

      const matchedText = match[0];
      const unstyledMatchedText = matchedText.replace(/\*\*/g, '');
      const modeKey = Object.keys(this.practiceModeMap).find(k => k.toLowerCase() === unstyledMatchedText.toLowerCase());

      if (modeKey) {
        // Matched a practice mode, whether it was bold or not. Render as a link.
        parts.push({ text: unstyledMatchedText, isLink: true, mode: this.practiceModeMap[modeKey] });
      } else { 
        // Didn't match a practice mode, so it must be a regular bolded text from the `**...**` part of the regex.
        parts.push({ text: unstyledMatchedText, isLink: false, isBold: true });
      }
      
      lastIndex = regex.lastIndex;
    }

    // Add any remaining text after the last match
    if (lastIndex < text.length) {
      parts.push({ text: text.substring(lastIndex), isLink: false });
    }

    return parts.length > 0 ? parts : [{ text, isLink: false }];
  }


  goToPractice(mode?: PracticeMode): void {
    this.navigateTo.emit({ view: 'chat', mode: mode });
  }

  toggleAction(action: string): void {
    this.state.toggleAction(action);
  }
}
