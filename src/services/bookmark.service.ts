import { Injectable, signal, effect } from '@angular/core';
import { SavedMessage } from '../app.models';

@Injectable({
  providedIn: 'root',
})
export class BookmarkService {
  private readonly storageKey = 'toeic-bookmarked-messages';
  bookmarkedMessages = signal<SavedMessage[]>([]);

  constructor() {
    this.loadFromLocalStorage();
    // Effect to save to local storage whenever the signal changes.
    effect(() => {
      this.saveToLocalStorage(this.bookmarkedMessages());
    });
  }

  private loadFromLocalStorage(): void {
    try {
      const savedData = localStorage.getItem(this.storageKey);
      if (savedData) {
        const parsedData: SavedMessage[] = JSON.parse(savedData);
        this.bookmarkedMessages.set(parsedData);
      }
    } catch (e) {
      console.error('Failed to parse bookmarks from local storage', e);
      localStorage.removeItem(this.storageKey);
    }
  }

  private saveToLocalStorage(messages: SavedMessage[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(messages));
    } catch (e) {
      console.error('Failed to save bookmarks to local storage', e);
    }
  }

  // FIX: Expanded the 'type' property to include 'info-table' to allow saving info tables.
  addBookmark(message: { text: string; role: 'user' | 'model'; feedback?: string; type?: 'chat' | 'test-result' | 'info-table', audioUrl?: string; }): void {
    if (!this.isBookmarked(message)) {
       const savedMessage: SavedMessage = {
          text: message.text,
          role: message.role,
          feedback: message.feedback,
          type: message.type || 'chat',
          savedDate: new Date().toISOString(),
          audioUrl: message.audioUrl,
      };
      this.bookmarkedMessages.update(messages => [...messages, savedMessage]);
    }
  }

  removeBookmark(messageToRemove: SavedMessage): void {
    this.bookmarkedMessages.update(messages => {
        let indexToRemove = -1;

        if (messageToRemove.savedDate) {
            indexToRemove = messages.findIndex(msg => msg.savedDate === messageToRemove.savedDate);
        } else {
            // Fallback for old data without a date: find the first matching item by content
            indexToRemove = messages.findIndex(msg => 
                !msg.savedDate &&
                msg.text === messageToRemove.text && 
                msg.role === messageToRemove.role && 
                msg.feedback === messageToRemove.feedback &&
                (msg.type || 'chat') === (messageToRemove.type || 'chat')
            );
        }

        if (indexToRemove > -1) {
            // Create a new array without the item at the found index
            return messages.filter((_, index) => index !== indexToRemove);
        }

        return messages; // No change if nothing was found
    });
  }

  // FIX: Expanded the 'type' property to include 'info-table' to allow checking info tables.
  isBookmarked(message: { text: string; role: 'user' | 'model'; feedback?: string; type?: 'chat' | 'test-result' | 'info-table', audioUrl?: string; }): boolean {
    return this.bookmarkedMessages().some(
      msg => msg.text === message.text && msg.role === message.role && msg.feedback === message.feedback && (msg.type || 'chat') === (message.type || 'chat')
    );
  }

  clearAllBookmarks(): void {
    this.bookmarkedMessages.set([]);
  }
}
