import { Injectable, OnDestroy, signal, WritableSignal } from '@angular/core';
import { Subject } from 'rxjs';
import { inject } from '@angular/core';
import { AudioService } from './audio.service';

export type TimerState = 'idle' | 'preparing' | 'responding';

@Injectable()
export class TimerService implements OnDestroy {
  private audioService = inject(AudioService);

  private timerInterval: any | null = null;
  private beepTimeout: any | null = null;
  private _state: WritableSignal<TimerState> = signal('idle');
  private _countdown: WritableSignal<number> = signal(0);

  public readonly state = this._state.asReadonly();
  public readonly countdown = this._countdown.asReadonly();
  
  public preparationFinished$ = new Subject<void>();
  public responseFinished$ = new Subject<void>();

  ngOnDestroy(): void {
    this.stop();
    this.preparationFinished$.complete();
    this.responseFinished$.complete();
  }

  startPreparation(duration: number): void {
    if (this.state() !== 'idle') return;
    this.stop();
    this._state.set('preparing');
    this._countdown.set(duration);
    
    if (duration <= 0) {
      this.audioService.playBeep();
      this.preparationFinished$.next();
      return;
    }

    // Schedule the beep to play 0.3 seconds before the timer finishes.
    if (duration > 0.3) {
      this.beepTimeout = setTimeout(() => {
        this.audioService.playBeep();
      }, (duration - 0.3) * 1000);
    } else {
      // If the duration is very short, play the beep immediately.
      this.audioService.playBeep();
    }

    this.timerInterval = setInterval(() => {
      this._countdown.update(t => t - 1);
      const remaining = this.countdown();
      
      if (remaining <= 0) {
        this.stop();
        this.preparationFinished$.next();
      }
    }, 1000);
  }

  startResponding(duration: number): void {
    if (this.state() !== 'idle') return; // Should be idle after prep
    this.stop();
    this._state.set('responding');
    this._countdown.set(duration);

    this.timerInterval = setInterval(() => {
      this._countdown.update(t => t - 1);
      if (this.countdown() <= 0) {
        this.stop();
        this.responseFinished$.next();
      }
    }, 1000);
  }

  stop(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.beepTimeout) {
      clearTimeout(this.beepTimeout);
      this.beepTimeout = null;
    }
    this._state.set('idle');
  }
}
