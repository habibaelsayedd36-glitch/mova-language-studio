import type { ExercisePayload } from "@/db/schema";
import type { LanguageMeta, Topic, Word } from "./lexicon";

export type BuiltExercise = {
  type: string;
  prompt: string;
  instructions: string;
  payload: ExercisePayload;
  explanation: string;
  points: number;
};

export type BuiltLesson = {
  title: string;
  description: string;
  kind: string;
  characterCode: string;
  durationMinutes: number;
  xpReward: number;
  exercises: BuiltExercise[];
};

export type BuiltUnit = {
  title: string;
  description: string;
  objective: string;
  level: string;
  lessons: BuiltLesson[];
};

export type BuiltProgram = {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  languageCode: string;
  audience: string;
  objectives: string[];
  durationWeeks: number;
  accent: string;
  characterCode: string;
  isFeatured: boolean;
  sortOrder: number;
  units: BuiltUnit[];
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededShuffle<T>(items: T[], seed: string): T[] {
  const copy = [...items];
  let state = hash(seed) || 1;
  const rand = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state = Math.abs(state);
    return state / 2147483647;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function optionsFor(correct: string, pool: string[], seed: string, count = 4) {
  const distractors = seededShuffle(
    pool.filter((item) => item.toLowerCase() !== correct.toLowerCase()),
    seed,
  ).slice(0, count - 1);
  const options = seededShuffle([correct, ...distractors], `${seed}-order`);
  return options.map((text, index) => ({ id: `opt-${index + 1}`, text }));
}

function displayWord(word: Word): string {
  return word.phonetic ? `${word.term} (${word.phonetic})` : word.term;
}

function blankSentence(sentence: string, word: Word) {
  const target = word.term.replace(/^(el|la|los|las|der|die|das|l'|le|la|les|o|a|os|as)\s+/i, "");
  const index = sentence.toLowerCase().indexOf(target.toLowerCase());
  if (index >= 0) {
    return {
      before: sentence.slice(0, index),
      after: sentence.slice(index + target.length),
      answer: sentence.slice(index, index + target.length),
    };
  }
  return null;
}

/* --------------------------- lesson generators --------------------------- */

export function discoveryLesson(topic: Topic, meta: LanguageMeta): BuiltLesson {
  const pool = topic.words.map((w) => w.meaning);
  const targetPool = topic.words.map((w) => w.term);
  const words = topic.words.slice(0, 4);
  const exercises: BuiltExercise[] = words.map((word, i) => ({
    type: "multiple_choice",
    prompt: `What does “${displayWord(word)}” mean?`,
    instructions: "Choose the best English meaning.",
    payload: {
      options: optionsFor(word.meaning, pool, `${topic.slug}-a-${i}`),
      answer: word.meaning,
      hint: `${meta.name} · ${topic.title}`,
    },
    explanation: `“${word.term}” means “${word.meaning}”.${word.example ? ` Example: ${word.example} — ${word.exampleMeaning ?? ""}` : ""}`,
    points: 10,
  }));

  exercises.push(
    {
      type: "multiple_choice",
      prompt: `Which ${meta.name} phrase means “${topic.words[4].meaning}”?`,
      instructions: "Pick the correct expression.",
      payload: {
        options: optionsFor(topic.words[4].term, targetPool, `${topic.slug}-rev`),
        answer: topic.words[4].term,
      },
      explanation: `“${topic.words[4].term}” means “${topic.words[4].meaning}”.`,
      points: 10,
    },
    {
      type: "vocabulary_flashcard",
      prompt: "Flashcard review",
      instructions: "Turn the card, decide honestly, then continue.",
      payload: {
        flashcard: {
          front: topic.words[5].term + (topic.words[5].phonetic ? ` (${topic.words[5].phonetic})` : ""),
          back: topic.words[5].meaning,
          example: topic.words[5].example,
        },
        selfAssess: true,
      },
      explanation: `Keep the sound and meaning linked: “${topic.words[5].term}” → “${topic.words[5].meaning}”.`,
      points: 5,
    },
    {
      type: "vocabulary_flashcard",
      prompt: "Flashcard review",
      instructions: "Say the word aloud before revealing the answer.",
      payload: {
        flashcard: {
          front: topic.words[6].meaning,
          back: topic.words[6].term + (topic.words[6].phonetic ? ` · ${topic.words[6].phonetic}` : ""),
        },
        selfAssess: true,
      },
      explanation: `Retrieval practice: recall “${topic.words[6].term}” for “${topic.words[6].meaning}”.`,
      points: 5,
    },
    {
      type: "word_matching",
      prompt: "Match the pairs",
      instructions: "Connect each expression with its meaning.",
      payload: {
        pairs: topic.words.slice(0, 5).map((w) => ({ left: w.term, right: w.meaning })),
      },
      explanation: "Matching builds fast recognition. Revisit any pair you missed in the vocabulary library.",
      points: 15,
    },
  );

  return {
    title: `Discover ${topic.title.toLowerCase()}`,
    description: topic.description,
    kind: "core",
    characterCode: "maya",
    durationMinutes: 7,
    xpReward: 25,
    exercises,
  };
}

export function practiceLesson(topic: Topic, meta: LanguageMeta): BuiltLesson {
  const blankSources = topic.words
    .map((word) => {
      const example = word.example ?? topic.sentences[0]?.target ?? "";
      const blank = example ? blankSentence(example, word) : null;
      return blank ? { word, blank } : null;
    })
    .filter((v): v is { word: Word; blank: { before: string; after: string; answer: string } } => Boolean(v));

  const fillExercises: BuiltExercise[] = blankSources.slice(0, 2).map(({ word, blank }, i) => ({
    type: "fill_blank",
    prompt: "Complete the sentence",
    instructions: "Type the missing word in the target language.",
    payload: {
      options: optionsFor(word.term, topic.words.map((w) => w.term), `${topic.slug}-fill-${i}`),
      answer: blank.answer,
      accepted: [word.term],
      hint: `${blank.before} ___ ${blank.after}`,
      translation: word.meaning,
    },
    explanation: `The full sentence is: ${blank.before}${blank.answer}${blank.after}`,
    points: 10,
  }));

  while (fillExercises.length < 1) {
    const word = topic.words[fillExercises.length];
    fillExercises.push({
      type: "fill_blank",
      prompt: `Write “${word.meaning}” in ${meta.name}`,
      instructions: "Type your answer.",
      payload: { answer: word.term, accepted: [word.term], translation: word.meaning },
      explanation: `“${word.meaning}” is “${word.term}”.`,
      points: 10,
    });
  }

  const sentences = topic.sentences.slice(0, 2);
  const translationExercises: BuiltExercise[] = sentences.map((sentence, i) => ({
    type: "translation",
    prompt: `Translate into ${meta.name}: “${sentence.meaning}”`,
    instructions: "Type the full sentence. Punctuation and accents count — take your time.",
    payload: {
      answer: sentence.target,
      accepted: [sentence.target, sentence.target.replace(/[.?!¿¡]/g, "")],
      translation: sentence.meaning,
      hint: meta.dir === "rtl" ? "Remember to write right to left." : undefined,
    },
    explanation: `A natural translation is: ${sentence.target}`,
    points: 15 + i,
  }));

  return {
    title: `Words in use: ${topic.title.toLowerCase()}`,
    description: `Apply ${topic.title.toLowerCase()} vocabulary in full sentences.`,
    kind: "practice",
    characterCode: "nora",
    durationMinutes: 9,
    xpReward: 30,
    exercises: [
      ...fillExercises,
      ...translationExercises,
      {
        type: "dictation",
        prompt: "Listen and type exactly what you hear",
        instructions: "Use the play button as many times as you need.",
        payload: {
          audioText: sentences[0]?.target ?? topic.words[0].term,
          answer: sentences[0]?.target ?? topic.words[0].term,
          accepted: [sentences[0]?.target ?? topic.words[0].term],
          translation: sentences[0]?.meaning,
        },
        explanation: `The audio said: ${sentences[0]?.target ?? topic.words[0].term}`,
        points: 12,
      },
      {
        type: "multiple_choice",
        prompt: `Which phrase would you use for “${topic.words[7]?.meaning ?? topic.words[0].meaning}”?`,
        instructions: "Choose the most accurate option.",
        payload: {
          options: optionsFor(
            topic.words[7]?.term ?? topic.words[0].term,
            topic.words.map((w) => w.term),
            `${topic.slug}-ctx`,
          ),
          answer: topic.words[7]?.term ?? topic.words[0].term,
        },
        explanation: `“${topic.words[7]?.term ?? topic.words[0].term}” means “${topic.words[7]?.meaning ?? topic.words[0].meaning}”.`,
        points: 10,
      },
    ],
  };
}

export function expressionLesson(topic: Topic, meta: LanguageMeta): BuiltLesson {
  const sentence = topic.sentences[2] ?? topic.sentences[0];
  const tokens = sentence.target.split(/\s+/);

  return {
    title: `Say it out loud: ${topic.title.toLowerCase()}`,
    description: `Train listening, rhythm and pronunciation for ${topic.title.toLowerCase()}.`,
    kind: "speaking",
    characterCode: "sofia",
    durationMinutes: 8,
    xpReward: 30,
    exercises: [
      {
        type: "sentence_building",
        prompt: "Build the sentence",
        instructions: "Tap the words in the correct order.",
        payload: {
          tokens: seededShuffle(tokens, `${topic.slug}-tokens`),
          answer: sentence.target,
          accepted: [sentence.target],
          translation: sentence.meaning,
        },
        explanation: `Correct order: ${sentence.target} — “${sentence.meaning}”`,
        points: 15,
      },
      {
        type: "sentence_building",
        prompt: "Build a polite request",
        instructions: "Reconstruct the phrase from the word bank.",
        payload: {
          tokens: seededShuffle(topic.sentences[0].target.split(/\s+/), `${topic.slug}-tokens2`),
          answer: topic.sentences[0].target,
          accepted: [topic.sentences[0].target],
          translation: topic.sentences[0].meaning,
        },
        explanation: `${topic.sentences[0].target} — “${topic.sentences[0].meaning}”`,
        points: 15,
      },
      {
        type: "listening",
        prompt: "What did you hear?",
        instructions: "Play the audio and choose the matching meaning.",
        payload: {
          audioText: sentence.target,
          options: optionsFor(sentence.meaning, topic.sentences.map((s) => s.meaning), `${topic.slug}-listen`),
          answer: sentence.meaning,
        },
        explanation: `The audio said “${sentence.target}”, meaning “${sentence.meaning}”.`,
        points: 12,
      },
      {
        type: "audio_recognition",
        prompt: "Listen for the key word",
        instructions: "Play the recording and pick the word you heard.",
        payload: {
          audioText: topic.words[2].term,
          options: optionsFor(
            topic.words[2].term,
            topic.words.map((w) => w.term),
            `${topic.slug}-audio`,
          ),
          answer: topic.words[2].term,
        },
        explanation: `You heard “${topic.words[2].term}” (${topic.words[2].meaning}).`,
        points: 10,
      },
      {
        type: "pronunciation",
        prompt: `Pronounce: ${sentence.target}`,
        instructions:
          "Listen to the model, record yourself, or self-assess. Recording uses your browser's speech engine when available.",
        payload: {
          audioText: sentence.target,
          answer: sentence.target,
          translation: sentence.meaning,
          hint: "Focus on word stress and clear final sounds.",
        },
        explanation: `Target phrase: ${sentence.target}. Repeat it three times, then use it in a real conversation.`,
        points: 10,
      },
      {
        type: "speaking",
        prompt: `Use “${topic.title.toLowerCase()}” in your own sentence`,
        instructions: `Write 6+ words in ${meta.name}. You can dictate with your voice if the browser supports it.`,
        payload: {
          minWords: 6,
          translation: topic.objective,
          hint: `Try to include “${topic.words[1].term}”.`,
        },
        explanation: "Producing your own sentence is the strongest memory signal. Sofia would mark the good effort.",
        points: 15,
      },
    ],
  };
}

export function assessmentLesson(topics: Topic[], meta: LanguageMeta): BuiltLesson {
  const first = topics[0];
  const second = topics[1];
  return {
    title: `Unit assessment: first steps`,
    description: "Mixed-skill check-in covering greetings, everyday words and travel phrases.",
    kind: "assessment",
    characterCode: "leo",
    durationMinutes: 10,
    xpReward: 40,
    exercises: [
      {
        type: "multiple_choice",
        prompt: `“${first.words[0].term}” means…`,
        instructions: "Choose one.",
        payload: {
          options: optionsFor(first.words[0].meaning, [...first.words, ...second.words].map((w) => w.meaning), "assess-1"),
          answer: first.words[0].meaning,
        },
        explanation: `“${first.words[0].term}” means “${first.words[0].meaning}”.`,
        points: 10,
      },
      {
        type: "translation",
        prompt: `Translate: “${second.sentences[0].meaning}”`,
        instructions: `Write the full ${meta.name} sentence.`,
        payload: {
          answer: second.sentences[0].target,
          accepted: [second.sentences[0].target],
          translation: second.sentences[0].meaning,
        },
        explanation: `Model answer: ${second.sentences[0].target}`,
        points: 15,
      },
      {
        type: "fill_blank",
        prompt: "Complete the phrase",
        instructions: "Type the missing word.",
        payload: {
          answer: second.words[0].term,
          accepted: [second.words[0].term],
          hint: `${second.sentences[1].target.replace(second.words[0].term, "___")} — ${second.sentences[1].meaning}`,
        },
        explanation: `${second.words[0].term} (${second.words[0].meaning}) completes the sentence.`,
        points: 12,
      },
      {
        type: "sentence_building",
        prompt: "Rebuild the sentence",
        instructions: "Tap the tokens in order.",
        payload: {
          tokens: seededShuffle(second.sentences[2].target.split(/\s+/), "assess-tokens"),
          answer: second.sentences[2].target,
          accepted: [second.sentences[2].target],
          translation: second.sentences[2].meaning,
        },
        explanation: `${second.sentences[2].target}`,
        points: 15,
      },
      {
        type: "timed_challenge",
        prompt: "Speed round: pick the correct meaning",
        instructions: "Answer within the timer for a bonus.",
        payload: {
          options: optionsFor(
            first.words[3].meaning,
            [...first.words, ...second.words].map((w) => w.meaning),
            "assess-speed",
          ),
          answer: first.words[3].meaning,
          hint: "60 seconds",
        },
        explanation: `“${first.words[3].term}” = “${first.words[3].meaning}”.`,
        points: 15,
      },
    ],
  };
}

export function buildGeneralProgram(meta: LanguageMeta, topics: Topic[]): BuiltProgram {
  return {
    slug: `${meta.code}-complete-foundations`,
    title: `${meta.name} Complete: Foundations`,
    subtitle: `${meta.nativeName} from first words to real conversations`,
    description: `A complete, cinematic introduction to ${meta.name}. You start with greetings, move into everyday essentials and finish handling travel situations with confidence. Every lesson mixes recognition, production, listening and pronunciation — with your MOVA guides alongside you.`,
    category: "general",
    level: "A1",
    languageCode: meta.code,
    audience: `Absolute beginners and returning learners of ${meta.name}`,
    objectives: [
      `Greet people and introduce yourself in ${meta.name}`,
      "Recognise and produce 30+ high-frequency words",
      "Understand short spoken sentences at natural speed",
      "Handle basic travel and café situations",
      "Build a daily learning habit with retrieval practice",
    ],
    durationWeeks: 6,
    accent: "lavender",
    characterCode: "maya",
    isFeatured: true,
    sortOrder: 10,
    units: topics.map((topic, index) => ({
      title: `Unit ${index + 1} · ${topic.title}`,
      description: topic.description,
      objective: topic.objective,
      level: "A1",
      lessons: [
        discoveryLesson(topic, meta),
        practiceLesson(topic, meta),
        expressionLesson(topic, meta),
        ...(index === topics.length - 1 ? [assessmentLesson(topics, meta)] : []),
      ],
    })),
  };
}

export function buildGrammarProgram(meta: LanguageMeta, topics: Topic[]): BuiltProgram {
  const base = discoveryLesson(topics[0], meta);
  const sentence = topics[1].sentences[1];
  return {
    slug: `${meta.code}-grammar-mastery`,
    title: `${meta.name} Grammar Mastery`,
    subtitle: "Structures that finally make sense",
    description: `Nora breaks ${meta.name} grammar into calm, clear steps: sentence order, verb patterns and the agreements that trip learners up. Each lesson pairs a short explanation with guided production so the structure sticks.`,
    category: "grammar",
    level: "B1",
    languageCode: meta.code,
    audience: `Learners with basic ${meta.name} who want accuracy`,
    objectives: [
      "Build correct affirmative, negative and question forms",
      "Use articles, agreement and prepositions accurately",
      "Spot and fix the five most common learner errors",
      "Apply structures in original sentences",
    ],
    durationWeeks: 5,
    accent: "navy",
    characterCode: "nora",
    isFeatured: false,
    sortOrder: 30,
    units: [
      {
        title: "Unit 1 · Sentence architecture",
        description: "Word order, subject agreement and the shape of a clear sentence.",
        objective: "Produce accurate simple sentences.",
        level: "A2",
        lessons: [
          {
            title: "Grammar: word order that works",
            description: "Map the core sentence pattern, then break it deliberately.",
            kind: "grammar",
            characterCode: "nora",
            durationMinutes: 8,
            xpReward: 25,
            exercises: [
              base.exercises[0],
              {
                type: "grammar",
                prompt: "Which sentence is correctly ordered?",
                instructions: "Choose the sentence a native speaker would write.",
                payload: {
                  options: optionsFor(
                    topics[0].sentences[0].target,
                    [topics[0].sentences[1].target, topics[0].sentences[2].target, topics[1].sentences[0].target],
                    `${meta.code}-wordorder`,
                  ),
                  answer: topics[0].sentences[0].target,
                },
                explanation: `Natural order: ${topics[0].sentences[0].target}`,
                points: 12,
              },
              {
                type: "fill_blank",
                prompt: "Fix the blank",
                instructions: "Type the missing element.",
                payload: {
                  answer: topics[0].words[0].term,
                  accepted: [topics[0].words[0].term],
                  hint: `${topics[0].sentences[0].target.replace(topics[0].words[0].term, "___")}`,
                },
                explanation: `${topics[0].words[0].term} is the key element here.`,
                points: 10,
              },
              {
                type: "sentence_building",
                prompt: "Rebuild a correct sentence",
                instructions: "Tap tokens in order.",
                payload: {
                  tokens: seededShuffle(sentence.target.split(/\s+/), `${meta.code}-grammar-tokens`),
                  answer: sentence.target,
                  accepted: [sentence.target],
                  translation: sentence.meaning,
                },
                explanation: sentence.target,
                points: 15,
              },
            ],
          },
          {
            title: "Grammar in conversation",
            description: "Turn structures into quick, natural replies.",
            kind: "practice",
            characterCode: "adam",
            durationMinutes: 8,
            xpReward: 25,
            exercises: [
              {
                type: "speaking",
                prompt: `Ask a polite question in ${meta.name}`,
                instructions: "Write 6+ words using the structure from this unit.",
                payload: { minWords: 6, hint: `Start with: ${topics[0].words[9].term}` },
                explanation: "Adam notes: politeness markers are the fastest way to sound natural.",
                points: 15,
              },
              {
                type: "conversation_simulation",
                prompt: "Roleplay: first meeting",
                instructions: "Open conversation practice and use this unit's phrases with Adam.",
                payload: {
                  hint: "Open the Conversation Practice area to complete this task with feedback.",
                  minWords: 5,
                },
                explanation: "Roleplay transfers grammar from memory into fluency.",
                points: 10,
              },
              {
                type: "translation",
                prompt: `Translate: “${topics[2].sentences[0].meaning}”`,
                instructions: "Careful with pronouns and verb forms.",
                payload: {
                  answer: topics[2].sentences[0].target,
                  accepted: [topics[2].sentences[0].target],
                  translation: topics[2].sentences[0].meaning,
                },
                explanation: topics[2].sentences[0].target,
                points: 15,
              },
            ],
          },
        ],
      },
      {
        title: "Unit 2 · Precision clinic",
        description: "Fine-tune agreement, articles and register.",
        objective: "Self-correct the highest-frequency errors.",
        level: "B1",
        lessons: [
          {
            title: "Error clinic with Nora",
            description: "Diagnose learner mistakes and repair them.",
            kind: "grammar",
            characterCode: "nora",
            durationMinutes: 9,
            xpReward: 30,
            exercises: [
              {
                type: "multiple_choice",
                prompt: "Which version is most natural?",
                instructions: "Only one is idiomatic.",
                payload: {
                  options: optionsFor(
                    topics[1].sentences[0].target,
                    [topics[0].sentences[2].target, topics[1].sentences[2].target, topics[2].sentences[1].target],
                    `${meta.code}-precision`,
                  ),
                  answer: topics[1].sentences[0].target,
                },
                explanation: `${topics[1].sentences[0].target} — ${topics[1].sentences[0].meaning}`,
                points: 12,
              },
              {
                type: "reading_comprehension",
                prompt: "Read and answer",
                instructions: "Read the short passage, then choose the best answer.",
                payload: {
                  passage: `${topics[1].sentences[0].target} ${topics[1].sentences[2].target}`,
                  options: optionsFor(
                    topics[1].sentences[2].meaning,
                    [topics[0].sentences[1].meaning, topics[2].sentences[1].meaning, topics[1].sentences[0].meaning],
                    `${meta.code}-reading`,
                  ),
                  answer: topics[1].sentences[2].meaning,
                },
                explanation: `The second sentence means: ${topics[1].sentences[2].meaning}`,
                points: 15,
              },
              {
                type: "dictation",
                prompt: "Precision dictation",
                instructions: "Type exactly what you hear, accents included.",
                payload: {
                  audioText: topics[2].sentences[2].target,
                  answer: topics[2].sentences[2].target,
                  translation: topics[2].sentences[2].meaning,
                },
                explanation: topics[2].sentences[2].target,
                points: 15,
              },
            ],
          },
          {
            title: "Grammar mastery check",
            description: "A short assessment to confirm accuracy gains.",
            kind: "assessment",
            characterCode: "leo",
            durationMinutes: 10,
            xpReward: 35,
            exercises: [
              assessmentLesson(topics, meta).exercises[0],
              assessmentLesson(topics, meta).exercises[1],
              assessmentLesson(topics, meta).exercises[3],
              assessmentLesson(topics, meta).exercises[4],
            ],
          },
        ],
      },
    ],
  };
}

export function buildVocabularyProgram(meta: LanguageMeta, topics: Topic[]): BuiltProgram {
  return {
    slug: `${meta.code}-vocabulary-builder`,
    title: `${meta.name} Vocabulary Builder`,
    subtitle: "Retain more words, faster",
    description: `Spaced retrieval for ${meta.name}: ten new words per session, mixed exercise types and a review loop that follows your accuracy. Leo keeps the pace lively.`,
    category: "vocabulary",
    level: "A2",
    languageCode: meta.code,
    audience: `Learners who understand the basics but freeze when speaking`,
    objectives: [
      "Add 60+ active words to your vocabulary",
      `Retrieve ${meta.name} words from memory under time pressure`,
      "Connect every word to a personal example sentence",
    ],
    durationWeeks: 4,
    accent: "coral",
    characterCode: "leo",
    isFeatured: false,
    sortOrder: 40,
    units: topics.slice(0, 2).map((topic, index) => ({
      title: `Vocabulary set ${index + 1} · ${topic.title}`,
      description: topic.description,
      objective: topic.objective,
      level: "A2",
      lessons: [discoveryLesson(topic, meta), practiceLesson(topic, meta)],
    })),
  };
}

export function buildSpeakingProgram(meta: LanguageMeta, topics: Topic[]): BuiltProgram {
  return {
    slug: `${meta.code}-speaking-skills`,
    title: `${meta.name} Speaking Skills`,
    subtitle: "From hesitation to flow",
    description: `Sofia guides you through pronunciation, rhythm and real conversation patterns in ${meta.name}. Includes pronunciation drills, listening shadowing and AI roleplay scenarios you can revisit any time.`,
    category: "speaking",
    level: "A2",
    languageCode: meta.code,
    audience: "Learners who want to speak clearly and without freezing",
    objectives: [
      "Produce target sounds and stress patterns clearly",
      "Respond naturally in five everyday situations",
      "Self-correct using recordings and transcripts",
    ],
    durationWeeks: 5,
    accent: "teal",
    characterCode: "sofia",
    isFeatured: false,
    sortOrder: 50,
    units: [
      {
        title: "Unit 1 · Sounds and rhythm",
        description: "Warm up the voice and train the tricky sounds.",
        objective: "Pronounce key phrases intelligibly.",
        level: "A2",
        lessons: [expressionLesson(topics[0], meta), expressionLesson(topics[1], meta)],
      },
      {
        title: "Unit 2 · Real conversations",
        description: "Use the language under light social pressure.",
        objective: "Hold a short conversation with a partner.",
        level: "A2",
        lessons: [
          {
            title: "Conversation clinic: first meetings",
            description: "Roleplay introductions with Adam and review the transcript.",
            kind: "speaking",
            characterCode: "adam",
            durationMinutes: 9,
            xpReward: 30,
            exercises: [
              {
                type: "conversation_simulation",
                prompt: "Introduce yourself to Adam",
                instructions: "Open conversation practice, hold 4 turns, then return to log the task.",
                payload: {
                  hint: `Open with “${topics[0].words[0].term}” and use “${topics[0].words[8].term}”.`,
                  minWords: 5,
                },
                explanation: "Repeating the exchange with variations is what builds fluency.",
                points: 15,
              },
              {
                type: "pronunciation",
                prompt: `Shadow this line: ${topics[0].sentences[0].target}`,
                instructions: "Listen, then record or self-assess. Match the rhythm, not just the words.",
                payload: {
                  audioText: topics[0].sentences[0].target,
                  answer: topics[0].sentences[0].target,
                  translation: topics[0].sentences[0].meaning,
                },
                explanation: "Shadowing trains timing and intonation together.",
                points: 10,
              },
              {
                type: "speaking",
                prompt: "Tell Adam about your day",
                instructions: "Write at least 8 words in the target language.",
                payload: { minWords: 8, hint: `Use “${topics[1].words[0].term}” and “${topics[1].words[8].term}”.` },
                explanation: "Longer, personalised output is the goal of this unit.",
                points: 15,
              },
            ],
          },
        ],
      },
    ],
  };
}

export function buildSpecialtyProgram(
  meta: LanguageMeta,
  topic: Topic,
  config: {
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    category: string;
    level: string;
    durationWeeks: number;
    accent: string;
    characterCode: string;
    objectives: string[];
    audience: string;
    sortOrder: number;
    featured?: boolean;
  },
): BuiltProgram {
  const enMeta = { ...meta, dir: "ltr" as const };
  return {
    slug: config.slug,
    title: config.title,
    subtitle: config.subtitle,
    description: config.description,
    category: config.category,
    level: config.level,
    languageCode: meta.code,
    audience: config.audience,
    objectives: config.objectives,
    durationWeeks: config.durationWeeks,
    accent: config.accent,
    characterCode: config.characterCode,
    isFeatured: Boolean(config.featured),
    sortOrder: config.sortOrder,
    units: [
      {
        title: `Unit 1 · Core toolkit`,
        description: topic.description,
        objective: topic.objective,
        level: config.level,
        lessons: [discoveryLesson(topic, enMeta), practiceLesson(topic, enMeta)],
      },
      {
        title: `Unit 2 · Performance`,
        description: "Apply the toolkit in a full guided scenario with feedback.",
        objective: "Produce accurate, confident language in context.",
        level: config.level,
        lessons: [
          expressionLesson(topic, enMeta),
          {
            title: `${config.title} · final evaluation`,
            description: "Mixed assessment with production tasks and reflection.",
            kind: "assessment",
            characterCode: "leo",
            durationMinutes: 12,
            xpReward: 45,
            exercises: [
              assessmentLesson([topic, topic], enMeta).exercises[0],
              assessmentLesson([topic, topic], enMeta).exercises[1],
              assessmentLesson([topic, topic], enMeta).exercises[2],
              assessmentLesson([topic, topic], enMeta).exercises[3],
              assessmentLesson([topic, topic], enMeta).exercises[4],
            ],
          },
        ],
      },
    ],
  };
}
