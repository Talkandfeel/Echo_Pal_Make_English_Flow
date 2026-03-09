# Echo Pal: AI Developer Onboarding

This document provides a technical deep-dive into the "Echo Pal" application, designed to help an AI developer quickly understand the architecture, state management, and core logic.

## 1. Core Features

- **Freestyle Conversation:** Open-ended chat with real-time feedback and web search capabilities.
- **Targeted Practice Modes:**
    - **Describe a Picture:** AI-generated images for timed description practice.
    - **Answer Questions:** Simulates Part 3 of the TOEIC test with scenarios and questions.
    - **Share Your Opinion:** Timed preparation and response for opinion-based topics.
    - **Respond with Info:** Simulates Part 4 of the TOEIC test, where users answer questions based on a provided schedule or document.
- **Full Mock Test:** A complete 11-question TOEIC speaking test simulation with official timings and AI-powered scoring.
- **AI-Powered Learning Tools:**
    - **Instant Feedback:** Analysis of grammar, vocabulary, and structure.
    - **Vocabulary Builder:** Topic-based vocabulary lists with definitions and audio playback.
    - **Model Answers & Rephrasing:** Provides ideal responses and suggests improvements.
    - **Personal Progress Plan:** AI analyzes saved feedback to create a tailored improvement plan with actionable steps linked to app features.
- **Saved Items:** Users can bookmark any message, audio recording, or test result for review.

## 2. Technical Overview

| Category           | Technology / Library                                       | Purpose & Key Concepts                                      |
| ------------------ | ---------------------------------------------------------- | ----------------------------------------------------------- |
| **Framework**      | Angular v20+                                               | Zoneless, Standalone Components, `input()`/`output()` funcs.|
| **State Mgt.**     | Angular Signals                                            | `signal()`, `computed()`, `effect()` for reactive state.      |
| **AI Services**    | Google Gemini API (`@google/genai`)                        | Text generation, image generation, audio transcription, scoring. |
| **Styling**        | Tailwind CSS (via CDN)                                     | Utility-first CSS framework for rapid UI development.         |
| **Browser APIs**   | MediaRecorder, Web Audio API, SpeechSynthesis              | Handles microphone recording, silence detection, and TTS.     |
| **Environment**    | `process.env.API_KEY`                                      | **External configuration**. The app reads the Gemini API key from the environment. |

---

## 3. Architecture Deep Dive

The application employs a feature-based, service-oriented architecture with a clear separation of concerns.

### 3.1. Project Structure & Key Files

The structure isolates features into their own directories, supported by global services.

```
/src
├── app.component.ts                # Main router/view-switcher
├── app.models.ts                   # Core data models (Message, PracticeMode)
├── chat/
│   ├── services/
│   │   ├── chat-orchestrator.service.ts  # **[IMPORTANT]** Connects chat UI events to business logic
│   │   ├── chat-state.service.ts         # Manages all reactive state for the chat feature
│   │   └── respond-with-info.service.ts  # Manages the complex flow for the "Respond with Info" mode
│   ├── chat.component.ts           # Smart container for the chat view
│   └── ...                         # Dumb/presentational components
├── full-test/
│   ├── services/
│   │   ├── full-test-orchestrator.service.ts # **[IMPORTANT]** Manages the entire test lifecycle
│   │   └── full-test-state.service.ts        # Manages all reactive state for the full-test feature
│   ├── full-test.component.ts      # Smart container for the full-test view
│   └── test.models.ts              # Data models for test questions and results
├── progress/
│   ├── services/
│   │   ├── progress.service.ts           # Handles logic for generating the progress report
│   │   └── progress-state.service.ts     # Manages all reactive state for the progress feature
│   └── progress.component.ts         # Smart container for the progress view
├── services/
│   ├── gemini.service.ts           # Low-level wrapper for @google/genai SDK calls
│   ├── chat.service.ts             # High-level chat logic and prompt management
│   ├── speech.service.ts           # **[IMPORTANT]** Abstraction for all mic/audio/TTS functionality
│   ├── test-generator.service.ts   # Orchestrates test creation and scoring
│   └── bookmark.service.ts         # Manages localStorage for saved items
└── ...
```

