import { Injectable, inject } from '@angular/core';
import { AiService } from '../../services/gemini.service';
import { ChatService } from '../../services/chat.service';
import { ChatStateService } from './chat-state.service';
import { PracticeMode, Message } from '../../app.models';
import { RespondQuestionState } from '../chat.component';
import { RespondWithInfoService } from './respond-with-info.service';

@Injectable()
export class ChatOrchestratorService {
  private aiService = inject(AiService);
  private chatService = inject(ChatService);
  private state = inject(ChatStateService);
  private rwiService = inject(RespondWithInfoService);

  async selectMode(mode: PracticeMode) {
    this.state.practiceMode.set(mode);
    this.state.resetSessionState();
    
    this.chatService.startChat(mode);
    
    if (mode === 'conversation') {
      return;
    }

    if (mode === 'describe-image') {
        await this.generateNewImage("Please describe what you see in this picture.");
        return;
    } 

    if (mode === 'respond-with-info') {
      await this.rwiService.startSession();
      return;
    }

    this.state.isLoading.set(true);
    try {
      const modelResponse = await this.chatService.getNewTopic(mode as 'respond-question' | 'express-opinion');
      
      if (this.state.practiceMode() === null) return;

      if(mode === 'respond-question') {
        if (modelResponse.scenario && modelResponse.questions?.length === 3) {
            const newState: RespondQuestionState = {
                scenario: modelResponse.scenario,
                questions: modelResponse.questions,
                userAnswers: [],
                currentQuestionIndex: 0
            };
            this.state.respondQuestionState.set(newState);
            this.state.lastRespondQuestionState.set(newState);
        } else {
            throw new Error("AI did not return the expected scenario and questions.");
        }
      } else { // 'express-opinion'
        this.state.lastTopic.set(modelResponse.text);
        this.state.addMessage({ ...modelResponse, feedback: undefined });
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      const errorMessage: Message = { role: 'model', text: 'Sorry, I had trouble starting the session. Please try again.' };
      this.state.setConversation([errorMessage]);
    } finally {
      this.state.isLoading.set(false);
    }
  }

  async generateNewImage(initialText: string) {
    if (this.state.practiceMode() !== 'describe-image') return;
    this.state.isGeneratingImage.set(true);
    this.state.generatedImage.set(null);
    this.state.modelAnswer.set(null);

    try {
        const { imageBytes, prompt } = await this.aiService.generateImage();
        if (this.state.practiceMode() === null) return;

        this.state.lastImagePrompt.set(prompt);
        const imageUrl = `data:image/jpeg;base64,${imageBytes}`;
        this.state.generatedImage.set(imageUrl);
        const initialMessage: Message = { role: 'model', text: initialText };
        this.state.setConversation([initialMessage]);
    } catch (error) {
        console.error('Error generating image:', error);
        const errorMessage: Message = { role: 'model', text: 'Sorry, I couldn\'t generate an image. Please try again.' };
        this.state.setConversation([errorMessage]);
    } finally {
        this.state.isGeneratingImage.set(false);
    }
  }

  async changeTopic() {
    const mode = this.state.practiceMode();
    if (mode !== 'respond-question' && mode !== 'express-opinion' && mode !== 'respond-with-info') return;

    this.state.isLoading.set(true);
    this.state.resetSessionState();

    try {
      if (mode === 'respond-with-info') {
        await this.rwiService.startSession();
      } else { // 'respond-question' or 'express-opinion'
        const modelResponse = await this.chatService.getNewTopic(mode);
        if (this.state.practiceMode() === null) return; // Guard against user navigating away

        if (mode === 'respond-question') {
          if (modelResponse.scenario && modelResponse.questions?.length === 3) {
            const newState: RespondQuestionState = {
              scenario: modelResponse.scenario,
              questions: modelResponse.questions,
              userAnswers: [],
              currentQuestionIndex: 0
            };
            this.state.respondQuestionState.set(newState);
            this.state.lastRespondQuestionState.set(newState);
          } else {
            throw new Error("AI did not return the expected scenario and questions for the new topic.");
          }
        } else { // 'express-opinion'
          this.state.lastTopic.set(modelResponse.text);
          this.state.addMessage({ ...modelResponse, feedback: undefined });
        }
      }
    } catch (error) {
      console.error(`Error changing topic for mode ${mode}:`, error);
      const errorMessage: Message = { role: 'model', text: 'Sorry, I had trouble starting a new topic. Please try again.' };
      this.state.setConversation([errorMessage]);
    } finally {
      this.state.isLoading.set(false);
    }
  }

  async handleTranscript(transcript: string, audioUrl?: string) {
    const practiceMode = this.state.practiceMode();
    if (!transcript || practiceMode === null) return;
    
    const userMessage: Message = { role: 'user', text: transcript, audioUrl };
    this.state.addMessage(userMessage);
    this.state.isLoading.set(true);
      
    try {
      if (practiceMode === 'respond-with-info') {
        await this.rwiService.processAnswer(transcript);
      } else if (practiceMode === 'respond-question') {
        await this.handleRespondQuestionTranscript(transcript);
      } else if (practiceMode === 'express-opinion') {
        const topic = this.state.lastTopic() || "the user's opinion";
        const feedbackMessage = await this.chatService.getFeedbackForOpinion(topic, transcript);
        if (this.state.practiceMode() === null) return;
        this.state.addMessage(feedbackMessage);
      } else {
        const modelResponse = await this.chatService.sendMessage(transcript, practiceMode);
        if (this.state.practiceMode() === null) return;
        this.state.addMessage(modelResponse);
      }
    } catch (error) {
        console.error('Error getting response from Gemini:', error);
        const errorMessage: Message = { role: 'model', text: 'Sorry, I had trouble responding. Please try again.' };
        if (this.state.practiceMode() === null) return;
        this.state.addMessage(errorMessage);
    } finally {
        this.state.isLoading.set(false);
    }
  }

  private async handleRespondQuestionTranscript(transcript: string) {
    const state = this.state.respondQuestionState();
    if (!state) {
        this.state.isLoading.set(false);
        return;
    }

    const updatedAnswers = [...state.userAnswers, transcript];
    const nextIndex = state.currentQuestionIndex + 1;
    
    this.state.respondQuestionState.update(s => s ? ({ ...s, userAnswers: updatedAnswers, currentQuestionIndex: nextIndex }) : null);

    if (nextIndex >= state.questions.length) {
        const feedbackMessage = await this.chatService.getFeedbackForQuestionResponses(state.scenario, state.questions, updatedAnswers);
        if (this.state.practiceMode() === null) return;
        this.state.addMessage(feedbackMessage);
        this.state.respondQuestionState.set(null); // Session ends
    } else {
        this.state.isLoading.set(false);
    }
  }

  async requestModelAnswer() {
    const mode = this.state.practiceMode();
    if (!mode || !this.state.canShowModelAnswer()) return;

    this.state.isLoading.set(true);
    this.state.modelAnswer.set(null);

    try {
        const context: any = {};
        if (mode === 'express-opinion') {
            context.topic = this.state.lastTopic();
            if (!context.topic) throw new Error('Topic not available for model answer.');
        } else if (mode === 'describe-image') {
            context.imagePrompt = this.state.lastImagePrompt();
            if (!context.imagePrompt) throw new Error('Image prompt not available for model answer.');
        } else if (mode === 'respond-question') {
            const lastState = this.state.lastRespondQuestionState();
            if (!lastState) throw new Error('Question context not available for model answer.');
            context.scenario = lastState.scenario;
            context.questions = lastState.questions;
        }

        const answer = await this.chatService.getModelAnswer(mode, context);
        if (this.state.practiceMode() === null) return;
        this.state.modelAnswer.set(answer);
    } catch (e) {
        console.error("Failed to get model answer", e);
    } finally {
        this.state.isLoading.set(false);
    }
  }
}
