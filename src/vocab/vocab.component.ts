import { Component, ChangeDetectionStrategy, signal, OnInit, inject } from '@angular/core';
import { AiService } from '../services/gemini.service';
import { SpeechService } from '../services/speech.service';

interface VocabWord {
  term: string;
  definition: string;
  example: string;
  phonetic?: string;
}

interface StoredVocab {
  topic: string;
  words: VocabWord[];
}

@Component({
  selector: 'app-vocab',
  template: `<!-- Vocabulary View -->
<div class="w-full h-full bg-white flex flex-col">
  <!-- Header -->
  <div class="flex items-center justify-between p-6 border-b border-zinc-200 flex-shrink-0">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
        </svg>
      </div>
      <h1 class="text-xl font-bold text-stone-900">Vocabulary Builder</h1>
    </div>
    <button 
      (click)="fetchNewList()" 
      [disabled]="isLoading()"
      class="flex items-center gap-2 text-sm font-medium text-zinc-800 hover:text-blue-600 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-50 disabled:cursor-not-allowed">
      @if (isLoading()) {
        <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-zinc-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span>Generating...</span>
      } @else {
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.899 2.186l-1.42.355a5.002 5.002 0 00-8.59-1.832V5a1 1 0 01-2 0V3a1 1 0 011-1zm12 15a1 1 0 01-1-1v-2.101a7.002 7.002 0 01-11.899-2.186l1.42-.355a5.002 5.002 0 008.59 1.832V15a1 1 0 012 0v2a1 1 0 01-1-1z" clip-rule="evenodd"></path>
        </svg>
        <span>New List</span>
      }
    </button>
  </div>
  
  <!-- Topic Title -->
  <div class="p-6 pb-4 flex-shrink-0">
    <h2 class="text-sm font-semibold text-zinc-800 uppercase tracking-wider">Current Topic</h2>
    <p class="text-2xl font-bold text-blue-700 mt-1">{{ topic() || '...' }}</p>
  </div>

  <!-- Content Area -->
  <div class="flex-grow bg-white px-6 pb-6 overflow-y-auto">
    @if (isLoading()) {
      <!-- Skeleton Loader -->
      <div class="space-y-5 animate-pulse">
        @for (_ of [1,2,3,4,5]; track $index) {
          <div class="space-y-3">
            <div class="h-5 w-1/4 bg-zinc-200 rounded"></div>
            <div class="h-4 w-3/4 bg-zinc-200 rounded"></div>
            <div class="mt-3 p-3 bg-zinc-100 rounded-lg">
                <div class="h-4 w-full bg-zinc-200 rounded"></div>
            </div>
          </div>
        }
      </div>
    } @else if (error(); as errorMessage) {
      <!-- Error Message -->
      <div class="flex flex-col items-center justify-center h-full text-center text-zinc-800 bg-red-50 p-6 rounded-lg">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-red-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <p class="font-semibold text-red-700">Oops! Something went wrong.</p>
        <p>{{ errorMessage }}</p>
      </div>
    } @else if (words().length > 0) {
      <!-- Vocabulary List -->
      <ul class="space-y-5">
        @for(word of words(); track word.term){
          <li class="border-b border-zinc-100 pb-4">
            <div class="flex items-center gap-3">
              <p class="text-lg font-bold text-stone-800">{{ word.term }}</p>
              @if(word.phonetic) {
                <p class="text-base text-zinc-500 font-mono">{{ word.phonetic }}</p>
              }
              <button 
                (click)="playPronunciation(word)"
                [class.text-blue-600]="currentlySpeaking() === word.term"
                class="text-zinc-400 hover:text-blue-600 p-1 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-400"
                [attr.aria-label]="'Pronounce ' + word.term">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clip-rule="evenodd" />
                </svg>
              </button>
            </div>
            <p class="text-lg text-zinc-800 leading-relaxed mt-1">{{ word.definition }}</p>
            <div class="mt-2 p-3 bg-zinc-50 rounded-lg border border-zinc-200 flex items-center justify-between gap-3">
                <p class="text-lg text-zinc-800 italic flex-grow"><span class="font-semibold not-italic mr-1">e.g.</span>{{ word.example }}</p>
                <button 
                  (click)="playExample(word)"
                  [class.text-blue-600]="currentlySpeaking() === word.example"
                  class="text-zinc-400 hover:text-blue-600 p-1 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-400 flex-shrink-0"
                  [attr.aria-label]="'Pronounce example for ' + word.term">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clip-rule="evenodd" />
                  </svg>
                </button>
            </div>
          </li>
        }
      </ul>
    } @else {
      <!-- Empty State -->
      <div class="flex flex-col items-center justify-center h-full text-center text-zinc-800">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-zinc-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
          </svg>
          <p class="font-semibold text-zinc-800">Your vocabulary list is empty.</p>
          <p>Click the "New List" button to generate your first set of words!</p>
      </div>
    }
  </div>
</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VocabComponent implements OnInit {
  private aiService = inject(AiService);
  private speechService = inject(SpeechService);
  private readonly storageKey = 'toeic-vocab-list';

  topic = signal<string>('');
  words = signal<VocabWord[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  currentlySpeaking = this.speechService.currentlySpeaking;

  ngOnInit(): void {
    if (!this.loadFromLocalStorage()) {
      this.fetchNewList();
    }
  }

  private loadFromLocalStorage(): boolean {
    try {
      const savedData = localStorage.getItem(this.storageKey);
      if (savedData) {
        const parsedData: StoredVocab = JSON.parse(savedData);
        if (parsedData.topic && parsedData.words?.length > 0) {
          this.topic.set(parsedData.topic);
          this.words.set(parsedData.words);
          return true;
        }
      }
    } catch (e) {
      console.error('Failed to parse vocabulary from local storage', e);
      localStorage.removeItem(this.storageKey);
    }
    return false;
  }

  private saveToLocalStorage(): void {
    try {
      const dataToStore: StoredVocab = {
        topic: this.topic(),
        words: this.words(),
      };
      localStorage.setItem(this.storageKey, JSON.stringify(dataToStore));
    } catch (e) {
      console.error('Failed to save vocabulary to local storage', e);
    }
  }

  async fetchNewList(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);
    this.words.set([]); // Clear words to ensure skeleton is shown

    try {
      const response = await this.aiService.generateVocabularyList();
      this.topic.set(response.topicName);
      const enrichedWords = await this.enrichVocabulary(response.vocabulary);
      this.words.set(enrichedWords);
      this.saveToLocalStorage();
    } catch (e) {
      this.error.set('Failed to generate a new vocabulary list. Please try again later.');
      console.error(e);
    } finally {
      this.isLoading.set(false);
    }
  }

  private async getDictionaryData(term: string): Promise<{ phonetic?: string } | null> {
    try {
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`);
      if (!response.ok) {
        console.warn(`Dictionary API request failed for "${term}" with status: ${response.status}`);
        return null;
      }
      
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        console.warn(`No dictionary data found for "${term}"`);
        return null;
      }

      const entry = data[0];
      // The API is inconsistent. Try to find the phonetic text in a few places.
      let phoneticText = entry?.phonetic;
      
      if (!phoneticText && entry?.phonetics && Array.isArray(entry.phonetics)) {
          const phoneticWithText = entry.phonetics.find((p: any) => p.text);
          if (phoneticWithText) {
              phoneticText = phoneticWithText.text;
          }
      }

      return { phonetic: phoneticText };
    } catch (error) {
      console.error(`Failed to fetch dictionary data for ${term}`, error);
      return null;
    }
  }

  private async enrichVocabulary(words: Omit<VocabWord, 'phonetic'>[]): Promise<VocabWord[]> {
    return Promise.all(
      words.map(async (word) => {
        const term = word.term.trim();

        if (term.includes(' ')) {
          // Compound word logic: split, fetch each part, then combine results.
          const subWords = term.split(/\s+/).filter(Boolean);
          const subWordDataPromises = subWords.map(subWord => this.getDictionaryData(subWord));
          const subWordData = await Promise.all(subWordDataPromises);
          
          const validData = subWordData.filter((d): d is { phonetic?: string } => d !== null);
          
          const combinedPhonetic = validData.map(d => d.phonetic).filter(Boolean).join(' ');

          return {
            ...word,
            term,
            phonetic: combinedPhonetic || undefined,
          };
        } else {
          // Single word logic
          const data = await this.getDictionaryData(term);
          return {
            ...word,
            term,
            phonetic: data?.phonetic,
          };
        }
      })
    );
  }

  playPronunciation(word: VocabWord): void {
    const textToSpeak = word.term;

    // If the text we want to speak is currently speaking, stop it.
    if (this.currentlySpeaking() === textToSpeak) {
      this.speechService.stopSpeaking();
    } else {
      // Otherwise, speak the new text. The service handles stopping previous speech.
      this.speechService.speak(textToSpeak);
    }
  }

  playExample(word: VocabWord): void {
    const textToSpeak = word.example;

    // If the text we want to speak is currently speaking, stop it.
    if (this.currentlySpeaking() === textToSpeak) {
      this.speechService.stopSpeaking();
    } else {
      // Otherwise, speak the new text. The service handles stopping previous speech.
      this.speechService.speak(textToSpeak);
    }
  }
}
