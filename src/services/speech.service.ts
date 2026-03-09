import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SpeechService {
  isSupported = signal(true);
  isRecording = signal(false);
  isSpeaking = signal(false);
  currentlySpeaking = signal<string | null>(null);
  
  audioRecorded$ = new Subject<{ audioBase64: string; mimeType: string; audioUrl: string }>();
  error$ = new Subject<string>();
  speechEnd$ = new Subject<void>();

  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private mediaStream: MediaStream | null = null;
  private wasCancelled = false;

  // Web Audio API nodes for processing
  private audioContext: AudioContext | null = null;
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null;

  // For silence detection
  private analyser: AnalyserNode | null = null;
  private silenceDetectionFrame: number | null = null;
  private silenceStart: number = 0;
  
  constructor() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.isSupported.set(false);
      console.error('MediaDevices API not supported in this browser.');
      return;
    }
    try {
      // Initialize AudioContext on creation for immediate use.
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error('Web Audio API is not supported in this browser.');
      this.isSupported.set(false);
    }
  }

  async startRecording(autoStopOnSilence: boolean = false) {
    if (!this.isSupported() || this.isRecording() || !this.audioContext) return;
    this.stopSpeaking();
    this.audioChunks = [];

    try {
      // Resume AudioContext if it was suspended by the browser.
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Create the source node from the raw media stream for silence detection.
      this.mediaStreamSource = this.audioContext.createMediaStreamSource(this.mediaStream);
      
      // Use the raw media stream directly for recording.
      this.mediaRecorder = new MediaRecorder(this.mediaStream);

      this.mediaRecorder.ondataavailable = (event) => {
        this.audioChunks.push(event.data);
      };

      this.mediaRecorder.onstop = () => {
        const mimeType = this.mediaRecorder?.mimeType || 'audio/webm';
        const audioBlob = new Blob(this.audioChunks, { type: mimeType });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Data = reader.result as string;
          const base64String = base64Data.split(',')[1];
          this.audioRecorded$.next({ audioBase64: base64String, mimeType: audioBlob.type, audioUrl: base64Data });
          
          this.mediaStream?.getTracks().forEach(track => track.stop());
          this.mediaStream = null;
          this.isRecording.set(false);
          this.cleanupAudioNodes(); // Clean up Web Audio nodes.
        };
        reader.onerror = (error) => {
            console.error('FileReader error:', error);
            this.error$.next('Failed to process recorded audio.');
            this.isRecording.set(false);
            this.cleanupAudioNodes();
        }
      };
      
      this.mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        this.error$.next('An error occurred during recording.');
        this.isRecording.set(false);
        this.cleanupAudioNodes();
      };

      this.mediaRecorder.start();
      this.isRecording.set(true);

      if (autoStopOnSilence) {
        // Silence detection should listen to the raw mic input.
        this.startSilenceDetection();
      }
    } catch (err) {
      console.error('Error accessing microphone:', err);
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        this.error$.next('Microphone permission denied.');
      } else {
        this.error$.next('Could not access microphone.');
      }
      this.isRecording.set(false);
      this.cleanupAudioNodes();
    }
  }

  stopRecording() {
    if (this.mediaRecorder && this.isRecording()) {
      // stop() is async and will trigger the 'onstop' event where cleanup happens.
      this.mediaRecorder.stop();
    }
    this.stopSilenceDetection();
  }
  
  /**
   * Disconnects all Web Audio API nodes to free up resources.
   */
  private cleanupAudioNodes() {
    this.mediaStreamSource?.disconnect();
    this.analyser = null;
    this.mediaStreamSource = null;
  }

  /**
   * Connects an analyser to the raw audio source for silence detection.
   */
  private startSilenceDetection() {
    if (!this.audioContext || !this.mediaStreamSource) return;

    try {
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.minDecibels = -60;
      this.analyser.maxDecibels = -10;
      this.analyser.smoothingTimeConstant = 0.25;

      // Connect the shared source to the analyser.
      this.mediaStreamSource.connect(this.analyser);
      
      this.silenceStart = Date.now();
      this.detectSilence();
    } catch (e) {
      console.error("Failed to start silence detection:", e);
    }
  }
  
  private stopSilenceDetection() {
    if (this.silenceDetectionFrame) {
      cancelAnimationFrame(this.silenceDetectionFrame);
      this.silenceDetectionFrame = null;
    }
    // Node disconnection is now handled centrally in cleanupAudioNodes.
    this.silenceStart = 0;
  }
  
  private detectSilence = () => {
    if (!this.analyser || !this.isRecording()) {
      this.stopSilenceDetection();
      return;
    }

    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(dataArray);
    
    let sum = 0;
    for(const amplitude of dataArray) {
      sum += amplitude;
    }
    const average = sum / dataArray.length;

    const SILENCE_THRESHOLD = 3; //It's an empirical value
    const SILENCE_DURATION_MS = 2000;

    if (average < SILENCE_THRESHOLD) {
      if (Date.now() - this.silenceStart > SILENCE_DURATION_MS) {
        this.stopRecording();
      }
    } else {
      this.silenceStart = Date.now();
    }

    this.silenceDetectionFrame = requestAnimationFrame(this.detectSilence);
  }

  private sanitizeTextForSpeech(text: string): string {
    // Removes markdown for bold (**) and list items (* ) for clearer speech synthesis.
    return text
      .replace(/\*\*/g, '') // Remove bold markers
      .replace(/^\* /gm, ''); // Remove list item markers at the start of a line
  }

  speak(text: string) {
    if ('speechSynthesis' in window) {
      this.stopSpeaking();
      this.wasCancelled = false;
      
      const sanitizedText = this.sanitizeTextForSpeech(text);
      const utterance = new SpeechSynthesisUtterance(sanitizedText);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      utterance.onstart = () => {
        this.isSpeaking.set(true);
        this.currentlySpeaking.set(text); // Store original text for UI binding
      };
      utterance.onend = () => {
        this.isSpeaking.set(false);
        this.currentlySpeaking.set(null);
        if (!this.wasCancelled) {
          this.speechEnd$.next();
        }
      };
      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event.error);
        this.isSpeaking.set(false);
        this.currentlySpeaking.set(null);
        if (!this.wasCancelled) {
          this.speechEnd$.next();
        }
      };
      window.speechSynthesis.speak(utterance);
    } else {
      console.warn('Speech synthesis not supported in this browser.');
    }
  }

  stopSpeaking() {
    this.wasCancelled = true;
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking.set(false);
    this.currentlySpeaking.set(null);
  }
}