### 3.2. Component Model (Smart vs. Presentational)

- **Smart Components:** `chat.component.ts`, `full-test.component.ts`, `progress.component.ts`. They are stateful, inject services, and orchestrate the logic for a feature.
- **Presentational (Dumb) Components:** `chat-header.component.ts`, `feedback.component.ts`. They are stateless, receive data via `input()`, and emit events via `output()`. They have no knowledge of services or the application's business logic.

### 3.3. State Management with Signals

State is managed reactively using **Angular Signals** within feature-specific state services (e.g., `ChatStateService`, `FullTestStateService`, `ProgressStateService`). This ensures a predictable, unidirectional data flow.

**Example State Flow (`ChatComponent`):**
1.  **State Source:** `ChatStateService` holds signals (`conversation`, `isLoading`, etc.).
2.  **Smart Component:** `ChatComponent` injects `ChatStateService` and binds its template directly to the service's signals.
3.  **Dumb Component:** `ChatBodyComponent` receives the `conversation` signal as an `input()` from `ChatComponent`.
4.  **Event Upward:** A user clicks a button in `ChatBodyComponent`, which `output()`s an event.
5.  **Action Handling:** `ChatComponent` catches the event and calls a method on `ChatOrchestratorService`, which in turn updates the state in `ChatStateService`. The change automatically propagates back down to all components observing that signal.

### 3.4. Service-Oriented Design

Each service has a single, well-defined responsibility.

| Service                         | File (`/src/...`)                        | Core Responsibility                                                                                                              |
| ------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **`AiService`**                 | `services/gemini.service.ts`             | Direct, low-level wrapper for `@google/genai` API calls (transcribe, generate image).                                            |
| **`ChatService`**               | `services/chat.service.ts`               | Manages conversational logic, prompt selection, and maintains separate chat histories.                                           |
| **`TestGeneratorService`**      | `services/test-generator.service.ts`     | Orchestrates the generation and scoring of the full mock test using other services.                                              |
| **`SpeechService`**             | `services/speech.service.ts`             | **Primary audio interface.** Abstracts MediaRecorder, silence detection, and TTS.                                                |
| **`BookmarkService`**           | `services/bookmark.service.ts`           | Manages CRUD operations for saved items in `localStorage`.                                                                       |
| **`TimerService`**              | `services/timer.service.ts`              | Handles timed preparation and response intervals for test modes.                                                                 |
| **`ChatOrchestratorService`**   | `chat/services/chat-orchestrator...`     | **Chat feature conductor.** Links UI events from `ChatComponent` to backend services and updates state.                            |
| **`ChatStateService`**          | `chat/services/chat-state...`            | **Single source of truth** for the chat UI. Holds all `signal`s for chat state.                                                  |
| **`RespondWithInfoService`**    | `chat/services/respond-with-info...`     | Manages the entire lifecycle of a "Respond with Info" session, including content generation, timer coordination, and answer processing. |
| **`FullTestOrchestratorService`** | `full-test/full-test-orchestrator...`    | **Full Test conductor.** Manages the test lifecycle (generation, progression, scoring), linking UI events to services and updating state. |
| **`FullTestStateService`**      | `full-test/full-test-state...`           | **Single source of truth** for the full test UI. Holds all `signal`s for the test's state (`idle`, `running`, `results`, etc.).    |
| **`ProgressService`**           | `progress/services/progress.service.ts`  | Handles the business logic of fetching saved feedback and triggering the AI service to generate a personalized progress report. |
| **`ProgressStateService`**      | `progress/services/progress-state.service.ts`| **Single source of truth** for the progress UI. Holds all `signal`s for the progress state (`insufficient`, `ready`, `report`, etc.).    |

---

## 4. Prompt Engineering Strategy

The application's intelligence is driven by a set of carefully crafted system instructions located in `src/services/gemini.prompts.ts`.

