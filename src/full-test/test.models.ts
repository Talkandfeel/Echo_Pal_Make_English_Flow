export type TestPart = 'Part 1: Read a text aloud' | 'Part 2: Describe a picture' | 'Part 3: Respond to questions' | 'Part 4: Respond to questions using information provided' | 'Part 5: Express an opinion';

export interface ReadAloudContent {
    part: 'Part 1: Read a text aloud';
    text: string;
}

export interface DescribeImageContent {
    part: 'Part 2: Describe a picture';
    imageUrl: string;
    imagePrompt: string;
}

export interface RespondQuestionContent {
    part: 'Part 3: Respond to questions';
    scenario: string;
    question: string;
}

export interface RespondWithInfoContent {
    part: 'Part 4: Respond to questions using information provided';
    tableTitle: string;
    tableMarkdown: string;
    question: string;
}

export interface ExpressOpinionContent {
    part: 'Part 5: Express an opinion';
    topic: string;
}

export type QuestionContent = ReadAloudContent | DescribeImageContent | RespondQuestionContent | ExpressOpinionContent | RespondWithInfoContent;

export interface TestQuestion {
    questionNumber: number;
    prepTime: number;
    respTime: number;
    content: QuestionContent;
}

export interface FullTest {
    questions: TestQuestion[];
}

export interface UserAnswer {
    question: TestQuestion;
    transcript: string;
}

export interface TestResult {
    score: number;
    feedback: string;
    breakdown: {
        part: TestPart;
        feedback: string;
    }[];
}