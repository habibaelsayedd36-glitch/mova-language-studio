import { languagePacks, languageMeta } from "@/content/lexicon";

export type AiStatus = {
  configured: boolean;
  provider: "openai" | "anthropic" | "local";
  model: string | null;
  voice: { provider: string; configured: boolean; note: string };
  note: string;
};

export type TutorFeedback = {
  corrections?: string[];
  suggestions?: string[];
  vocabulary?: { target: string; meaning: string }[];
  pronunciation?: string;
};

export type TutorInput = {
  message: string;
  level: string;
  targetLanguage: string | null;
  userName?: string;
  history: { role: string; content: string }[];
  mode?: "tutor" | "scenario";
  scenario?: {
    title: string;
    setting: string;
    goal: string;
    turns: string[];
    persona: string;
    turnIndex: number;
  };
};

export const VOICE_CAPABILITY_NOTE =
  "Voice capture uses your browser's built-in speech recognition when available. No external voice provider is configured, so audio is not stored or sent to a server.";

export function getAiStatus(): AiStatus {
  const provider = (process.env.AI_PROVIDER ?? "").toLowerCase();
  const openAiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const voiceProvider = process.env.VOICE_PROVIDER ?? "browser";
  const voiceConfigured = voiceProvider !== "browser" && Boolean(process.env.VOICE_API_KEY);

  if ((provider === "openai" || (!provider && openAiKey)) && openAiKey) {
    return {
      configured: true,
      provider: "openai",
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      voice: { provider: voiceProvider, configured: voiceConfigured, note: VOICE_CAPABILITY_NOTE },
      note: "AI Tutor is connected to a hosted language model.",
    };
  }
  if ((provider === "anthropic" || (!provider && anthropicKey)) && anthropicKey) {
    return {
      configured: true,
      provider: "anthropic",
      model: process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest",
      voice: { provider: voiceProvider, configured: voiceConfigured, note: VOICE_CAPABILITY_NOTE },
      note: "AI Tutor is connected to a hosted language model.",
    };
  }
  return {
    configured: false,
    provider: "local",
    model: null,
    voice: { provider: "browser", configured: false, note: VOICE_CAPABILITY_NOTE },
    note: "No AI provider key is configured. MOVA is using its built-in coaching engine: deterministic grammar coaching, corrections and study guidance. Add OPENAI_API_KEY (or ANTHROPIC_API_KEY) to enable the full conversational model.",
  };
}

/* --------------------------- local coaching engine --------------------------- */

const GRAMMAR_NOTES: { match: RegExp; title: string; body: string }[] = [
  {
    match: /present perfect|have (you )?(ever )?(been|seen|done)|past simple|simple past/i,
    title: "Present perfect vs past simple",
    body: "Use present perfect for experience or unfinished time (I have lived in Lisbon). Use past simple for finished, dated events (I lived there in 2019). Signal words: ever, never, just, yet → present perfect; yesterday, ago, last week → past simple.",
  },
  {
    match: /ser|estar|to be/i,
    title: "Ser and estar",
    body: "Ser describes identity, origin and inherent traits. Estar describes location, temporary states and emotions. Test: will it still be true next month? If not, choose estar. “Soy profesor” (I am a teacher) vs “Estoy cansado” (I am tired).",
  },
  {
    match: /article|\ba\b vs \bthe\b|definite/i,
    title: "Articles",
    body: "Use a/an for first mention, the when both speaker and listener know which one, and no article for general plurals or abstractions. Professions need an article in English: she is a designer.",
  },
  {
    match: /gender|masculine|feminine|agreement/i,
    title: "Gender and agreement",
    body: "Learn the article with the noun — that is the real word. In Spanish and French, adjectives follow the noun's gender and number. Romance nouns in -tion / -ción are feminine; Greek-root nouns in -ma (el problema) are masculine.",
  },
  {
    match: /case|accusative|dative|nominative|german/i,
    title: "German cases",
    body: "Cases show the noun's job: nominative = subject, accusative = direct object, dative = indirect object, genitive = possession. Learn the article table before the noun lists — it controls everything around it.",
  },
  {
    match: /tone|pinyin|mandarin|chinese/i,
    title: "Tones",
    body: "In Mandarin the pitch contour is part of the word. Train tones in pairs (mā / má, mǎ / mà) and record yourself weekly. Tones flatten first when learners speak quickly, so slow down before speeding up.",
  },
  {
    match: /particle|wa|ga|japanese/i,
    title: "Japanese particles",
    body: "は marks the topic (what we are talking about), が marks the subject, often new information. を marks the direct object, に marks destination or time point, で marks location of action or means.",
  },
  {
    match: /politeness|formal|informal|register|korean/i,
    title: "Register and politeness",
    body: "Korean and Japanese encode the relationship in the verb ending. Start with the polite everyday form (해요 / ます). Being slightly too polite is never rude; being too casual with a stranger is.",
  },
  {
    match: /preposition|in on at|word order/i,
    title: "Prepositions and word order",
    body: "Learn prepositions inside phrases, not alone: in the morning, on Monday, at 7pm. For word order, ask what the sentence is emphasising — moving the time expression to the front changes rhythm, not meaning.",
  },
];