| Prompt Constant                         | Purpose                                                                          | Key Features                                                                     |
| --------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `CONVERSATION_INSTRUCTION`              | For Freestyle Conversation mode.                                                 | Friendly tutor persona, provides feedback, uses `googleSearch`.                  |
| `DESCRIBE_IMAGE_INSTRUCTION`            | To provide feedback on a user's image description.                               | Assumes it cannot see the image; analyzes grammar and vocabulary.                |
| `IMAGE_PROMPT_ENGINEER_INSTRUCTION`     | To generate a unique, descriptive prompt for an AI image model.                  | Ensures diverse, realistic, daily-life scenes suitable for verbal description. Uses a Tree of Thought / Chain of Thought process. |
| `EXPRESS_OPINION_INSTRUCTION`           | To generate a new opinion-based topic.                                           | Ensures topic uniqueness.                                                        |
| `EXPRESS_OPINION_FEEDBACK_INSTRUCTION`  | To provide feedback on an opinion response.                                      | Focuses on argument structure, grammar, and vocabulary.                          |
| `RESPOND_QUESTION_INSTRUCTION`          | To generate a scenario and three related questions (Part 3).                     | Strict output format, ensures question structure variation.                      |
| `RESPOND_QUESTION_FEEDBACK_INSTRUCTION` | To provide consolidated feedback for all three Part 3 answers.                   | Holistic evaluation of the user's performance on the scenario.                   |
| `RESPOND_WITH_INFO_INSTRUCTION`         | To generate a scenario (table/document) and three related questions (Part 4).    | Returns a structured JSON with a Markdown table.                                 |
| `RESPOND_WITH_INFO_FEEDBACK_INSTRUCTION`| To provide consolidated feedback for all three Part 4 answers.                   | Holistic evaluation, checks for accuracy and completeness.                       |
| `GENERATE_..._MODEL_ANSWER_...`         | A set of prompts to generate high-quality example answers for each test part.    | Acts as a top-scoring test taker.                                                |
| `GENERATE_READ_ALOUD_INSTRUCTION`       | To create the two text passages for Part 1 of the full mock test.                | Generates business/daily life topics, controls token length, returns JSON.       |
| `SCORE_FULL_TEST_INSTRUCTION`           | **[CRITICAL]** To score the entire 11-question mock test.                        | Acts as a strict grader, uses a 5-level rubric, returns JSON.                    |
| `ANALYZE_FEEDBACK_INSTRUCTION`          | To analyze a user's collection of saved feedback and generate a personalized improvement plan. | Acts as an expert TOEIC coach. Identifies recurring themes, prioritizes areas for improvement, and creates an actionable plan. Returns structured JSON. |
| `GENERATE_VOCABULARY_INSTRUCTION`       | To create a themed list of vocabulary words for the Vocabulary Builder.          | Returns a structured JSON object.                                                |
| `REPHRASE_INSTRUCTION`                  | To provide a more fluent, natural-sounding alternative to a user's sentence.     | Focuses on improving vocabulary, grammar, and flow. Strict single-sentence output. |

---

## 5. Key Logic Flows

### Flow 1: "Describe an Image" Practice Session

1.  **User Action:** Clicks "Describe an Image" (`ModeSelectionComponent`).
2.  **Orchestration:** `ChatComponent` -> `ChatOrchestratorService.selectMode('describe-image')`.
3.  **AI Image Gen:** `ChatOrchestratorService` -> `AiService.generateImage()` -> Gemini API.
4.  **State Update:** Orchestrator updates `ChatStateService` with the image URL and initial prompt text.
5.  **UI Reaction:** UI automatically updates to show the new image.
6.  **User Action:** Clicks microphone.
7.  **Timers & Recording:** `ChatComponent` -> `TimerService` (starts prep/response timers) & `SpeechService` (starts recording).
8.  **Transcription:** `SpeechService` emits recorded audio -> `ChatComponent` -> `AiService.transcribeAudio()`.
9.  **AI Feedback:** `ChatComponent` -> `ChatOrchestratorService` -> `ChatService.sendMessage(transcript)`. `ChatService` uses `DESCRIBE_IMAGE_INSTRUCTION` to get feedback.
10. **State Update:** The AI's response is added to the `conversation` signal in `ChatStateService`. The UI updates.

### Flow 2: "Respond with Info" Practice Session

