import { Component, ChangeDetectionStrategy, input, output, effect, signal, inject } from '@angular/core';
import { Message, PracticeMode } from '../app.models';
import { FeedbackComponent } from './feedback/feedback.component';
import { RephrasePopupComponent } from './rephrase-popup/rephrase-popup.component';
import { AiService } from '../services/gemini.service';
import { BookmarkService } from '../services/bookmark.service';

@Component({
  selector: 'app-chat-body',
  imports: [FeedbackComponent, RephrasePopupComponent],
  template: `
 @if (practiceMode() === 'describe-image') {
    <div class="p-6 pb-0 flex-shrink-0">
      <div class="max-w-4xl mx-auto">
        @if (isGeneratingImage()) {
          <div class="aspect-[4/3] w-full bg-zinc-200 rounded-lg animate-pulse flex items-center justify-center">
            <div class="flex items-center text-zinc-800">
              <svg class="w-8 h-8 text-zinc-400 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="http://www.w3.org/2000/svg">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span class="ml-4 text-base font-medium">Generating an image for you...</span>
            </div>
          </div>
        }
        @if (generatedImage(); as imageSrc) {
          <div class="w-full aspect-[4/3] rounded-lg overflow-hidden shadow-lg border border-zinc-200">
             <img [src]="imageSrc" alt="TOEIC practice image" class="w-full h-full object-cover">
          </div>
        }
      </div>
    </div>
  }

  <div class="p-6" [class.pt-4]="practiceMode() === 'describe-image'">
    <div class="max-w-4xl mx-auto">
      @if(conversation().length === 0 && practiceMode() === 'conversation') {
      <div class="text-center pt-20">
        <div class="inline-block bg-white p-6 rounded-full shadow-lg mb-6 border-4 border-zinc-100">
          <div class="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center flex-hint-center">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 14c1.654 0 3-1.346 3-3V5c0-1.654-1.346-3-3-3S9 3.346 9 5v6c0 1.654 1.346 3 3 3zm5-3c0 2.757-2.243 5-5 5s-5-2.243-5-5H5c0 3.529 2.612 6.447 6 6.926V22h2v-4.074c3.388-.479 6-3.397 6-6.926h-2z"/>
            </svg>
          </div>
        </div>
        <h2 class="text-3xl font-bold text-stone-800">Let's Talk!</h2>
        <p class="text-zinc-800 mt-2 text-lg">Ready when you are! Just click the mic below to start chatting with me.</p>
      </div>
      }
      <div class="space-y-8">
        @for (message of conversation(); track $index; let isLast = $last) {
          @if (message.role === 'model') {
            <div class="flex items-start gap-4 justify-start">
              <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-blue-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3 10h3v4H3zm4-3h3v10H7zm4 6h3v-4h-3zm4-3h3v4h-3zm4-2h3v6h-3z"></path>
                </svg>
              </div>
              <div class="max-w-2xl w-full flex flex-col items-start">
                <div class="relative"> 
                  <div class="relative p-4 rounded-2xl bg-white text-zinc-800 rounded-bl-none shadow-sm">
                    @if (message.scenario && message.questions && message.questions.length > 0) {
                      <div class="space-y-3" [class.pr-10]="isLast && isSpeaking()">
                        <p class="leading-relaxed whitespace-pre-wrap text-2xl">{{ message.text }}</p>
                        <div class="p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                          <p class="leading-relaxed text-2xl"><strong class="font-semibold text-stone-800">Scenario:</strong> {{ message.scenario }}</p>
                        </div>
                      </div>
                    } @else {
                      <p 
                        class="leading-relaxed whitespace-pre-wrap text-2xl" 
                        [class.pr-10]="isLast && isSpeaking()"
                        [class.text-zinc-400]="practiceMode() === 'respond-with-info'">
                        {{ message.text }}
                      </p>
                    }
                    @if (isLast && isSpeaking()) {
                    <button (click)="stopSpeaking.emit()" class="absolute top-3 right-3 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 rounded-full p-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-400" aria-label="Stop speaking">
                      <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 6h12v12H6z"></path>
                      </svg>
                    </button>
                    }
                  </div>
                </div>
                @if (message.feedback) {
                  <app-feedback [feedbackText]="message.feedback"></app-feedback>
                } 
                @if (message.grounding && message.grounding.length > 0) {
                <div class="border border-zinc-200 bg-white mt-3 p-4 rounded-2xl w-full shadow-sm">
                  <h4 class="font-bold text-sm mb-2 text-zinc-800 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-zinc-400" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
                      <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
                    </svg>
                    Sources
                  </h4>
                  <ul class="space-y-1 text-sm">
                    @for(link of message.grounding; track link.uri){
                    <li class="truncate">
                      <a [href]="link.uri" target="_blank" class="text-blue-500 hover:underline">{{ link.title }}</a>
                    </li>
                    }
                  </ul>
                </div>
                }
                <!-- Action Buttons -->
                <div class="mt-2">
                  <button 
                    (click)="bookmarkService.addBookmark(message)"
                    [disabled]="bookmarkService.isBookmarked(message)"
                    class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-white border border-zinc-200 hover:border-blue-300 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">
                    @if(bookmarkService.isBookmarked(message)) {
                      <span class="text-lg">📌</span>
                      <span>Saved</span>
                    } @else {
                      <span class="text-lg">🔖</span>
                      <span>Save It</span>
                    }
                  </button>
                </div>
              </div>
            </div>
          } @else {
            <div class="flex items-start gap-4 justify-end">
              <div class="max-w-2xl w-full flex flex-col items-end">
                <div class="relative">
                  <div class="relative p-4 rounded-2xl bg-blue-600 text-white rounded-br-none">
                    <p class="leading-relaxed whitespace-pre-wrap text-2xl">{{ message.text }}</p>
                    @if(message.audioUrl) {
                      <audio controls [src]="message.audioUrl" class="w-full h-10 rounded-md mt-2"></audio>
                    }
                  </div>
                  @if (rephraseState()?.messageIndex === $index) {
                    <app-rephrase-popup
                      [isLoading]="rephraseState()!.isLoading"
                      [suggestions]="rephraseState()!.suggestions"
                      (close)="closeRephrasePopup()">
                    </app-rephrase-popup>
                  }
                </div>
                @if (message.feedback) {
                  <app-feedback [feedbackText]="message.feedback"></app-feedback>
                }
                <!-- Action Buttons -->
                <div class="mt-2 flex items-center gap-2">
                  <button 
                    (click)="onRephraseClick(message.text, $index)"
                    [disabled]="rephraseState()?.isLoading && rephraseState()?.messageIndex === $index"
                    class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-white border border-zinc-200 hover:border-blue-300 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">
                    <span class="text-lg">🪄</span>
                    <span>Rephrase It</span>
                  </button>
                  <button 
                    (click)="bookmarkService.addBookmark(message)"
                    [disabled]="bookmarkService.isBookmarked(message)"
                    class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-white border border-zinc-200 hover:border-blue-300 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">
                    @if(bookmarkService.isBookmarked(message)) {
                      <span class="text-lg">📌</span>
                      <span>Saved</span>
                    } @else {
                      <span class="text-lg">🔖</span>
                      <span>Save It</span>
                    }
                  </button>
                </div>
              </div>
              <div class="w-10 h-10 rounded-full bg-stone-700 flex items-center justify-center flex-shrink-0 text-white font-bold">
                U
              </div>
            </div>
          }
        } 
        
        @if (isLoading() && conversation()[conversation().length - 1]?.role === 'user') {
          <div class="flex items-start gap-4 justify-start">
            <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-blue-600" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 10h3v4H3zm4-3h3v10H7zm4 6h3v-4h-3zm4-3h3v4h-3zm4-2h3v6h-3z"></path>
              </svg>
            </div>
            <div class="p-4 rounded-2xl bg-white text-zinc-800 rounded-bl-none shadow-sm flex items-center space-x-2">
              <div class="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse"></div>
              <div class="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse" style="animation-delay: 0.2s;"></div>
              <div class="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse" style="animation-delay: 0.4s;"></div>
            </div>
          </div>
        }
      </div>

      <!-- Model Answer Section -->
      @if (canShowModelAnswer() && !modelAnswer() && !isLoading()) {
        <div class="flex justify-end mt-4">
          <div class="max-w-2xl w-full flex items-end flex-col">
            <button (click)="requestModelAnswer.emit()" [disabled]="isLoading()" class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-white border border-zinc-200 hover:border-blue-300 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">
              <span class="text-lg">⭐</span>
              <span>Show Model Answer</span>
            </button>
          </div>
        </div>
      }
      @if (modelAnswer(); as answer) {
        <div class="mt-8 flex justify-start gap-4">
          <div class="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </div>
          <div class="max-w-2xl w-full">
            <div class="border border-yellow-200 bg-yellow-50/50 p-4 rounded-2xl w-full shadow-sm rounded-bl-none">
              <div class="flex items-center justify-between mb-2">
                 <h4 class="font-bold text-sm text-yellow-800 flex items-center gap-2">
                  Model Answer
                </h4>
                <button (click)="playModelAnswer.emit()" [disabled]="isSpeaking()" class="flex items-center gap-1.5 text-sm font-medium text-yellow-700 hover:text-yellow-900 bg-yellow-100 hover:bg-yellow-200 px-2.5 py-1 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-400 disabled:opacity-60">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M2.003 5.884L10 2.682l7.997 3.202A.75.75 0 0118 6.682V14a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 012 14V6.682a.75.75 0 01.003-.798zM10 4.21L4.5 6.41v7.09h11V6.41L10 4.21z"></path><path d="M8.25 8.682a.75.75 0 00-1.5 0v2.636a.75.75 0 001.5 0V8.682zM10.75 8.682a.75.75 0 00-1.5 0v2.636a.75.75 0 001.5 0V8.682zM13.25 8.682a.75.75 0 00-1.5 0v2.636a.75.75 0 001.5 0V8.682z"></path></svg>
                  <span>Play</span>
                </button>
              </div>
              <p class="text-xl text-stone-800 leading-relaxed whitespace-pre-wrap">{{ answer }}</p>
            </div>
          </div>
        </div>
      }
      @if (isLoading() && canShowModelAnswer() && !modelAnswer()) {
        <div class="mt-8 flex justify-start gap-4">
            <div class="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-yellow-500" viewBox="0 0 20 20" fill="currentColor"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
            </div>
            <div class="p-4 rounded-2xl bg-yellow-50/50 text-zinc-800 rounded-bl-none shadow-sm flex items-center space-x-2 border border-yellow-200">
                <div class="w-2.5 h-2.5 bg-yellow-500 rounded-full animate-pulse"></div>
                <div class="w-2.5 h-2.5 bg-yellow-500 rounded-full animate-pulse" style="animation-delay: 0.2s;"></div>
                <div class="w-2.5 h-2.5 bg-yellow-500 rounded-full animate-pulse" style="animation-delay: 0.4s;"></div>
            </div>
        </div>
      }

    </div>
  </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block'
  }
})
export class ChatBodyComponent {
  practiceMode = input.required<PracticeMode | null>();
  isGeneratingImage = input.required<boolean>();
  generatedImage = input.required<string | null>();
  conversation = input.required<Message[]>();
  isLoading = input.required<boolean>();
  isSpeaking = input.required<boolean>();
  modelAnswer = input<string | null>();
  canShowModelAnswer = input.required<boolean>();

  stopSpeaking = output<void>();
  requestModelAnswer = output<void>();
  playModelAnswer = output<void>();

  aiService = inject(AiService);
  bookmarkService = inject(BookmarkService);

  rephraseState = signal<{ messageIndex: number; suggestions: string[]; isLoading: boolean } | null>(null);

  async onRephraseClick(messageText: string, index: number): Promise<void> {
    const currentState = this.rephraseState();
    if (currentState?.isLoading && currentState?.messageIndex === index) {
      return; // Already loading for this message
    }
    if (currentState?.messageIndex === index) {
      this.rephraseState.set(null); // Toggle to close if already open
      return;
    }

    this.rephraseState.set({ messageIndex: index, suggestions: [], isLoading: true });

    try {
      const result = await this.aiService.rephraseText(messageText);
      // Gemini might return bullet points or numbered lists, so we clean it up.
      const suggestions = result
        .split('\n')
        .map(s => s.trim().replace(/^(- |\* |\d+\. )/, ''))
        .filter(Boolean);

      // Check if we are still supposed to show the popup for this index
      if (this.rephraseState()?.messageIndex === index) {
        this.rephraseState.update(s => s ? { ...s, suggestions, isLoading: false } : null);
      }
    } catch (e) {
      console.error("Failed to get rephrasing suggestions", e);
      // Only close if it's still the active one
      if (this.rephraseState()?.messageIndex === index) {
        this.rephraseState.set(null);
      }
    }
  }

  closeRephrasePopup(): void {
    this.rephraseState.set(null);
  }
}