const BASIC_FIXES: { pattern: RegExp; replace: string; note: string }[] = [
  { pattern: /\bi\b/g, replace: "I", note: "“I” is always capitalised in English." },
  { pattern: /\b(i'm)\b/g, replace: "I'm", note: "Capitalise “I’m”." },
  { pattern: /\bdont\b/gi, replace: "don't", note: "Add the apostrophe in contractions: don't, can't, isn't." },
  { pattern: /\bcant\b/gi, replace: "can't", note: "Add the apostrophe in contractions: can't." },
  { pattern: /\bim\b/gi, replace: "I'm", note: "“I'm” needs the apostrophe." },
  { pattern: /\balot\b/gi, replace: "a lot", note: "“A lot” is two words." },
  { pattern: /\bteh\b/gi, replace: "the", note: "Small typo: the." },
  { pattern: /\brecieve\b/gi, replace: "receive", note: "Spelling: receive (i before e after c)." },
  { pattern: /\bcould of\b/gi, replace: "could have", note: "Use “could have”, not “could of”." },
];

export function localCorrections(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const notes: string[] = [];
  if (/^[a-z]/.test(trimmed)) notes.push("Sentences start with a capital letter.");
  BASIC_FIXES.forEach((fix) => {
    if (fix.pattern.test(trimmed)) {
      fix.pattern.lastIndex = 0;
      notes.push(fix.note);
    }
  });
  if (/\s{2,}/.test(trimmed)) notes.push("There are double spaces between words.");
  if (!/[.!?]$/.test(trimmed) && trimmed.split(/\s+/).length > 3) {
    notes.push("Long sentences usually need closing punctuation.");
  }
  const repeated = trimmed.match(/\b(\w+)\s+\1\b/i);
  if (repeated) notes.push(`Repeated word: “${repeated[1]}”.`);
  return notes;
}

export function correctedRewrite(text: string): string {
  let out = text.trim();
  BASIC_FIXES.forEach((fix) => {
    out = out.replace(fix.pattern, fix.replace);
  });
  out = out.replace(/\s{2,}/g, " ");
  out = out.replace(/^([a-z])/, (m) => m.toUpperCase());
  if (out && !/[.!?]$/.test(out)) out = `${out}.`;
  return out;
}

export function vocabularySuggestions(targetCode: string | null, query: string, limit = 4) {
  if (!targetCode) return [];
  const pack = languagePacks[targetCode];
  if (!pack) return [];
  const words = pack.flatMap((topic) => topic.words);
  const q = query.toLowerCase().trim();
  const matches = words.filter(
    (word) => word.meaning.toLowerCase().includes(q) || word.term.toLowerCase().includes(q) || q.includes(word.meaning.toLowerCase().split(" ")[0]),
  );
  const chosen = matches.length ? matches : words.slice(0, limit);
  return chosen.slice(0, limit).map((word) => ({ target: word.term, meaning: word.meaning }));
}

function translationLookup(targetCode: string | null, phrase: string) {
  if (!targetCode) return null;
  const pack = languagePacks[targetCode];
  if (!pack) return null;
  const cleaned = phrase.toLowerCase().replace(/[?.!,¿¡]/g, "").trim();
  const words = pack.flatMap((topic) => topic.words);
  const sentences = pack.flatMap((topic) => topic.sentences);
  const sentence = sentences.find(
    (s) => s.meaning.toLowerCase().includes(cleaned) || cleaned.includes(s.meaning.toLowerCase().replace(/[?.!]/g, "")),
  );
  if (sentence) return { target: sentence.target, meaning: sentence.meaning };
  const direct = words.find((w) => w.meaning.toLowerCase() === cleaned);
  if (direct) return { target: direct.term, meaning: direct.meaning };
  const partial = words.find((w) => cleaned.includes(w.meaning.toLowerCase()));
  if (partial) return { target: partial.term, meaning: partial.meaning };
  return null;
}

function localReply(input: TutorInput): { content: string; feedback: TutorFeedback } {
  const message = input.message.trim();
  const langName =
    languageMeta.find((l) => l.code === input.targetLanguage)?.name ?? input.targetLanguage ?? "your target language";
  const status = getAiStatus();
  const header = `MOVA Coach · built-in engine`;
  const level = input.level;
  const corrections = localCorrections(message);

  if (input.mode === "scenario" && input.scenario) {
    const turn = input.scenario.turns[input.scenario.turnIndex % input.scenario.turns.length];
    const vocab = vocabularySuggestions(input.targetLanguage, message, 2);
    return {
      content: `**${input.scenario.persona}** · ${input.scenario.setting}\n\n${turn}`,
      feedback: {
        corrections: corrections.length ? corrections : undefined,
        suggestions: [
          "Answer in a full sentence, then add one follow-up question.",
          vocab.length ? `Try using “${vocab[0].target}” (${vocab[0].meaning}) in your next turn.` : "Use a phrase from the support panel next turn.",
        ],
        vocabulary: vocab,
      },
    };
  }

  const grammar = GRAMMAR_NOTES.find((note) => note.match.test(message));
  if (grammar) {
    return {
      content: `${header}\n\n**${grammar.title}** (${level})\n\n${grammar.body}\n\nTry it now: write one sentence in ${langName} and I will help you check the structure.`,
      feedback: { suggestions: [`Send an example sentence using ${grammar.title.toLowerCase()}.`] },
    };
  }

  if (/how (do|can) i (say|ask|order)|translate|what does .* mean/i.test(message)) {
    const quoted = message.match(/[“"']([^”"']+)[”"']/) ?? message.match(/say (.+?)( in |\?|$)/i);
    const phrase = quoted?.[1]?.trim() ?? "";
    const lookup = translationLookup(input.targetLanguage, phrase);
    if (lookup) {
      return {
        content: `${header}\n\nIn ${langName}: **${lookup.target}** — “${lookup.meaning}”.\n\nUse it in a full sentence and I will check it. Pronunciation tip: say it slowly three times, then at natural speed.`,
        feedback: { vocabulary: [lookup] },
      };
    }
    const suggestions = vocabularySuggestions(input.targetLanguage, phrase);
    return {
      content: `${header}\n\nI could not find “${phrase || "that phrase"}” in the curated ${langName} lesson set yet. Here are close matches from your level that we can practise:\n\n${suggestions
        .map((s) => `• ${s.target} — ${s.meaning}`)
        .join("\n")}\n\nWhen a hosted AI provider is configured, this question goes to the full model for open-ended translation.`,
      feedback: { vocabulary: suggestions, suggestions: ["Add the phrase to your vocabulary library once we confirm it."] },
    };
  }

  if (/plan|what should i (learn|study|do)|next|suggest/i.test(message)) {
    return {
      content: `${header}\n\n${input.userName ? `${input.userName}, here` : "Here"} is a focused ${level} plan for ${langName}:\n\n1. One core lesson (10 min) — recognition and retrieval.\n2. One listening or pronunciation drill (5 min) — sound before speed.\n3. One AI conversation with ${langName} phrases (5 min) — fluency under light pressure.\n4. Review 5 saved words before bed.\n\nSmall, daily repetitions beat long weekend sessions. Your streak is the metric that matters most this week.`,
      feedback: { suggestions: ["Open today's recommended lesson from your home dashboard."] },
    };
  }

  if (corrections.length > 0 || /correct|check|fix|feedback|mistake|improve/i.test(message)) {
    const rewrite = correctedRewrite(message);
    return {
      content: `${header}\n\nHere is my feedback on your sentence:\n\n“${message}”\n\n**A cleaner version:** ${rewrite}\n\n${corrections.length ? corrections.map((c) => `• ${c}`).join("\n") : "• No mechanical issues detected — the next step is richness: add a reason or an example."}\n\nAt ${level}, prioritise clarity first, then range. Try the corrected version once in ${langName}.`,
      feedback: {
        corrections: corrections.length ? corrections : ["No mechanical issues spotted."],
        suggestions: ["Say the cleaner version out loud twice."],
        vocabulary: vocabularySuggestions(input.targetLanguage, message),
      },
    };
  }

  return {
    content: `${header}\n\nI am your ${langName} coach at ${level}. Three things I can do right now:\n\n• Explain a grammar point (try “ser vs estar”, “present perfect”, “German cases”, “Japanese particles”).\n• Check a sentence you have written — I will point out corrections.\n• Build a short study plan for your next session.\n\n${status.configured ? "" : "A hosted AI model is not configured in this environment, so I am running MOVA's deterministic coaching engine. Add OPENAI_API_KEY or ANTHROPIC_API_KEY on the server to unlock open-ended conversation."}`,
    feedback: { suggestions: ["Ask me to explain a grammar point from your current unit."] },
  };
}

/* ----------------------------- provider calls ----------------------------- */

async function callOpenAi(input: TutorInput): Promise<{ content: string; tokens: number } | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const system = buildSystemPrompt(input);
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        max_tokens: 600,
        messages: [
          { role: "system", content: system },
          ...input.history.slice(-8).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
          { role: "user", content: input.message },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { total_tokens?: number };
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return null;
    return { content, tokens: data.usage?.total_tokens ?? 0 };
  } catch {
    return null;
  }
}

async function callAnthropic(input: TutorInput): Promise<{ content: string; tokens: number } | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const model = process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest";
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        system: buildSystemPrompt(input),
        messages: [
          ...input.history.slice(-8).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
          { role: "user", content: input.message },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      content?: { text?: string }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const content = data.content?.map((c) => c.text ?? "").join("\n").trim();
    if (!content) return null;
    return { content, tokens: (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0) };
  } catch {
    return null;
  }
}