1.  **User Action:** Clicks "Respond with Info" (`ModeSelectionComponent`).
2.  **Orchestration:** `ChatComponent` -> `ChatOrchestratorService.selectMode('respond-with-info')`.
3.  **Session Start:** `Orchestrator` delegates to `RespondWithInfoService.startSession()`.
4.  **AI Content Gen:** `RespondWithInfoService` -> `ChatService.generateInfoPractice()` -> Gemini API (using `RESPOND_WITH_INFO_INSTRUCTION`).
5.  **State Update:** The service updates `ChatStateService` with the table data and questions in the `respondWithInfoState` signal. The UI displays the table.
6.  **Initial Prep:** The service speaks the initial test directions aloud. After the speech concludes, it automatically starts a 45-second preparation timer (`TimerService`).
7.  **First Question:** When the 45s timer finishes, `RespondWithInfoService` adds Q8 to the `conversation` signal.
8.  **Question Loop (Speak -> Prep -> Record):**
    a. An `effect` in `ChatComponent` detects the new question and speaks it aloud using `SpeechService`.
    b. When the speech ends, `RespondWithInfoService` starts a short 3-second preparation timer.
    c. **Special Case (Q10):** For the final question, it is spoken aloud twice before the prep timer begins, to simulate the real test.
    d. When the 3s prep timer ends, `RespondWithInfoService` starts the response timer (15s for Q8/Q9, 30s for Q10) and begins recording audio.
9.  **Transcription:** `SpeechService` emits the recorded audio -> `ChatComponent` -> `AiService.transcribeAudio()`.
10. **Answer Processing:** `ChatComponent` -> `ChatOrchestratorService.handleTranscript()` -> `RespondWithInfoService.processAnswer()`.
11. **Loop/End:** `RespondWithInfoService` updates its internal state. If there are more questions, it adds the next question to the `conversation` signal, repeating the loop from step 8a. If all questions are answered, it proceeds to get feedback.
12. **AI Feedback:** `RespondWithInfoService` -> `ChatService.getFeedbackForInfoResponses()` (using `RESPOND_WITH_INFO_FEEDBACK_INSTRUCTION`).
13. **State Update:** The final feedback is added to the `conversation` signal, and the session ends.

### Flow 3: Full Mock Test Scoring

1.  **Final Answer:** After the user records their 11th answer, `SpeechService` provides the transcript to `FullTestOrchestratorService`.
2.  **Scoring Trigger:** The orchestrator's `handleAnswer()` method determines it's the final question and calls its internal `finishTest()` method.
3.  **AI Evaluation:** `finishTest()` calls `TestGeneratorService.scoreTest(allAnswers)`. This service sends a single, large request to the Gemini API using the `SCORE_FULL_TEST_INSTRUCTION` system prompt.
4.  **Response Parsing:** `TestGeneratorService` receives and parses the JSON response from the Gemini API.
5.  **State Update:** The orchestrator receives the parsed result and updates the `result` signal and `state` signal (to 'results') in `FullTestStateService`.
6.  **UI Reaction:** `FullTestComponent`, which is observing the signals in `FullTestStateService`, automatically updates to display the detailed score report.

### Flow 4: Generating a Progress Plan

1.  **User Action:** Navigates to the 'Progress' tab (`AppComponent`).
2.  **State Check:** `ProgressComponent` loads, and its internal `ProgressStateService` checks the number of saved feedback items by accessing `BookmarkService`.
3.  **UI State:** The UI displays one of three states based on `ProgressStateService`:
    *   'insufficient': If fewer than 5 feedback items are saved.
    *   'ready': If 5 or more items are saved but no report has been generated.
    *   'report': If a report has been generated.
4.  **User Action:** Clicks "Generate My Progress Plan".
5.  **Orchestration:** `ProgressComponent` -> `ProgressService.generateReport()`.
6.  **AI Analysis:** `ProgressService` gathers all saved feedback strings from `ProgressStateService` (which gets them from `BookmarkService`) and passes them to `AiService.generateProgressPlan()`. This service uses the `ANALYZE_FEEDBACK_INSTRUCTION` prompt.
7.  **State Update:** The AI's JSON response is received and parsed. `ProgressService` updates the `report` signal in `ProgressStateService`.
8.  **UI Reaction:** `ProgressComponent`, which is observing the signals in `ProgressStateService`, automatically updates to display the personalized report, including the summary and actionable checklist.
