import { Component, ChangeDetectionStrategy, output } from '@angular/core';
import { PracticeMode } from '../app.models';
import { StreakCounterComponent } from './streak-counter.component';

@Component({
  selector: 'app-mode-selection',
  standalone: true,
  imports: [StreakCounterComponent],
  template: `<!-- Mode Selection View -->
<div class="flex flex-col h-full bg-[#fff7f9] relative">
  <div class="absolute top-6 right-6 z-10 bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-full px-3 py-1.5 shadow-sm animate-fade-in-down">
    <app-streak-counter></app-streak-counter>
  </div>
  <div class="flex-grow p-6 overflow-y-auto flex flex-col items-center text-center">
    <h1 class="text-3xl font-bold text-stone-800 mb-2">Hi there! How would you like to practice?</h1>
    <p class="text-zinc-800 mb-8 text-lg max-w-md">Pick a specific skill to work on, or try a full test simulation.</p>
    <div class="max-w-sm w-full space-y-4">
      
      <!-- Mode 5: Full Mock Test -->
      <button (click)="startFullTest.emit()" class="w-full text-left p-5 rounded-xl bg-white border-2 border-indigo-500 hover:bg-indigo-50 focus:ring-4 focus:ring-indigo-200 transition-all duration-200 shadow-md hover:shadow-lg flex items-center gap-5">
        <div class="w-12 h-12 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
        </div>
        <div>
          <h3 class="font-bold text-stone-800 text-2xl">Full Mock Test</h3>
          <p class="text-sm text-zinc-800">Ready for a challenge? Simulate the full speaking exam.</p>
        </div>
      </button>

      <div class="relative py-2">
        <div class="absolute inset-0 flex items-center" aria-hidden="true">
          <div class="w-full border-t border-zinc-300"></div>
        </div>
        <div class="relative flex justify-center">
          <span class="bg-[#fff7f9] px-2 text-sm text-zinc-500">Or choose a specific part</span>
        </div>
      </div>

      <!-- Mode 1: Conversation Practice -->
      <button (click)="modeSelected.emit('conversation')" class="w-full text-left p-5 rounded-xl bg-white border border-zinc-200 hover:border-blue-500 hover:bg-blue-50 focus:ring-4 focus:ring-blue-200 transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-5">
        <div class="w-12 h-12 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
        </div>
        <div>
          <h3 class="font-bold text-stone-800 text-2xl">Freestyle Conversation</h3>
          <p class="text-sm text-zinc-800">Let's chat about anything! I can search the web for the latest info.</p>
        </div>
      </button>

      <!-- Mode 4: Describe a Picture -->
      <button (click)="modeSelected.emit('describe-image')" class="w-full text-left p-5 rounded-xl bg-white border border-zinc-200 hover:border-amber-500 hover:bg-amber-50 focus:ring-4 focus:ring-amber-200 transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-5">
        <div class="w-12 h-12 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
        </div>
        <div>
          <h3 class="font-bold text-stone-800 text-2xl">Describe an Image</h3>
          <p class="text-sm text-zinc-800">I'll create an image for you to describe in detail.</p>
        </div>
      </button>

      <!-- Mode 2: Respond to a Question -->
      <button (click)="modeSelected.emit('respond-question')" class="w-full text-left p-5 rounded-xl bg-white border border-zinc-200 hover:border-green-500 hover:bg-green-50 focus:ring-4 focus:ring-green-200 transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-5">
        <div class="w-12 h-12 rounded-lg bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.546-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <div>
          <h3 class="font-bold text-stone-800 text-2xl">Answer Questions</h3>
          <p class="text-sm text-zinc-800">I'll ask you some questions, just like in the real test.</p>
        </div>
      </button>

      <!-- Mode: Respond with Info -->
      <button (click)="modeSelected.emit('respond-with-info')" class="w-full text-left p-5 rounded-xl bg-white border border-zinc-200 hover:border-cyan-500 hover:bg-cyan-50 focus:ring-4 focus:ring-cyan-200 transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-5">
        <div class="w-12 h-12 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clip-rule="evenodd" />
            </svg>
        </div>
        <div>
          <h3 class="font-bold text-stone-800 text-2xl">Respond with Info</h3>
          <p class="text-sm text-zinc-800">I'll provide a schedule, and you can be my guide!</p>
        </div>
      </button>

      <!-- Mode 3: Express an Opinion -->
      <button (click)="modeSelected.emit('express-opinion')" class="w-full text-left p-5 rounded-xl bg-white border border-zinc-200 hover:border-purple-500 hover:bg-purple-50 focus:ring-4 focus:ring-purple-200 transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-5">
        <div class="w-12 h-12 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center flex-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        </div>
        <div>
          <h3 class="font-bold text-stone-800 text-2xl">Share Your Opinion</h3>
          <p class="text-sm text-zinc-800">Tell me what you think about a topic. I'm all ears.</p>
        </div>
      </button>
      
    </div>
  </div>
</div>
`,
  styles: [`
    @keyframes fade-in-down {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-fade-in-down {
      animation: fade-in-down 0.3s ease-out forwards;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full'
  }
})
export class ModeSelectionComponent {
  modeSelected = output<PracticeMode>();
  startFullTest = output<void>();
}