function buildSystemPrompt(input: TutorInput): string {
  const langName = languageMeta.find((l) => l.code === input.targetLanguage)?.name ?? "the learner's target language";
  return [
    "You are MOVA Coach, a warm, precise language tutor inside a premium learning platform.",
    `The learner studies ${langName} at CEFR level ${input.level}. Adapt vocabulary and sentence length to that level.`,
    input.userName ? `The learner's name is ${input.userName}.` : "",
    input.mode === "scenario" && input.scenario
      ? `You are roleplaying ${input.scenario.persona} in the scenario “${input.scenario.title}”. Setting: ${input.scenario.setting}. Goal for the learner: ${input.scenario.goal}. Stay in character, keep replies under 60 words, and end with one question.`
      : "Answer with concise explanations, one example, and one short practice prompt. Use plain text with short paragraphs and bullet points.",
    "Never invent progress data. If unsure, ask a clarifying question.",
    `Never claim audio was recorded or analysed unless the learner provided a transcript.`,
  ]
    .filter(Boolean)
    .join(" ");
}

export async function generateReply(input: TutorInput): Promise<{
  content: string;
  feedback: TutorFeedback;
  provider: string;
  model: string | null;
  tokens: number;
  latencyMs: number;
  fallback: boolean;
}> {
  const started = Date.now();
  const status = getAiStatus();
  const local = localReply(input);

  if (status.configured) {
    const result = status.provider === "openai" ? await callOpenAi(input) : await callAnthropic(input);
    if (result) {
      return {
        content: result.content,
        feedback: { suggestions: [], corrections: [] },
        provider: status.provider,
        model: status.model,
        tokens: result.tokens,
        latencyMs: Date.now() - started,
        fallback: false,
      };
    }
    return {
      content: `${local.content}\n\n(Provider request failed, so MOVA fell back to the built-in coaching engine.)`,
      feedback: local.feedback,
      provider: "local-fallback",
      model: status.model,
      tokens: 0,
      latencyMs: Date.now() - started,
      fallback: true,
    };
  }

  return {
    content: local.content,
    feedback: local.feedback,
    provider: "local",
    model: null,
    tokens: 0,
    latencyMs: Date.now() - started,
    fallback: false,
  };
}

export function conversationSummary(messages: { role: string; content: string }[], scenarioTitle: string) {
  const learnerTurns = messages.filter((m) => m.role === "user");
  const words = learnerTurns.reduce((total, turn) => total + turn.content.trim().split(/\s+/).filter(Boolean).length, 0);
  const avg = learnerTurns.length ? Math.round(words / learnerTurns.length) : 0;
  const issues = learnerTurns.flatMap((turn) => localCorrections(turn.content));
  return {
    title: scenarioTitle,
    turns: learnerTurns.length,
    words,
    averageWords: avg,
    strengths: [
      learnerTurns.length >= 3 ? "You kept the conversation going across multiple turns." : "You started the conversation — that is the hardest part.",
      avg >= 8 ? "Your answers had real detail and length." : "Your answers were short and clear; next time add one reason.",
    ],
    focus: issues.length ? issues.slice(0, 3) : ["Add a follow-up question in each reply to keep the exchange alive."],
  };
}
