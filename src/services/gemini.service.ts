import { Injectable } from '@angular/core';
import { GoogleGenAI, Chat, Type } from '@google/genai';
import { 
    IMAGE_PROMPT_ENGINEER_INSTRUCTION,
    GENERATE_VOCABULARY_INSTRUCTION,
    REPHRASE_INSTRUCTION,
    ANALYZE_FEEDBACK_INSTRUCTION
} from './gemini.prompts';
import { ProgressReport } from '../app.models';

// Centralized model names for easy updates
const MODEL_FLASH = 'gemini-flash-latest';
const MODEL_LITE = 'gemini-flash-lite-latest';
const MODEL_IMAGEN = 'imagen-4.0-generate-001';
const MODEL_TRANSCRIPTION = 'gemini-2.5-flash-lite'; // stable version model for transcription
const MODEL_ANALYSIS = 'gemini-flash-latest';

@Injectable({
  providedIn: 'root',
})
export class AiService {
  private ai!: GoogleGenAI;
  private imagePromptEngineerChat?: Chat;
  private isInitialized = false;

  constructor() {
    try {
      this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      this.isInitialized = true;
    } catch (e) {
      console.error("Failed to initialize GoogleGenAI. API_KEY might be missing.", e);
    }
  }

  getAiInstance(): GoogleGenAI {
    return this.ai;
  }

  async generateImage(): Promise<{ imageBytes: string, prompt: string }> {
    if (!this.isInitialized) {
        throw new Error('AI service is not initialized.');
    }
   // Lazily initialize the prompt engineer chat if it doesn't exist.
    try {
        if (!this.imagePromptEngineerChat) {
            this.imagePromptEngineerChat = this.ai.chats.create({
                model: MODEL_LITE,
                config: {
                    systemInstruction: IMAGE_PROMPT_ENGINEER_INSTRUCTION,
                    temperature: 1.3,
                    thinkingConfig: { thinkingBudget: 10000 },
                },
            });
        }
        
        const promptGenerationResponse = await this.imagePromptEngineerChat.sendMessage({ 
            message: "Next." 
        });
        const dynamicImagePrompt = promptGenerationResponse.text;

        // Fetch placeholder image from picsum.photos to avoid free tier limits
        const response = await fetch('https://picsum.photos/800/600');
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = (reader.result as string).split(',')[1];
                resolve(base64String);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });

        return {
            imageBytes: base64,
            prompt: dynamicImagePrompt
        };
    } catch (error) {
        console.error('Error generating image:', error);
        throw error;
    }
  }

  async rephraseText(text: string): Promise<string> {
    if (!this.isInitialized) {
      throw new Error('AI service is not initialized.');
    }

    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_FLASH, // Use a fast model for this
        contents: text,
        config: {
          systemInstruction: REPHRASE_INSTRUCTION,
          temperature: 0.7,
          thinkingConfig: { thinkingBudget: 4096 } // low budget for low latency
        },
      });
      return response.text;
    } catch (error) {
      console.error('Error rephrasing text with Gemini:', error);
      throw new Error('Failed to get rephrasing suggestions.');
    }
  }

  async transcribeAudio(audioBase64: string, mimeType: string): Promise<string> {
    if (!this.isInitialized) {
      throw new Error('AI service is not initialized.');
    }
    
    try {
      const audioPart = {
        inlineData: {
          mimeType,
          data: audioBase64,
        },
      };
      const textPart = {
        text: 'Transcribe this audio recording and add punctuation. The language is English. **Transcribe exact what you hear without overly correcting**. If the audio recording contains no human speech, your entire output **must unmistakably be the exact phrase "no voice in recording"**.',
      };

      const response = await this.ai.models.generateContent({
        model: MODEL_TRANSCRIPTION,
        contents: { parts: [audioPart, textPart] },
        config: {
          temperature: 0.3, // for more deterministic transcription
        },
      });

      return response.text;
    } catch (error) {
      console.error('Error transcribing audio with Gemini:', error);
      throw new Error('Failed to transcribe audio.');
    }
  }

  async generateVocabularyList(): Promise<{ topicName: string; vocabulary: { term: string; definition: string; example: string }[] }> {
    if (!this.isInitialized) {
      throw new Error('AI service is not initialized.');
    }

    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_FLASH,
        contents: 'Generate a new TOEIC vocabulary list about a common daily life or business topic.',
        config: {
          systemInstruction: GENERATE_VOCABULARY_INSTRUCTION,
          temperature: 0.8,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topicName: { type: Type.STRING },
              vocabulary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    definition: { type: Type.STRING },
                    example: { type: Type.STRING },
                  },
                  required: ['term', 'definition', 'example'],
                },
              },
            },
            required: ['topicName', 'vocabulary'],
          },
        },
      });

      const jsonText = response.text.trim();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Error generating vocabulary list from Gemini:', error);
      throw new Error('Failed to generate vocabulary list.');
    }
  }

  async generateProgressPlan(feedbackItems: string[]): Promise<ProgressReport> {
    if (!this.isInitialized) {
      throw new Error('AI service is not initialized.');
    }

    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_ANALYSIS,
        contents: `Analyze the following feedback items and create a progress plan: ${JSON.stringify(feedbackItems)}`,
        config: {
          systemInstruction: ANALYZE_FEEDBACK_INSTRUCTION,
          temperature: 0.7,
          thinkingConfig: { thinkingBudget: 24576 },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSummary: { type: Type.STRING },
              improvementAreas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    actionPlan: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['title', 'explanation', 'actionPlan'],
                },
              },
            },
            required: ['overallSummary', 'improvementAreas'],
          },
        },
      });

      const jsonText = response.text.trim();
      return JSON.parse(jsonText);
    } catch (error) {
      console.error('Error generating progress plan from Gemini:', error);
      throw new Error('Failed to generate progress plan.');
    }
  }
}
