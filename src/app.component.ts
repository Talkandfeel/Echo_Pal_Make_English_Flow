import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { ChatComponent } from './chat/chat.component';
import { VocabComponent } from './vocab/vocab.component';
import { StreakPopupComponent } from './streak-popup/streak-popup.component';
import { SavedComponent } from './saved/saved.component';
import { FullTestComponent } from './full-test/full-test.component';
import { ProgressComponent } from './progress/progress.component';
import { PracticeMode } from './app.models';
import { StreakService } from './services/streak.service';

@Component({
  selector: 'app-root',
  template: `<div class="flex flex-col h-screen w-screen bg-[#fff7f9] font-sans text-stone-800 relative">

  @if (streakService.state().showPopup) {
    <app-streak-popup></app-streak-popup>
  }

  <!-- Main content area that switches between views -->
  <div class="flex-grow overflow-hidden">
    @if (currentView() === 'chat') {
      <app-chat 
        [initialMode]="initialChatMode()"
        (chatModeInitialized)="onChatModeInitialized()"
        (practiceModeChange)="onPracticeModeChange($event)"
        (startFullTest)="setView('full-test')"></app-chat>
    } @else if (currentView() === 'vocab') {
      <app-vocab></app-vocab>
    } @else if (currentView() === 'progress') {
      <app-progress (navigateTo)="handleNavigation($event)"></app-progress>
    } @else if (currentView() === 'full-test') {
      <app-full-test 
        (testInProgress)="onPracticeModeChange($event)"
        (exitTest)="setView('chat')"></app-full-test>
    } @else {
      <app-saved></app-saved>
    }
  </div>

  <!-- Bottom Navigation Bar -->
  @if (!isPracticeModeActive()) {
    <nav class="w-full bg-white border-t border-zinc-200 flex-shrink-0">
      <div class="flex">
        <button 
          (click)="setView('chat')" 
          class="flex-1 flex flex-col items-center justify-center py-2 px-4 transition-colors duration-200"
          [class.text-blue-600]="currentView() === 'chat'"
          [class.bg-blue-50]="currentView() === 'chat'"
          [class.text-zinc-500]="currentView() !== 'chat'"
          [class.hover:bg-zinc-100]="currentView() !== 'chat'">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <span class="text-xs font-medium" [class.text-blue-600]="currentView() === 'chat'" [class.text-zinc-800]="currentView() !== 'chat'">Chat</span>
        </button>
        <button 
          (click)="setView('vocab')" 
          class="flex-1 flex flex-col items-center justify-center py-2 px-4 transition-colors duration-200" 
          [class.text-blue-600]="currentView() === 'vocab'"
          [class.bg-blue-50]="currentView() === 'vocab'"
          [class.text-zinc-500]="currentView() !== 'vocab'"
          [class.hover:bg-zinc-100]="currentView() !== 'vocab'">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <span class="text-xs font-medium" [class.text-blue-600]="currentView() === 'vocab'" [class.text-zinc-800]="currentView() !== 'vocab'">Vocabulary</span>
        </button>
        <button 
          (click)="setView('progress')" 
          class="flex-1 flex flex-col items-center justify-center py-2 px-4 transition-colors duration-200" 
          [class.text-blue-600]="currentView() === 'progress'"
          [class.bg-blue-50]="currentView() === 'progress'"
          [class.text-zinc-500]="currentView() !== 'progress'"
          [class.hover:bg-zinc-100]="currentView() !== 'progress'">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
          <span class="text-xs font-medium" [class.text-blue-600]="currentView() === 'progress'" [class.text-zinc-800]="currentView() !== 'progress'">Progress</span>
        </button>
        <button 
          (click)="setView('saved')" 
          class="flex-1 flex flex-col items-center justify-center py-2 px-4 transition-colors duration-200" 
          [class.text-blue-600]="currentView() === 'saved'"
          [class.bg-blue-50]="currentView() === 'saved'"
          [class.text-zinc-500]="currentView() !== 'saved'"
          [class.hover:bg-zinc-100]="currentView() !== 'saved'">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
          <span class="text-xs font-medium" [class.text-blue-600]="currentView() === 'saved'" [class.text-zinc-800]="currentView() !== 'saved'">Saved</span>
        </button>
      </div>
    </nav>
  }
</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChatComponent, VocabComponent, StreakPopupComponent, SavedComponent, FullTestComponent, ProgressComponent],
})
export class AppComponent {
  streakService = inject(StreakService);

  currentView = signal<'chat' | 'vocab' | 'progress' | 'saved' | 'full-test'>('chat');
  isPracticeModeActive = signal(false);
  initialChatMode = signal<PracticeMode | null>(null);
  
  setView(view: 'chat' | 'vocab' | 'progress' | 'saved' | 'full-test') {
    if (view !== 'chat') {
        this.initialChatMode.set(null); // Reset when navigating away from chat
    }
    this.currentView.set(view);
  }

  onPracticeModeChange(isActive: boolean) {
    this.isPracticeModeActive.set(isActive);
  }
  
  handleNavigation(event: { view: 'chat', mode?: PracticeMode }) {
    this.initialChatMode.set(event.mode ?? null);
    this.setView(event.view);
  }
  
  onChatModeInitialized() {
      this.initialChatMode.set(null);
  }
}