import { Injectable, inject } from '@angular/core';
import { GoogleGenAI, Chat, GenerateContentResponse, Type } from '@google/genai';
import { AiService } from './gemini.service';
import { PracticeMode, Message } from '../app.models';
import { 
    RESPOND_QUESTION_INSTRUCTION,
    RESPOND_QUESTION_FEEDBACK_INSTRUCTION,
    RESPOND_WITH_INFO_INSTRUCTION,
    RESPOND_WITH_INFO_FEEDBACK_INSTRUCTION,
    EXPRESS_OPINION_INSTRUCTION,
    EXPRESS_OPINION_FEEDBACK_INSTRUCTION,
    CONVERSATION_INSTRUCTION,
    DESCRIBE_IMAGE_INSTRUCTION,
    GENERATE_MODEL_ANSWER_OPINION_INSTRUCTION,
    GENERATE_MODEL_ANSWER_QUESTIONS_INSTRUCTION,
    GENERATE_MODEL_ANSWER_IMAGE_INSTRUCTION
} from './gemini.prompts';

const MODEL_FLASH = 'gemini-flash-latest';
const MODEL_PRO = 'gemini-2.5-pro';

interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private aiService = inject(AiService);
  private ai!: GoogleGenAI;
  private isInitialized = false;

  private chats = new Map<PracticeMode, Chat>();
  private previousQuestionScenarios: string[] = [];
  private previousOpinionStatements: string[] = [];
  private previousInfoTopics: string[] = [];

  constructor() {
    this.ai = this.aiService.getAiInstance();
    if (this.ai) {
        this.isInitialized = true;
    }
  }

  startChat(mode: PracticeMode = 'conversation') {
    if (!this.isInitialized) return;

    if (mode === 'respond-question') {
      this.previousQuestionScenarios = [];
    }
    if (mode === 'express-opinion') {
      this.previousOpinionStatements = [];
    }
    if (mode === 'respond-with-info') {
        this.previousInfoTopics = [];
    }

    const systemInstruction = this.getSystemInstructionForMode(mode);
    const tools = mode === 'conversation' ? [{ googleSearch: {} }] : [];

    const chat = this.ai.chats.create({
      model: MODEL_FLASH,
      config: {
        systemInstruction,
        tools,
        temperature: 1.2,
      },
    });

    this.chats.set(mode, chat);
  }

  private getSystemInstructionForMode(mode: PracticeMode): string {
    switch (mode) {
      case 'respond-question':
        return RESPOND_QUESTION_INSTRUCTION;
      case 'express-opinion':
        return EXPRESS_OPINION_INSTRUCTION;
       case 'describe-image':
        return DESCRIBE_IMAGE_INSTRUCTION;
      case 'respond-with-info':
        return ''; // This mode is not conversational and has its own content/feedback flow.
      case 'conversation':
      default:
        return CONVERSATION_INSTRUCTION;
    }
  }

  private parseResponse(fullText: string, groundingData?: GroundingChunk[]): Message {
    let conversationalPart = fullText;
    let feedbackPart = '';
    const feedbackMarker = '---FEEDBACK---';

    if (fullText.includes(feedbackMarker)) {
        const parts = fullText.split(feedbackMarker);
        conversationalPart = parts[0].trim();
        feedbackPart = parts[1].trim();
    }

    const groundingLinks = groundingData
        ?.map((chunk: GroundingChunk) => ({
            uri: chunk.web?.uri,
            title: chunk.web?.title,
        }))
        .filter(
            (link): link is { uri: string; title: string } =>
                !!link.uri && !!link.title
        );

    return {
        role: 'model' as const,
        text: conversationalPart,
        feedback: feedbackPart || undefined,
        grounding: groundingLinks,
    };
  }

  async getFeedbackForQuestionResponses(scenario: string, questions: string[], answers: string[]): Promise<Message> {
    if (!this.isInitialized) {
        return {
            role: 'model',
            text: 'The AI service is not configured. Please check the API key setup.',
        };
    }

    const prompt = `
        Here is the session context:
        Scenario: ${scenario}
        ---
        Question 1 (Q5): ${questions[0]}
        User's Answer 1: "${answers[0]}"
        ---
        Question 2 (Q6): ${questions[1]}
        User's Answer 2: "${answers[1]}"
        ---
        Question 3 (Q7): ${questions[2]}
        User's Answer 3: "${answers[2]}"
    `;

    try {
        const response = await this.ai.models.generateContent({
            model: MODEL_PRO,
            contents: prompt,
            config: {
                systemInstruction: RESPOND_QUESTION_FEEDBACK_INSTRUCTION,
                temperature: 0.7,
                thinkingConfig : { thinkingBudget: 10000 },
            },
        });
        return this.parseResponse(response.text);
    } catch (error) {
        console.error('Error getting feedback from Gemini:', error);
        return {
            role: 'model',
            text: 'Sorry, I encountered an error while generating feedback. Please try again.',
        };
    }
  }

  async getFeedbackForInfoResponses(tableMarkdown: string, questions: string[], answers: string[]): Promise<Message> {
    if (!this.isInitialized) {
        return {
            role: 'model',
            text: 'The AI service is not configured. Please check the API key setup.',
        };
    }

    const prompt = `
        Here is the session context:
        Table: 
        ${tableMarkdown}
        ---
        Question 1 (Q8): ${questions[0]}
        User's Answer 1: "${answers[0]}"
        ---
        Question 2 (Q9): ${questions[1]}
        User's Answer 2: "${answers[1]}"
        ---
        Question 3 (Q10): ${questions[2]}
        User's Answer 3: "${answers[2]}"
    `;

    try {
        const response = await this.ai.models.generateContent({
            model: MODEL_PRO,
            contents: prompt,
            config: {
                systemInstruction: RESPOND_WITH_INFO_FEEDBACK_INSTRUCTION,
                temperature: 0.7,
                thinkingConfig : { thinkingBudget: 10000 },
            },
        });
        return this.parseResponse(response.text);
    } catch (error) {
        console.error('Error getting feedback from Gemini:', error);
        return {
            role: 'model',
            text: 'Sorry, I encountered an error while generating feedback. Please try again.',
        };
    }
  }
  
  async getFeedbackForOpinion(topic: string, answer: string): Promise<Message> {
    if (!this.isInitialized) {
        return {
            role: 'model',
            text: 'The AI service is not configured. Please check the API key setup.',
        };
    }

    const prompt = `
        Here is the session context:
        Topic: ${topic}
        ---
        User's Answer: "${answer}"
    `;

    try {
        const response = await this.ai.models.generateContent({
            model: MODEL_PRO,
            contents: prompt,
            config: {
                systemInstruction: EXPRESS_OPINION_FEEDBACK_INSTRUCTION,
                temperature: 0.7,
                thinkingConfig : { thinkingBudget: 10000 },
            },
        });
        return this.parseResponse(response.text);
    } catch (error) {
        console.error('Error getting feedback from Gemini:', error);
        return {
            role: 'model',
            text: 'Sorry, I encountered an error while generating feedback. Please try again.',
        };
    }
  }

  public async getNewTopic(mode: 'respond-question' | 'express-opinion'): Promise<Message> {
    let prompt = '';
    let previousItems: string[] = [];

    switch (mode) {
      case 'respond-question':
        prompt = 'Please generate a scenario and three questions for Part 3 of the TOEIC speaking test.';
        previousItems = this.previousQuestionScenarios;
        if (previousItems.length > 0) {
          prompt += `\n\n**Important**: Avoid generating scenarios similar to these previous ones: "${previousItems.join('", "')}".`;
        }
        break;
      case 'express-opinion':
        prompt = 'Please present a new topic for my opinion.';
        previousItems = this.previousOpinionStatements;
        if (previousItems.length > 0) {
          prompt += `\n\n**Important**: Avoid generating topics similar to these previous ones: "${previousItems.join('", "')}".`;
        }
        break;
    }
    
    const modelResponse = await this.sendMessage(prompt, mode);

    if (mode === 'respond-question' && modelResponse.scenario) {
      this.previousQuestionScenarios.push(modelResponse.scenario);
    } else if (mode === 'express-opinion') {
      this.previousOpinionStatements.push(modelResponse.text);
    }

    return modelResponse;
  }

  async generateInfoPractice(): Promise<{ tableTitle: string; tableMarkdown: string; questions: string[]; }> {
    if (!this.isInitialized) {
      throw new Error('AI service is not initialized.');
    }

    let prompt = 'Generate a new TOEIC Part 4 practice scenario.';
    if (this.previousInfoTopics.length > 0) {
        prompt += `\n\n**Important**: Avoid generating scenarios with topics similar to these previous ones: "${this.previousInfoTopics.join('", "')}".`;
    }

    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_FLASH, // Fast model for content gen
        contents: prompt,
        config: {
          systemInstruction: RESPOND_WITH_INFO_INSTRUCTION,
          temperature: 1.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tableTitle: { type: Type.STRING },
              tableMarkdown: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['tableTitle', 'tableMarkdown', 'questions'],
          },
        },
      });

      const jsonText = response.text.trim();
      const parsed = JSON.parse(jsonText);
      if (parsed.questions.length !== 3) {
          throw new Error("Generated content does not have exactly 3 questions.");
      }
      
      if (parsed.tableTitle) {
          this.previousInfoTopics.push(parsed.tableTitle);
      }
      
      return parsed;

    } catch (error) {
      console.error('Error generating info practice from Gemini:', error);
      throw new Error('Failed to generate "Respond with Info" practice session.');
    }
  }

  async sendMessage(message: string, mode: PracticeMode): Promise<Message> {
    if (!this.isInitialized) {
       return {
        role: 'model',
        text: 'The AI service is not configured. Please check the API key setup.',
      };
    }
    
    let activeChat = this.chats.get(mode);

    if (!activeChat) {
      this.startChat(mode);
      activeChat = this.chats.get(mode);
      if (!activeChat) {
        // This should not happen, but it's a safe fallback.
        throw new Error(`Chat for mode "${mode}" could not be initialized.`);
      }
    }

    try {
      const response: GenerateContentResponse = await activeChat.sendMessage({ message });
      const fullText = response.text;
      const groundingData: GroundingChunk[] | undefined = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const baseMessage = this.parseResponse(fullText, groundingData);


      if (mode === 'respond-question' && baseMessage.text.includes('Scenario:')) {
          const parts = baseMessage.text.split('*').map(p => p.trim()).filter(Boolean);
          const scenarioPartIndex = parts.findIndex(p => p.includes('Scenario:'));

          if (scenarioPartIndex > -1) {
              const scenario = parts[scenarioPartIndex].replace('Scenario:', '').trim();
              const questions = parts.filter((_, index) => index !== scenarioPartIndex).map(q => q.replace(/Q[5-7]:\s*/, '').trim());
              
              if (questions.length > 0) {
                  return {
                      ...baseMessage,
                      text: `Here is your scenario for today's practice.`,
                      scenario: scenario,
                      questions: questions,
                  };
              }
          }
      }

      return baseMessage;
    } catch (error) {
      console.error('Error sending message to Gemini:', error);
      return {
        role: 'model',
        text: 'Sorry, I encountered an error. Please try again.',
      };
    }
  }

  async getModelAnswer(
    mode: PracticeMode,
    context: { topic?: string; scenario?: string; questions?: string[]; imagePrompt?: string }
  ): Promise<string> {
    if (!this.isInitialized) {
      throw new Error('AI service is not initialized.');
    }

    let systemInstruction = '';
    let prompt = '';

    switch (mode) {
      case 'express-opinion':
        systemInstruction = GENERATE_MODEL_ANSWER_OPINION_INSTRUCTION;
        prompt = `Generate a model answer for the topic: "${context.topic}"`;
        break;
      case 'describe-image':
        systemInstruction = GENERATE_MODEL_ANSWER_IMAGE_INSTRUCTION;
        prompt = `Generate a model description based on the following image prompt: "${context.imagePrompt}"`;
        break;
      case 'respond-question':
        systemInstruction = GENERATE_MODEL_ANSWER_QUESTIONS_INSTRUCTION;
        prompt = `Generate a set of model answers for the following scenario and questions:
        Scenario: ${context.scenario}
        Q5: ${context.questions?.[0]}
        Q6: ${context.questions?.[1]}
        Q7: ${context.questions?.[2]}
        `;
        break;
      default:
        throw new Error(`Model answers are not supported for mode: ${mode}`);
    }
    
    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_PRO, 
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.7,
          thinkingConfig : { thinkingBudget: 10000 },
        },
      });
      return response.text;
    } catch (error) {
      console.error('Error generating model answer from Gemini:', error);
      throw new Error('Failed to generate model answer.');
    }
  }
}
