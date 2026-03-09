import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AudioService {
  private audioContext: AudioContext | null = null;

  constructor() {
    // AudioContext needs to be created after a user interaction on some browsers.
    // In this app, the user will interact (click) before the timer starts,
    // which should be sufficient to unblock the AudioContext.
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error('Web Audio API is not supported in this browser.');
    }
  }

  /**
   * Plays a short beep sound.
   */
  playBeep() {
    if (!this.audioContext) {
      return;
    }
    
    // Resume context if it's suspended (required by some browsers)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    // Configure the beep sound
    oscillator.type = 'sine'; // A simple, clean tone
    oscillator.frequency.setValueAtTime(880, this.audioContext.currentTime); // A5 note, a common beep frequency
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime); // Set volume to not be too loud

    // Start and stop the beep
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.15); // Play for 150ms
  }
}
