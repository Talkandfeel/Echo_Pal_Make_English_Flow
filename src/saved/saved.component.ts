import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { BookmarkService } from '../services/bookmark.service';
import { SavedMessage } from '../app.models';
import { FeedbackComponent } from '../chat/feedback/feedback.component';
import { InfoTableComponent } from '../chat/info-table.component';

type FilterType = 'all' | 'user' | 'model' | 'test-result' | 'info-table';

@Component({
  selector: 'app-saved',
  imports: [FeedbackComponent, InfoTableComponent],
  template: `<!-- Saved Messages View -->
<div class="w-full h-full bg-white flex flex-col">
  <!-- Header -->
  <div class="flex items-center justify-between p-6 border-b border-zinc-200 flex-shrink-0">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 bg-violet-600 rounded-lg flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
            <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-3.13L5 18V4z" />
        </svg>
      </div>
      <h1 class="text-xl font-bold text-stone-900">Saved Items</h1>
    </div>
    @if (bookmarkedMessages().length > 0) {
      <div class="flex items-center">
        @if (!isConfirmingClearAll()) {
          <button 
            (click)="requestClearAll()"
            class="flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-red-600 bg-zinc-100 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-400">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 011-1h4a1 1 0 110 2H8a1 1 0 01-1-1z" clip-rule="evenodd" />
            </svg>
            <span>Clear All</span>
          </button>
        } @else {
          <div class="flex items-center gap-2 animate-fade-in">
            <span class="text-sm font-medium text-zinc-800">Are you sure?</span>
            <button (click)="confirmClearAll()" class="px-3 py-1 text-sm font-semibold rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors">Yes, clear</button>
            <button (click)="cancelClearAll()" class="px-3 py-1 text-sm font-medium rounded-full bg-zinc-200 text-zinc-800 hover:bg-zinc-300 transition-colors">Cancel</button>
          </div>
        }
      </div>
    }
  </div>

  <!-- Filter and Search Controls -->
  <div class="p-6 pb-4 border-b border-zinc-200 flex-shrink-0 bg-white">
    <div class="flex flex-col gap-4">
      <!-- Search Bar -->
      <div class="relative w-full">
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg class="h-5 w-5 text-zinc-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
          </svg>
        </div>
        <input 
          type="text" 
          placeholder="Search saved items..." 
          class="block w-full pl-10 pr-4 py-2 border border-zinc-200 rounded-lg leading-5 bg-white text-zinc-900 placeholder-zinc-500 focus:outline-none focus:placeholder-zinc-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          [value]="searchQuery()"
          (input)="onSearch($event)">
      </div>
      <!-- Role Filters -->
      <div class="flex items-center gap-2 flex-wrap">
        <span class="text-sm font-medium text-zinc-800">Show:</span>
        <button (click)="setFilter('all')" class="px-3 py-1 text-sm font-medium rounded-full transition-colors"
                [class.bg-blue-600]="activeFilter() === 'all'"
                [class.text-white]="activeFilter() === 'all'"
                [class.bg-zinc-100]="activeFilter() !== 'all'"
                [class.text-zinc-800]="activeFilter() !== 'all'"
                [class.hover:bg-zinc-200]="activeFilter() !== 'all'">
          All
        </button>
        <button (click)="setFilter('user')" class="px-3 py-1 text-sm font-medium rounded-full transition-colors"
                [class.bg-blue-600]="activeFilter() === 'user'"
                [class.text-white]="activeFilter() === 'user'"
                [class.bg-zinc-100]="activeFilter() !== 'user'"
                [class.text-zinc-800]="activeFilter() !== 'user'"
                [class.hover:bg-zinc-200]="activeFilter() !== 'user'">
          My Answers
        </button>
        <button (click)="setFilter('model')" class="px-3 py-1 text-sm font-medium rounded-full transition-colors"
                [class.bg-blue-600]="activeFilter() === 'model'"
                [class.text-white]="activeFilter() === 'model'"
                [class.bg-zinc-100]="activeFilter() !== 'model'"
                [class.text-zinc-800]="activeFilter() !== 'model'"
                [class.hover:bg-zinc-200]="activeFilter() !== 'model'">
          Echo's Feedback
        </button>
        <button (click)="setFilter('test-result')" class="px-3 py-1 text-sm font-medium rounded-full transition-colors"
                [class.bg-blue-600]="activeFilter() === 'test-result'"
                [class.text-white]="activeFilter() === 'test-result'"
                [class.bg-zinc-100]="activeFilter() !== 'test-result'"
                [class.text-zinc-800]="activeFilter() !== 'test-result'"
                [class.hover:bg-zinc-200]="activeFilter() !== 'test-result'">
          Full Tests
        </button>
        <button (click)="setFilter('info-table')" class="px-3 py-1 text-sm font-medium rounded-full transition-colors"
                [class.bg-blue-600]="activeFilter() === 'info-table'"
                [class.text-white]="activeFilter() === 'info-table'"
                [class.bg-zinc-100]="activeFilter() !== 'info-table'"
                [class.text-zinc-800]="activeFilter() !== 'info-table'"
                [class.hover:bg-zinc-200]="activeFilter() !== 'info-table'">
          Info Tables
        </button>
      </div>
    </div>
  </div>


  <!-- Content Area -->
  <div class="flex-grow bg-white px-6 pb-6 overflow-y-auto">
    @if (bookmarkedMessages().length > 0) {
       @if (filteredMessages().length > 0) {
        <ul class="space-y-6 mt-6">
          @for(message of filteredMessages(); track message.savedDate){
            <li class="relative group">
              @if (message.type === 'info-table') {
                <div class="bg-cyan-50 border-2 border-cyan-200 rounded-xl shadow-sm">
                  <app-info-table [tableTitle]="message.text" [tableMarkdown]="message.feedback!"></app-info-table>
                  @if(message.savedDate) {
                    <p class="text-base text-zinc-400 text-right p-4 pt-0">Saved on {{ formatSavedDate(message.savedDate) }}</p>
                  }
                </div>
              } @else if ((message.type || 'chat') === 'test-result') {
                <div class="relative">
                  <div class="bg-indigo-50 border-2 border-indigo-200 rounded-xl shadow-sm p-6 space-y-4">
                      <div class="flex items-start justify-between">
                          <div class="flex items-center gap-3">
                              <div class="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                      <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                  </svg>
                              </div>
                              <h2 class="text-xl font-bold text-stone-900">Full Test Result</h2>
                          </div>
                          @if (getScoreFromResultText(message.text); as score) {
                              <p class="text-3xl font-bold text-indigo-600">{{ score }}<span class="text-xl text-zinc-400 font-medium">/200</span></p>
                          }
                      </div>
                      @if(message.savedDate) {
                        <p class="text-base text-zinc-500 text-right -mt-4">Saved on {{ formatSavedDate(message.savedDate) }}</p>
                      }
                      <div>
                          <h3 class="font-semibold text-stone-800 text-lg">Overall Feedback</h3>
                          <p class="text-zinc-800 whitespace-pre-wrap">{{ getOverallFeedbackFromResultText(message.text) }}</p>
                      </div>
                      @if (message.feedback) {
                          <div class="bg-white/50 p-4 rounded-lg">
                              <h3 class="font-semibold text-stone-800 text-lg mb-2">Detailed Breakdown</h3>
                              <app-feedback [feedbackText]="message.feedback"></app-feedback>
                          </div>
                      }
                  </div>
                </div>
              } @else {
                @if (message.role === 'model') {
                    <div class="flex items-start gap-4">
                        <div class="w-10 h-10 rounded-full bg-teal-600 flex items-center justify-center flex-shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M3 10h3v4H3zm4-3h3v10H7zm4 6h3v-4h-3zm4-3h3v4h-3zm4-2h3v6h-3z"></path>
                            </svg>
                        </div>
                        <div class="max-w-2xl w-full flex flex-col items-start">
                            <div class="relative p-4 rounded-xl shadow-sm w-full bg-teal-50 border-2 border-teal-200 text-zinc-800 rounded-bl-none">
                                <p class="leading-relaxed whitespace-pre-wrap text-2xl pb-4">{{ message.text }}</p>
                                @if(message.savedDate) {
                                  <div class="absolute bottom-2 right-3 text-base text-zinc-400">
                                    Saved on {{ formatSavedDate(message.savedDate) }}
                                  </div>
                                }
                            </div>

                            @if (message.feedback) {
                                <app-feedback [feedbackText]="message.feedback"></app-feedback>
                            }
                        </div>
                    </div>
                } @else {
                    <div class="flex items-start gap-4 justify-end">
                        <div class="max-w-2xl w-full flex flex-col items-end">
                            <div class="relative">
                                <div class="p-4 rounded-xl bg-amber-50 border-2 border-amber-200 text-zinc-800 rounded-br-none flex flex-col gap-2">
                                    <p class="leading-relaxed whitespace-pre-wrap text-2xl">{{ message.text }}</p>
                                    @if(message.audioUrl) {
                                      <audio controls [src]="message.audioUrl" class="w-full h-10 rounded-md"></audio>
                                    }
                                    @if(message.savedDate) {
                                      <div class="text-base text-zinc-400 self-end">
                                        Saved on {{ formatSavedDate(message.savedDate) }}
                                      </div>
                                    }
                                </div>
                            </div>
                        </div>
                        <div class="w-10 h-10 rounded-full bg-stone-700 flex items-center justify-center flex-shrink-0 text-white font-bold">
                            U
                        </div>
                    </div>
                }
              }

              @if (messageToDelete() === message) {
                <div class="absolute top-0 right-0 flex items-center gap-1 bg-white p-1 rounded-full shadow animate-fade-in z-10 -mt-2 -mr-2">
                    <span class="text-sm text-zinc-600 pl-2 pr-1">Are you sure?</span>
                    <button (click)="confirmRemoveBookmark()" class="px-3 py-1 text-sm rounded-full bg-red-100 text-red-700 hover:bg-red-200 font-semibold transition-colors">Delete</button>
                    <button (click)="cancelRemoveBookmark()" class="px-3 py-1 text-sm rounded-full bg-zinc-100 text-zinc-800 hover:bg-zinc-200 transition-colors">Cancel</button>
                </div>
              } @else {
                <div class="absolute top-0 right-0 flex items-center gap-1 bg-white p-1 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all focus-within:opacity-100 z-10 -mt-2 -mr-2">
                  @if (copiedMessage() === message) {
                    <span class="flex items-center gap-1.5 text-sm font-semibold text-green-600 px-2 py-1">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                      </svg>
                      Copied!
                    </span>
                  } @else {
                    <button
                        (click)="copyMessage(message)"
                        class="p-1.5 rounded-full text-zinc-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
                        aria-label="Copy message">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2-2H9a2 2 0 01-2-2V9z" />
                            <path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h6a2 2 0 00-2-2H5z" />
                        </svg>
                    </button>
                    <button
                        (click)="shareMessage(message)"
                        class="p-1.5 rounded-full text-zinc-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
                        aria-label="Share message">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                        </svg>
                    </button>
                    <button
                        (click)="requestRemoveBookmark(message)"
                        class="p-1.5 rounded-full text-zinc-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                        aria-label="Remove bookmark">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 011-1h4a1 1 0 110 2H8a1 1 0 01-1-1z" clip-rule="evenodd" />
                        </svg>
                    </button>
                  }
                </div>
              }
            </li>
          }
        </ul>
       } @else {
        <div class="flex flex-col items-center justify-center h-full text-center text-zinc-800">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-zinc-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p class="font-semibold text-zinc-800">No items found</p>
          <p>Try adjusting your search or filters.</p>
        </div>
       }
    } @else {
      <!-- Empty State -->
      <div class="flex flex-col items-center justify-center h-full text-center text-zinc-800">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-zinc-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2v16z" />
          </svg>
          <p class="font-semibold text-zinc-800">You have no saved items.</p>
          <p>Click the 🔖 icon on any chat message or test result to save it for later.</p>
      </div>
    }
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
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SavedComponent {
  private bookmarkService = inject(BookmarkService);
  
  bookmarkedMessages = this.bookmarkService.bookmarkedMessages;
  messageToDelete = signal<SavedMessage | null>(null);
  copiedMessage = signal<SavedMessage | null>(null);

  searchQuery = signal<string>('');
  activeFilter = signal<FilterType>('all');
  isConfirmingClearAll = signal(false);

  filteredMessages = computed(() => {
    const messages = this.bookmarkedMessages();
    const query = this.searchQuery().toLowerCase().trim();
    const filter = this.activeFilter();

    // Sort by date descending, new items first.
    const sortedMessages = [...messages].sort((a, b) => {
        if (a.savedDate && b.savedDate) {
            return new Date(b.savedDate).getTime() - new Date(a.savedDate).getTime();
        }
        return 0; // Keep original order if dates are missing
    });

    return sortedMessages.filter(message => {
      const messageType = message.type || 'chat';
      let filterMatch = false;

      switch (filter) {
        case 'all':
          filterMatch = true;
          break;
        case 'user':
          filterMatch = message.role === 'user' && messageType === 'chat';
          break;
        case 'model':
          filterMatch = message.role === 'model' && messageType === 'chat';
          break;
        case 'test-result':
          filterMatch = messageType === 'test-result';
          break;
        case 'info-table':
          filterMatch = messageType === 'info-table';
          break;
      }
      
      if (!filterMatch) {
        return false;
      }

      if (!query) {
        return true;
      }

      const textMatch = message.text.toLowerCase().includes(query);
      const feedbackMatch = message.feedback?.toLowerCase().includes(query) ?? false;
      
      return textMatch || feedbackMatch;
    });
  });

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  setFilter(filter: FilterType): void {
    this.activeFilter.set(filter);
  }

  requestRemoveBookmark(message: SavedMessage): void {
    this.messageToDelete.set(message);
  }

  confirmRemoveBookmark(): void {
    const message = this.messageToDelete();
    if (message) {
      this.bookmarkService.removeBookmark(message);
    }
    this.messageToDelete.set(null);
  }

  cancelRemoveBookmark(): void {
    this.messageToDelete.set(null);
  }

  requestClearAll(): void {
    this.isConfirmingClearAll.set(true);
  }

  cancelClearAll(): void {
    this.isConfirmingClearAll.set(false);
  }

  confirmClearAll(): void {
    this.bookmarkService.clearAllBookmarks();
    this.isConfirmingClearAll.set(false);
  }

  private formatMessageForSharing(message: SavedMessage): string {
    let textToShare = '';

    if (message.type === 'info-table') {
      textToShare = `[INFO TABLE: ${message.text}]\n\n${message.feedback}`;
      return textToShare;
    }

    if ((message.type || 'chat') === 'test-result') {
      textToShare = message.text;
    } else {
      textToShare = `[${message.role.toUpperCase()}]\n${message.text}`;
    }

    if (message.feedback) {
      // Clean up markdown for plain text copy
      const cleanFeedback = message.feedback.replace(/\*+/g, '');
      textToShare += `\n\n[FEEDBACK]\n${cleanFeedback}`;
    }
    return textToShare;
  }

  copyMessage(message: SavedMessage): void {
    const textToCopy = this.formatMessageForSharing(message);
    navigator.clipboard.writeText(textToCopy).then(() => {
      this.copiedMessage.set(message);
      setTimeout(() => {
        // Reset after a couple of seconds, only if it's still the same message
        if (this.copiedMessage() === message) {
            this.copiedMessage.set(null);
        }
      }, 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
    });
  }

  async shareMessage(message: SavedMessage): Promise<void> {
    const textToShare = this.formatMessageForSharing(message);
    const shareData = {
      title: 'Shared from Echo Pal',
      text: textToShare,
    };

    // Use Web Share API if available
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // User probably cancelled the share, so we can ignore the error.
        console.log('Share was cancelled or failed.', err);
      }
    } else {
      // Fallback for browsers that don't support Web Share API
      this.copyMessage(message);
    }
  }

  getScoreFromResultText(text: string): string | null {
    const match = text.match(/(\d+)\/200/);
    return match ? match[1] : null;
  }

  getOverallFeedbackFromResultText(text: string): string {
    const parts = text.split('\n\n');
    return parts.length > 1 ? parts.slice(1).join('\n\n') : '';
  }
  
  formatSavedDate(isoString?: string): string {
    if (!isoString) {
      return '';
    }
    // toLocaleDateString() uses the browser's default locale and timezone,
    // ensuring the date displayed matches the user's local date.
    return new Date(isoString).toLocaleDateString();
  }
}