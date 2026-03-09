import { Injectable, inject } from '@angular/core';
import { GoogleGenAI, Type } from '@google/genai';
import { AiService } from './gemini.service';
import { ChatService } from './chat.service';
import { 
  FullTest, 
  TestQuestion, 
  UserAnswer,
  TestResult
} from '../full-test/test.models';
import { 
  GENERATE_READ_ALOUD_INSTRUCTION, 
  SCORE_FULL_TEST_INSTRUCTION 
} from './gemini.prompts';

const MODEL_FLASH = 'gemini-flash-latest';
const MODEL_PRO = 'gemini-2.5-pro';

@Injectable({
  providedIn: 'root'
})
export class TestGeneratorService {
  private aiService = inject(AiService);
  private chatService = inject(ChatService);
  private ai!: GoogleGenAI;

  constructor() {
    this.ai = this.aiService.getAiInstance();
  }

  async generateFullTest(): Promise<FullTest> {
    const [readAloudTexts, image1, image2, respondQuestionData, respondWithInfoData, expressOpinionData] = await Promise.all([
      this.generateReadAloudTexts(),
      this.aiService.generateImage(),
      this.aiService.generateImage(),
      this.chatService.getNewTopic('respond-question'),
      this.chatService.generateInfoPractice(),
      this.chatService.getNewTopic('express-opinion')
    ]);

    const questions: TestQuestion[] = [
      // Part 1: Read a text aloud
      { questionNumber: 1, prepTime: 45, respTime: 45, content: { part: 'Part 1: Read a text aloud', text: readAloudTexts[0] } },
      { questionNumber: 2, prepTime: 45, respTime: 45, content: { part: 'Part 1: Read a text aloud', text: readAloudTexts[1] } },
      // Part 2: Describe a picture
      { questionNumber: 3, prepTime: 45, respTime: 30, content: { part: 'Part 2: Describe a picture', imageUrl: `data:image/jpeg;base64,${image1.imageBytes}`, imagePrompt: image1.prompt } },
      { questionNumber: 4, prepTime: 45, respTime: 30, content: { part: 'Part 2: Describe a picture', imageUrl: `data:image/jpeg;base64,${image2.imageBytes}`, imagePrompt: image2.prompt } },
      // Part 3: Respond to questions
      { questionNumber: 5, prepTime: 3, respTime: 15, content: { part: 'Part 3: Respond to questions', scenario: respondQuestionData.scenario!, question: respondQuestionData.questions![0] } },
      { questionNumber: 6, prepTime: 3, respTime: 15, content: { part: 'Part 3: Respond to questions', scenario: respondQuestionData.scenario!, question: respondQuestionData.questions![1] } },
      { questionNumber: 7, prepTime: 3, respTime: 30, content: { part: 'Part 3: Respond to questions', scenario: respondQuestionData.scenario!, question: respondQuestionData.questions![2] } },
      // Part 4: Respond to questions using information provided
      { questionNumber: 8, prepTime: 3, respTime: 15, content: { part: 'Part 4: Respond to questions using information provided', tableTitle: respondWithInfoData.tableTitle, tableMarkdown: respondWithInfoData.tableMarkdown, question: respondWithInfoData.questions[0] } },
      { questionNumber: 9, prepTime: 3, respTime: 15, content: { part: 'Part 4: Respond to questions using information provided', tableTitle: respondWithInfoData.tableTitle, tableMarkdown: respondWithInfoData.tableMarkdown, question: respondWithInfoData.questions[1] } },
      { questionNumber: 10, prepTime: 3, respTime: 30, content: { part: 'Part 4: Respond to questions using information provided', tableTitle: respondWithInfoData.tableTitle, tableMarkdown: respondWithInfoData.tableMarkdown, question: respondWithInfoData.questions[2] } },
      // Part 5: Express an opinion
      { questionNumber: 11, prepTime: 45, respTime: 60, content: { part: 'Part 5: Express an opinion', topic: expressOpinionData.text } },
    ];

    return { questions };
  }

  private async generateReadAloudTexts(): Promise<string[]> {
    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_FLASH,
        contents: 'Generate two texts for a TOEIC read-aloud section.',
        config: {
          systemInstruction: GENERATE_READ_ALOUD_INSTRUCTION,
          temperature: 1.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              texts: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ['texts']
          }
        }
      });
      const json = JSON.parse(response.text);
      if (json.texts && json.texts.length === 2) {
        return json.texts;
      }
      throw new Error('Invalid format for read-aloud texts');
    } catch (error) {
      console.error('Error generating read-aloud texts:', error);
      // Fallback texts
      return [
        "Good afternoon, passengers. This is a pre-boarding announcement for flight 4B to London. We are now inviting those passengers with small children, and any passengers requiring special assistance, to begin boarding at this time. Please have your boarding pass and identification ready. Regular boarding will begin in approximately ten minutes time. Thank you.",
        "Welcome to the City Museum. Before you begin your tour, I'd like to mention a few things. First, photography is not permitted in any of the special exhibition halls. Also, all backpacks and large bags must be checked at the coat check near the entrance. The museum will close at 6 PM today. Enjoy your visit and the wonderful collections we have on display for you."
      ];
    }
  }

  async scoreTest(answers: UserAnswer[]): Promise<TestResult> {
    const simplifiedAnswers = answers.map(a => ({
      part: a.question.content.part,
      questionNumber: a.question.questionNumber,
      transcript: a.transcript
    }));

    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_PRO, // Using the more powerful model for holistic scoring
        contents: `Please evaluate the following TOEIC speaking test answers: ${JSON.stringify(simplifiedAnswers)}`,
        config: {
          systemInstruction: SCORE_FULL_TEST_INSTRUCTION,
          temperature: 0.7,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              breakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    part: { type: Type.STRING },
                    feedback: { type: Type.STRING }
                  },
                  required: ['part', 'feedback']
                }
              }
            },
            required: ['score', 'feedback', 'breakdown']
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      console.error('Error scoring test:', error);
      throw new Error('Failed to score the test.');
    }
  }
}