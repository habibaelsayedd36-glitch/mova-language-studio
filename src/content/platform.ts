import type { LanguageMeta, Topic } from "./lexicon";

export type SpecialtyConfig = {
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
  topicSlug: string;
  languageCode: string;
};

export const englishSpecialties: SpecialtyConfig[] = [
  {
    slug: "english-for-travel",
    title: "English for Travel",
    subtitle: "Move through any airport, hotel or city with ease",
    description:
      "A practical English program for real journeys. Check in, ask for directions, fix a booking and handle the unexpected — all with polite, natural phrasing.",
    category: "english",
    level: "A2",
    durationWeeks: 4,
    accent: "powder",
    characterCode: "adam",
    objectives: [
      "Check into a hotel and ask about facilities",
      "Ask for and understand directions",
      "Handle a flight disruption politely",
    ],
    audience: "Travellers who want calm, clear English on the road",
    sortOrder: 20,
    featured: true,
    topicSlug: "travel-english",
    languageCode: "en",
  },
  {
    slug: "business-english",
    title: "Business English",
    subtitle: "Meetings, email and professional clarity",
    description:
      "Speak with structure in meetings, write crisp emails and sound confident without sounding aggressive. Includes polite disagreement, action items and follow-ups.",
    category: "english",
    level: "B1",
    durationWeeks: 6,
    accent: "navy",
    characterCode: "adam",
    objectives: [
      "Open, steer and close a meeting",
      "Write a short action-oriented email",
      "Disagree politely and align the team",
    ],
    audience: "Professionals working in international teams",
    sortOrder: 21,
    featured: true,
    topicSlug: "business-english",
    languageCode: "en",
  },
  {
    slug: "english-for-interviews",
    title: "English for Interviews",
    subtitle: "Tell your story with structure and warmth",
    description:
      "Prepare answers that sound like you, not a template. STAR answers, strengths, growth areas, salary conversations and the follow-up email.",
    category: "english",
    level: "B2",
    durationWeeks: 3,
    accent: "coral",
    characterCode: "maya",
    objectives: [
      "Build three STAR stories you can reuse",
      "Answer weakness and conflict questions gracefully",
      "Close an interview with confident questions",
    ],
    audience: "Job seekers interviewing in English",
    sortOrder: 22,
    topicSlug: "interview-english",
    languageCode: "en",
  },
  {
    slug: "everyday-conversations",
    title: "Everyday Conversations",
    subtitle: "Sound natural in small talk",
    description:
      "The small phrases that make English feel effortless: soft requests, quick agreements, friendly exits and everything in between.",
    category: "english",
    level: "A2",
    durationWeeks: 3,
    accent: "lavender",
    characterCode: "adam",
    objectives: ["Use softening phrases", "Keep small talk moving", "Exit a conversation warmly"],
    audience: "Learners who read well but freeze when speaking",
    sortOrder: 23,
    topicSlug: "everyday-english",
    languageCode: "en",
  },
  {
    slug: "academic-english",
    title: "Academic English",
    subtitle: "Essays, citations and seminar confidence",
    description:
      "Build an academic register: hedged claims, coherent argument, evaluation and citation language for university study.",
    category: "english",
    level: "B2",
    durationWeeks: 6,
    accent: "powder",
    characterCode: "nora",
    objectives: ["Hedge claims appropriately", "Structure an argument", "Cite and synthesise sources"],
    audience: "University students and researchers",
    sortOrder: 24,
    topicSlug: "academic-english",
    languageCode: "en",
  },
  {
    slug: "english-exam-preparation",
    title: "Exam Preparation",
    subtitle: "Command words, timing and strategy",
    description:
      "Targeted practice for high-stakes English exams: command words, distractor traps, paraphrase and time allocation.",
    category: "english",
    level: "B2",
    durationWeeks: 4,
    accent: "teal",
    characterCode: "leo",
    objectives: ["Decode command words", "Manage exam timing", "Avoid distractor traps"],
    audience: "Learners preparing for English exams",
    sortOrder: 25,
    topicSlug: "exam-prep",
    languageCode: "en",
  },
];

export const generalProgramLanguages = ["en", "es", "fr", "de", "it", "pt", "ar", "ja", "ko", "zh"];

export const grammarProgramLanguages = ["en", "es", "fr", "de", "it", "pt", "ar", "ja", "ko", "zh"];

export const vocabularyProgramLanguages = ["en", "es", "fr", "de", "it", "ja"];

export const speakingProgramLanguages = ["en", "es", "fr", "de", "ja", "ar"];

/* ------------------------------- grammar ------------------------------- */

export type GrammarSeed = {
  languageCode: string;
  title: string;
  level: string;
  summary: string;
  explanation: string;
  examples: { target: string; meaning: string }[];
  mistakes: { wrong: string; right: string; note: string }[];
};

export const grammarSeeds: GrammarSeed[] = [
  {
    languageCode: "es",
    title: "Ser vs estar: the two ways to be",
    level: "A2",
    summary: "One describes identity, the other describes state. Choosing correctly changes meaning.",
    explanation:
      "Use ser for identity, origin, profession and inherent traits. Use estar for location, temporary states and emotions. Ask yourself: would this still be true next month? If not, choose estar. Adjectives often pair with both — “es aburrido” (he is boring) versus “está aburrido” (he is bored).",
    examples: [
      { target: "Soy profesora de español.", meaning: "I am a Spanish teacher. (identity)" },
      { target: "Estoy en el aeropuerto.", meaning: "I am at the airport. (location)" },
      { target: "La sopa está fría.", meaning: "The soup is cold. (current state)" },
    ],
    mistakes: [
      { wrong: "Estoy de México.", right: "Soy de México.", note: "Origin uses ser." },
      { wrong: "Soy cansado.", right: "Estoy cansado.", note: "Temporary states use estar." },
    ],
  },
  {
    languageCode: "es",
    title: "Gender, articles and agreement",
    level: "A1",
    summary: "Every Spanish noun has a gender, and everything agreeing with it follows.",
    explanation:
      "Nouns ending in -o are usually masculine (el libro) and -a usually feminine (la casa). Learn the article with the noun from day one. Adjectives agree in gender and number: un libro nuevo, una casa nueva. Watch the -ista words: el/la estudiante depends on the person.",
    examples: [
      { target: "el agua fría", meaning: "the cold water (feminine noun with el for stress)" },
      { target: "las casas nuevas", meaning: "the new houses" },
      { target: "un problema difícil", meaning: "a difficult problem (masculine, Greek root)" },
    ],
    mistakes: [
      { wrong: "la problema", right: "el problema", note: "Words from Greek ending in -ma are masculine." },
      { wrong: "una casa nuevo", right: "una casa nueva", note: "Adjectives must agree." },
    ],
  },
  {
    languageCode: "en",
    title: "Present perfect vs past simple",
    level: "B1",
    summary: "Connecting past to present, or closing it off entirely.",
    explanation:
      "Use present perfect for life experience and unfinished time (I have lived in Lisbon). Use past simple for finished, dated events (I lived in Lisbon in 2019). If the time is finished — yesterday, last week, in 2020 — choose past simple. Watch for signal words: ever, never, just, yet → present perfect; ago, last, yesterday → past simple.",
    examples: [
      { target: "I have finished the report.", meaning: "The result matters now." },
      { target: "I finished the report at 6pm.", meaning: "A finished moment." },
      { target: "Have you ever been to Osaka?", meaning: "Life experience." },
    ],
    mistakes: [
      { wrong: "I have seen him yesterday.", right: "I saw him yesterday.", note: "Finished time needs past simple." },
      { wrong: "Did you ever eat sushi?", right: "Have you ever eaten sushi?", note: "Experience uses present perfect." },
    ],
  },
  {
    languageCode: "en",
    title: "Articles: a, the, or nothing",
    level: "A2",
    summary: "Articles carry meaning — think new versus known, general versus specific.",
    explanation:
      "First mention usually takes a/an (a café); once both speakers know which one, switch to the (the café). Use no article for general plurals and abstractions (I love languages). Unique things take the (the sun). Jobs take a/an (she is a designer).",
    examples: [
      { target: "I found a café. The café was quiet.", meaning: "New, then known." },
      { target: "She is an engineer.", meaning: "Profession needs an article." },
      { target: "I love classical music.", meaning: "General idea, no article." },
    ],
    mistakes: [
      { wrong: "She is engineer.", right: "She is an engineer.", note: "Jobs need an article." },
      { wrong: "The life is beautiful.", right: "Life is beautiful.", note: "Abstractions stay bare." },
    ],
  },
  {
    languageCode: "en",
    title: "Conditionals without the headache",
    level: "B2",
    summary: "Four patterns cover almost every “if” you will ever need.",
    explanation:
      "Zero: If + present, present (general truth). First: If + present, will (real future). Second: If + past, would (unreal present). Third: If + had + past participle, would have (regret about the past). Mixed conditionals follow the same logic — choose based on whether the condition is real, imagined or impossible.",
    examples: [
      { target: "If it rains, we stay in.", meaning: "Zero conditional." },
      { target: "If I had more time, I would read more.", meaning: "Second conditional." },
      { target: "If I had known, I would have called.", meaning: "Third conditional." },
    ],
    mistakes: [
      { wrong: "If I will see her, I will tell her.", right: "If I see her, I will tell her.", note: "No will in the if-clause." },
    ],
  },
  {
    languageCode: "fr",
    title: "Passé composé: choosing the auxiliary",
    level: "A2",
    summary: "Most verbs take avoir; movement verbs take être and agree.",
    explanation:
      "The passé composé is the everyday past. Use avoir + past participle for most verbs (j'ai mangé). Use être for a small set of movement and state verbs (aller, venir, arriver, partir, rester, naître, mourir, entrer, sortir, tomber, monter, descendre, retourner) and make the participle agree with the subject (elle est allée).",
    examples: [
      { target: "J'ai réservé une chambre.", meaning: "I booked a room." },
      { target: "Elle est arrivée hier.", meaning: "She arrived yesterday. (agreement)" },
      { target: "Nous sommes restés au café.", meaning: "We stayed at the café." },
    ],
    mistakes: [
      { wrong: "Elle a arrivé.", right: "Elle est arrivée.", note: "arriver takes être." },
      { wrong: "Nous avons allés.", right: "Nous sommes allés.", note: "aller takes être." },
    ],
  },
  {
    languageCode: "fr",
    title: "Noun gender: patterns that help",
    level: "A1",
    summary: "There are patterns — and they are worth learning deliberately.",
    explanation:
      "Endings in -tion, -té, -ette, -ance, -ie are usually feminine. Endings in -age, -ment, -eau, -isme, -oir are usually masculine. Always memorise the article with the noun, and use un/une as part of your flashcard card front.",
    examples: [
      { target: "la formation", meaning: "the training (-tion → feminine)" },
      { target: "le voyage", meaning: "the trip (-age → masculine)" },
      { target: "une question importante", meaning: "an important question" },
    ],
    mistakes: [
      { wrong: "le situation", right: "la situation", note: "-tion is feminine." },
    ],
  },
  {
    languageCode: "de",
    title: "German cases: who does what to whom",
    level: "B1",
    summary: "Nominative, accusative, dative, genitive — roles, not genders.",
    explanation:
      "The case shows the noun's job in the sentence. Nominative: subject. Accusative: direct object. Dative: indirect object (and after certain prepositions). Genitive: possession. Learn the article table first: der/die/das → den/die/das (acc.) → dem/der/dem (dat.).",
    examples: [
      { target: "Der Mann liest das Buch.", meaning: "The man reads the book. (nom + acc)" },
      { target: "Ich gebe der Frau das Buch.", meaning: "I give the woman the book. (dat)" },
      { target: "Mit dem Zug fahren wir.", meaning: "We travel by train. (mit + dative)" },
    ],
    mistakes: [
      { wrong: "Ich sehe der Mann.", right: "Ich sehe den Mann.", note: "Direct object takes accusative." },
      { wrong: "Ich helfe das Kind.", right: "Ich helfe dem Kind.", note: "helfen takes dative." },
    ],
  },
  {
    languageCode: "de",
    title: "Verb-second word order",
    level: "A2",
    summary: "The conjugated verb sits in position two — even if the subject moves.",
    explanation:
      "German main clauses keep the verb second. If a time expression starts the sentence, the subject moves behind the verb: Heute gehe ich einkaufen (today go I shopping). In subordinate clauses, the verb moves to the end: Ich weiß, dass du heute kommst.",
    examples: [
      { target: "Heute lerne ich Deutsch.", meaning: "Today I learn German." },
      { target: "Ich weiß, dass du kommst.", meaning: "I know that you are coming." },
      { target: "Am Montag habe ich Zeit.", meaning: "On Monday I have time." },
    ],
    mistakes: [
      { wrong: "Heute ich lerne Deutsch.", right: "Heute lerne ich Deutsch.", note: "Verb stays in position two." },
    ],
  },
  {
    languageCode: "ja",
    title: "は vs が: the subject question",
    level: "A2",
    summary: "は marks topic, が marks subject — context decides.",
    explanation:
      "は (wa) introduces what you are talking about: 私は学生です (as for me, I am a student). が focuses on the new information: 誰が来ましたか (who came?) — 田中さんが来ました. When introducing new information, choose が; when making a comment about a known topic, choose は.",
    examples: [
      { target: "私はコーヒーが好きです。", meaning: "I like coffee. (topic は, object が)" },
      { target: "猫がいます。", meaning: "There is a cat." },
      { target: "今日は暑いです。", meaning: "Today it is hot." },
    ],
    mistakes: [
      { wrong: "私が学生です。", right: "私は学生です。", note: "Self-introduction uses topic は." },
    ],
  },
  {
    languageCode: "ar",
    title: "Arabic roots and word patterns",
    level: "A2",
    summary: "Most words grow from three-letter roots — learn the pattern, unlock a family.",
    explanation:
      "Roots like ك-ت-ب (write) generate كِتاب (book), كاتِب (writer), مَكتَب (desk) and كَتَبَ (he wrote). Learning one root gives you a cluster of words, so record new vocabulary by root as well as by topic.",
    examples: [
      { target: "كَتَبَ", meaning: "he wrote" },
      { target: "كِتاب", meaning: "book" },
      { target: "مَكتَب", meaning: "office / desk" },
    ],
    mistakes: [
      { wrong: "Reading right to left is optional", right: "Always write right to left", note: "Direction is structural, not stylistic." },
    ],
  },
  {
    languageCode: "ar",
    title: "Sun and moon letters",
    level: "B1",
    summary: "The definite article changes pronunciation with sun letters.",
    explanation:
      "ال is written the same everywhere, but with sun letters (ت ث د ذ ر ز س ش ص ض ط ظ ل ن) the ل is not pronounced and the next consonant doubles. With moon letters, the ل is pronounced clearly.",
    examples: [
      { target: "الشمس", meaning: "the sun (ash-shams, ل silent)" },
      { target: "القمر", meaning: "the moon (al-qamar, ل pronounced)" },
    ],
    mistakes: [
      { wrong: "al-shams", right: "ash-shams", note: "Sun letters assimilate the ل." },
    ],
  },
  {
    languageCode: "it",
    title: "Passato prossimo with avere and essere",
    level: "A2",
    summary: "Same system as French — different verb list.",
    explanation:
      "Most verbs use avere + participle. Movement and reflexive verbs use essere, and the participle agrees: sono andato/a. Irregular participles are common: fatto, visto, scritto, preso, detto.",
    examples: [
      { target: "Ho prenotato un tavolo.", meaning: "I booked a table." },
      { target: "Siamo andati al mare.", meaning: "We went to the sea." },
    ],
    mistakes: [
      { wrong: "Ho andato.", right: "Sono andato.", note: "andare takes essere." },
    ],
  },
  {
    languageCode: "pt",
    title: "Ser, estar and ficar",
    level: "A2",
    summary: "Three verbs, three jobs — with a very Portuguese rhythm.",
    explanation:
      "Ser covers identity and permanent traits, estar covers temporary states and location, and ficar covers staying and becoming. In Brazilian speech, ficar is used constantly for location and states.",
    examples: [
      { target: "Sou brasileiro.", meaning: "I am Brazilian." },
      { target: "Estou cansado hoje.", meaning: "I am tired today." },
      { target: "Fico em casa à noite.", meaning: "I stay home in the evening." },
    ],
    mistakes: [
      { wrong: "Estou brasileiro.", right: "Sou brasileiro.", note: "Identity uses ser." },
    ],
  },
  {
    languageCode: "ko",
    title: "Politeness levels in one page",
    level: "A1",
    summary: "Korean encodes relationship in the verb ending.",
    explanation:
      "The 해요 form is your safe everyday register: 가요 (go), 먹어요 (eat), 해요 (do). For formal settings use 합니다. Only use 반말 with close friends of the same age or younger. Start with 해요 everywhere — nobody is offended by being slightly too polite.",
    examples: [
      { target: "물을 마셔요.", meaning: "I drink water. (polite everyday)" },
      { target: "감사합니다.", meaning: "Thank you. (formal)" },
      { target: "어디에 가요?", meaning: "Where are you going?" },
    ],
    mistakes: [
      { wrong: "저는 학생이야.", right: "저는 학생이에요.", note: "Use polite endings with new people." },
    ],
  },
  {
    languageCode: "zh",
    title: "Mandarin tones that change meaning",
    level: "A1",
    summary: "The same syllable with four tones is four different words.",
    explanation:
      "mā (mother, tone 1), má (hemp, tone 2), mǎ (horse, tone 3), mà (scold, tone 4). Train tones in pairs and record yourself. Tone changes in context: 不 (bù) becomes bú before a fourth tone, and 一 (yī) shifts too.",
    examples: [
      { target: "妈妈", meaning: "māma — mother" },
      { target: "你好", meaning: "nǐ hǎo — hello (two third tones: ní hǎo)" },
      { target: "不是", meaning: "bú shì — is not" },
    ],
    mistakes: [
      { wrong: "Flat tones", right: "Contrast the pitch contour", note: "Tone is meaning, not decoration." },
    ],
  },
];

/* ------------------------------ scenarios ------------------------------ */

export type ScenarioSeed = {
  slug: string;
  title: string;
  description: string;
  level: string;
  personaCode: string;
  setting: string;
  goal: string;
  openingLine: string;
  turns: string[];
  vocabFocus: string[];
  phrases: { target: string; meaning: string }[];
};

export const scenarioSeeds: ScenarioSeed[] = [
  {
    slug: "ordering-food",
    title: "Ordering at a café",
    description: "Order a drink and a snack, ask about prices and handle a small change of plan.",
    level: "A1",
    personaCode: "adam",
    setting: "A quiet neighbourhood café at 10am.",
    goal: "Order politely, ask for the price and confirm the order.",
    openingLine: "Welcome in! What can I get started for you today?",
    turns: [
      "Lovely choice. Would you like that hot or iced?",
      "Perfect. Anything to eat with that — we have fresh pastries today.",
      "Great, that comes to about the price of a coffee and a pastry. How would you like to pay?",
      "All set! Take a seat and I'll bring it over in a moment.",
      "Here you go — enjoy! Let me know if you need anything else.",
    ],
    vocabFocus: ["coffee", "please", "bread", "water", "how much"],
    phrases: [
      { target: "I'd like a coffee, please.", meaning: "A polite order." },
      { target: "How much is it?", meaning: "Ask for the price." },
      { target: "Could I have some water too?", meaning: "Add a second request." },
    ],
  },
  {
    slug: "airport-checkin",
    title: "Airport check-in",
    description: "Check in for a flight, choose a seat and ask about your bag.",
    level: "A2",
    personaCode: "maya",
    setting: "Airline check-in desk, 90 minutes before departure.",
    goal: "Check in, request a seat and understand the gate information.",
    openingLine: "Good morning! May I see your passport and booking reference?",
    turns: [
      "Thank you. Would you prefer a window or an aisle seat?",
      "Your bag is within the limit. Are you checking any other luggage?",
      "Your gate is B12 and boarding starts at 10:25. The security queue is about ten minutes today.",
      "One more thing — would you like to add your frequent flyer number?",
      "All done. Have a pleasant flight!",
    ],
    vocabFocus: ["airport", "ticket", "suitcase", "left", "right"],
    phrases: [
      { target: "Here is my passport.", meaning: "Handing over documents." },
      { target: "Could I have an aisle seat?", meaning: "Seat request." },
      { target: "What time is boarding?", meaning: "Ask about boarding." },
    ],
  },
  {
    slug: "hotel-checkin",
    title: "Hotel check-in",
    description: "Confirm a reservation, ask about breakfast and fix a room issue politely.",
    level: "A2",
    personaCode: "maya",
    setting: "Boutique hotel lobby in the early evening.",
    goal: "Check in, ask about facilities and resolve a noisy room.",
    openingLine: "Good evening, welcome to the hotel. Do you have a reservation with us?",
    turns: [
      "Found it — a quiet double for two nights. May I see some identification?",
      "Breakfast is served from 7 to 10:30 on the ground floor. The lift is just behind you.",
      "I'm sorry to hear the room is noisy. I can move you to the courtyard side if you prefer.",
      "I've moved you to room 214. Everything is ready now.",
      "Enjoy your stay — please ring reception if you need anything.",
    ],
    vocabFocus: ["hotel", "time", "please", "thank you"],
    phrases: [
      { target: "I have a reservation under my name.", meaning: "Confirming a booking." },
      { target: "What time is breakfast?", meaning: "Asking about facilities." },
      { target: "Could I change rooms, please?", meaning: "Polite problem-solving." },
    ],
  },
  {
    slug: "shopping",
    title: "Shopping for clothes",
    description: "Ask for a size, compare options and handle a return.",
    level: "A1",
    personaCode: "sofia",
    setting: "A bright clothing store on a Saturday afternoon.",
    goal: "Ask for sizes and colours, then complete the purchase.",
    openingLine: "Hi there! Let me know if you'd like a hand finding a size.",
    turns: [
      "Of course — what size are you looking for?",
      "We have it in ivory and in deep navy. Would you like to try both on?",
      "The fitting rooms are at the back, on the right.",
      "That one suits you. Would you like to keep the tags on in case?",
      "Wonderful. Would you like a bag, or shall I leave the tags off?",
    ],
    vocabFocus: ["left", "right", "money", "please"],
    phrases: [
      { target: "Do you have this in a medium?", meaning: "Asking for a size." },
      { target: "How much is this?", meaning: "Asking the price." },
      { target: "I'll take it, thank you.", meaning: "Completing the purchase." },
    ],
  },
  {
    slug: "job-interview",
    title: "Job interview",
    description: "Introduce yourself, answer a behavioural question and ask a strong closing question.",
    level: "B1",
    personaCode: "nora",
    setting: "A video interview with a hiring manager.",
    goal: "Deliver a structured STAR answer and ask one thoughtful question.",
    openingLine: "Thanks for making time today. Could you start by telling me a little about yourself?",
    turns: [
      "That's helpful. Could you walk me through a project you led recently?",
      "What was the measurable result, and what would you do differently?",
      "Tell me about a time you disagreed with a colleague. How did you handle it?",
      "Good. What questions do you have for me about the role?",
      "That's a great question. We'll be in touch by the end of the week.",
    ],
    vocabFocus: ["work", "ownership", "impact", "team"],
    phrases: [
      { target: "In my last role, I took ownership of...", meaning: "Show accountability." },
      { target: "As a result, we reduced the delay by 20 percent.", meaning: "State measurable impact." },
      { target: "Could you tell me about the team I'd join?", meaning: "Strong closing question." },
    ],
  },
  {
    slug: "business-meeting",
    title: "Business meeting",
    description: "Open a meeting, move the agenda and summarise action items.",
    level: "B1",
    personaCode: "adam",
    setting: "A 30-minute team stand-up on video.",
    goal: "Contribute one idea and confirm the next steps.",
    openingLine: "Let's get started — we have thirty minutes and three agenda items.",
    turns: [
      "First item: the launch date. Are we still confident about the 14th?",
      "Thanks. Any risks we should flag now rather than later?",
      "Good point. How much time would that add to the timeline?",
      "Let's agree on owners for each action item before we close.",
      "Perfect — I'll send the summary and we'll review on Thursday.",
    ],
    vocabFocus: ["work", "timeline", "team", "time"],
    phrases: [
      { target: "Could we circle back to that after the second item?", meaning: "Defer a topic politely." },
      { target: "I'd flag one risk on the timeline.", meaning: "Raise a concern." },
      { target: "Just to summarise the action items...", meaning: "Close a meeting." },
    ],
  },
  {
    slug: "daily-small-talk",
    title: "Daily small talk",
    description: "Warm up a conversation with a neighbour and close it naturally.",
    level: "A1",
    personaCode: "maya",
    setting: "Outside a building on a rainy Tuesday morning.",
    goal: "Greet, comment on the weather and exit gracefully.",
    openingLine: "Morning! Weren't expecting this rain, were you?",
    turns: [
      "Tell me about it. Did you manage to get out at the weekend?",
      "That sounds lovely. How did you find the journey?",
      "Ha, same here. I'm trying to walk more this month.",
      "Right, I'd better run — I've got a call at nine.",
      "See you soon! Take care in this weather.",
    ],
    vocabFocus: ["good morning", "family", "time", "weather"],
    phrases: [
      { target: "Good morning! How are you today?", meaning: "Warm opener." },
      { target: "That sounds lovely.", meaning: "Show interest." },
      { target: "I'd better get going, but it was great to see you.", meaning: "Warm exit." },
    ],
  },
  {
    slug: "asking-directions",
    title: "Asking directions",
    description: "Find a station, repeat the instructions and thank your helper.",
    level: "A1",
    personaCode: "sofia",
    setting: "A busy street corner near a city station.",
    goal: "Ask for the station, confirm the route and arrive.",
    openingLine: "You look a little lost — can I help you with something?",
    turns: [
      "Yes, the station is about five minutes from here. Go straight, then take the second left.",
      "Exactly. You'll see a pharmacy on your right and the entrance is just past it.",
      "No problem. Do you want me to repeat the directions?",
      "You're welcome. Trains to the airport leave every twenty minutes.",
      "Enjoy your trip!",
    ],
    vocabFocus: ["street", "left", "right", "train", "airport"],
    phrases: [
      { target: "Excuse me, where is the station?", meaning: "Opening a request." },
      { target: "Could you say that again, please?", meaning: "Ask for repetition." },
      { target: "Thank you very much for your help.", meaning: "Close warmly." },
    ],
  },
];

/* ----------------------------- achievements ---------------------------- */

export const achievementSeeds = [
  { code: "first_light", title: "First Light", description: "Complete your very first MOVA lesson.", category: "progress", characterCode: "maya", xpReward: 20, threshold: 1, metric: "lessons", sortOrder: 1 },
  { code: "momentum", title: "Momentum", description: "Complete five lessons.", category: "progress", characterCode: "maya", xpReward: 40, threshold: 5, metric: "lessons", sortOrder: 2 },
  { code: "deep_learner", title: "Deep Learner", description: "Complete twenty lessons.", category: "progress", characterCode: "nora", xpReward: 100, threshold: 20, metric: "lessons", sortOrder: 3 },
  { code: "spark_three", title: "Three-Day Spark", description: "Practise three days in a row.", category: "streak", characterCode: "leo", xpReward: 30, threshold: 3, metric: "streak", sortOrder: 4 },
  { code: "week_of_fire", title: "Week of Fire", description: "Reach a seven-day streak.", category: "streak", characterCode: "leo", xpReward: 80, threshold: 7, metric: "streak", sortOrder: 5 },
  { code: "xp_500", title: "500 XP Club", description: "Earn 500 lifetime XP.", category: "xp", characterCode: "leo", xpReward: 50, threshold: 500, metric: "xp", sortOrder: 6 },
  { code: "xp_2000", title: "Two Thousand", description: "Earn 2,000 lifetime XP.", category: "xp", characterCode: "leo", xpReward: 150, threshold: 2000, metric: "xp", sortOrder: 7 },
  { code: "word_collector", title: "Word Collector", description: "Save ten words to your vocabulary library.", category: "vocabulary", characterCode: "nora", xpReward: 30, threshold: 10, metric: "words", sortOrder: 8 },
  { code: "lexicon_architect", title: "Lexicon Architect", description: "Save fifty words to your library.", category: "vocabulary", characterCode: "nora", xpReward: 90, threshold: 50, metric: "words", sortOrder: 9 },
  { code: "open_mic", title: "Open Mic", description: "Complete your first AI conversation practice.", category: "speaking", characterCode: "adam", xpReward: 40, threshold: 1, metric: "conversations", sortOrder: 10 },
  { code: "challenge_accepted", title: "Challenge Accepted", description: "Finish a daily challenge.", category: "challenge", characterCode: "leo", xpReward: 30, threshold: 1, metric: "challenges", sortOrder: 11 },
  { code: "flawless", title: "Flawless", description: "Complete a lesson with a perfect score.", category: "mastery", characterCode: "sofia", xpReward: 60, threshold: 1, metric: "perfect", sortOrder: 12 },
];

/* --------------------------- pronunciation ---------------------------- */

export const drillSeeds: {
  languageCode: string;
  phrase: string;
  meaning: string;
  phonetic: string;
  tip: string;
  level: string;
  focus: string;
}[] = [
  { languageCode: "es", phrase: "Buenos días, ¿cómo estás?", meaning: "Good morning, how are you?", phonetic: "BWEH-nos DEE-as, KOH-mo es-TAS", tip: "Keep the vowels short and pure — no glide at the end.", level: "A1", focus: "vowels" },
  { languageCode: "es", phrase: "Me gustaría un café, por favor.", meaning: "I would like a coffee, please.", phonetic: "meh goos-tah-REE-ah oon kah-FEH", tip: "Soften the d in “días” until it almost disappears between vowels.", level: "A2", focus: "consonants" },
  { languageCode: "es", phrase: "La estación está a la derecha.", meaning: "The station is on the right.", phonetic: "lah es-tah-SYON es-TAH ah lah deh-REH-chah", tip: "Stress the last syllable in “estación”.", level: "A2", focus: "stress" },
  { languageCode: "fr", phrase: "Bonjour, comment allez-vous ?", meaning: "Hello, how are you?", phonetic: "bon-ZHOOR, ko-MAHN tah-lay VOO", tip: "Link the final consonant of “comment” to “allez”.", level: "A1", focus: "liaison" },
  { languageCode: "fr", phrase: "Je voudrais un café, s'il vous plaît.", meaning: "I would like a coffee, please.", phonetic: "zhuh voo-DREH uhn kah-FEH, seel voo PLEH", tip: "The “r” is soft and comes from the back of the throat.", level: "A1", focus: "rhythm" },
  { languageCode: "de", phrase: "Guten Morgen, wie geht es Ihnen?", meaning: "Good morning, how are you?", phonetic: "GOO-ten MOR-gen, vee GAYT es EE-nen", tip: "Keep the final -en light; don't overstress it.", level: "A1", focus: "consonants" },
  { languageCode: "de", phrase: "Ich hätte gern eine Fahrkarte.", meaning: "I would like a ticket.", phonetic: "ikh HET-eh gern EYE-neh FAHR-kar-teh", tip: "The “ch” after i is a soft hiss, not a hard k.", level: "A2", focus: "ch sound" },
  { languageCode: "it", phrase: "Buongiorno, come stai?", meaning: "Good morning, how are you?", phonetic: "bwon-JOR-no, KO-meh STAI", tip: "Double consonants are held longer: “giorno” has a long n.", level: "A1", focus: "double consonants" },
  { languageCode: "it", phrase: "Vorrei un biglietto per favore.", meaning: "I would like a ticket, please.", phonetic: "vor-RAY oon bee-LYET-to per fa-VO-reh", tip: "Roll the r gently and keep the gl in “biglietto” smooth.", level: "A2", focus: "gli" },
  { languageCode: "pt", phrase: "Bom dia, como está?", meaning: "Good morning, how are you?", phonetic: "bohn DEE-ah, KOH-moo es-TAH", tip: "Final o sounds like “oo” in European Portuguese.", level: "A1", focus: "vowels" },
  { languageCode: "ja", phrase: "すみません、駅はどこですか。", meaning: "Excuse me, where is the station?", phonetic: "su-mi-ma-sen, eki wa doko desu ka", tip: "Keep pitch fairly flat and end the question with a rising “ka”.", level: "A1", focus: "pitch" },
  { languageCode: "ja", phrase: "コーヒーをお願いします。", meaning: "A coffee, please.", phonetic: "kō-hī o o-ne-gai-shi-mas", tip: "Lengthen the “ō” and keep both halves equal.", level: "A1", focus: "long vowels" },
  { languageCode: "ko", phrase: "안녕하세요, 반갑습니다.", meaning: "Hello, nice to meet you.", phonetic: "an-nyeong-ha-se-yo, ban-gap-seum-ni-da", tip: "Let the final consonants land softly, without releasing air.", level: "A1", focus: "finals" },
  { languageCode: "zh", phrase: "请给我一杯咖啡。", meaning: "Please give me a coffee.", phonetic: "qǐng gěi wǒ yì bēi kā fēi", tip: "Third tone dips first: qǐng and gěi need that fall-rise.", level: "A1", focus: "tones" },
  { languageCode: "zh", phrase: "请问，火车站在哪里？", meaning: "Excuse me, where is the train station?", phonetic: "qǐng wèn, huǒ chē zhàn zài nǎ lǐ", tip: "Keep the four tones distinct; don't let them flatten.", level: "A2", focus: "tones" },
  { languageCode: "ar", phrase: "مرحبا، كيف حالك؟", meaning: "Hello, how are you?", phonetic: "marhaban, kayfa haluk?", tip: "The ح is a breathy h from the throat, not an English h.", level: "A1", focus: "pharyngeals" },
  { languageCode: "ar", phrase: "أريد قهوة من فضلك.", meaning: "I would like a coffee, please.", phonetic: "ureed qahwa min fadlik", tip: "Lengthen the long ā in “qahwa” and keep the ق deep.", level: "A2", focus: "long vowels" },
  { languageCode: "en", phrase: "Could I have a glass of water?", meaning: "Polite request in a café.", phonetic: "kuud ai hav uh glahs uv WAW-ter", tip: "Link “glass of” smoothly — glah-suv.", level: "A2", focus: "connected speech" },
  { languageCode: "en", phrase: "I'd like to check in, please.", meaning: "Starting a hotel check-in.", phonetic: "ide lyke tuh chek IN, pleez", tip: "Reduce “to” to “tuh” and stress “in”.", level: "A2", focus: "stress" },
  { languageCode: "en", phrase: "Thank you very much for your help.", meaning: "Warm closing line.", phonetic: "THANK yoo VEH-ree much fer yer HELP", tip: "Put the th tongue lightly between your teeth, no “t”.", level: "A1", focus: "th sound" },
];

/* -------------------------------- plans -------------------------------- */

export const planSeeds = [
  {
    code: "free",
    name: "MOVA Free",
    description: "Every lesson, every language, every tool. MOVA is free while we grow.",
    priceCents: 0,
    isFree: true,
    isAvailable: true,
    features: [
      "All 36+ programs and full curriculum",
      "AI Tutor with conversation history",
      "Conversation practice, pronunciation and listening studios",
      "Vocabulary library, grammar library and spaced review",
      "Gamification, leaderboards and certificates",
      "No lesson limits and no paywalls",
    ],
    sortOrder: 1,
  },
  {
    code: "premium_preview",
    name: "Premium (planned)",
    description:
      "Architecture reserved for future premium services: managed voice minutes and priority AI models. Not available and not for sale.",
    priceCents: 0,
    isFree: false,
    isAvailable: false,
    features: [
      "Reserved database tables and entitlement checks",
      "No payment flow is implemented",
      "Core learning will always remain free",
    ],
    sortOrder: 2,
  },
];

export type CatalogEntry = {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: string;
  languageCode: string;
  durationWeeks: number;
  description: string;
  topic?: Topic;
  specialty?: SpecialtyConfig;
};

export function describeCatalog(meta: LanguageMeta[], packs: Record<string, Topic[]>, specialties: SpecialtyConfig[]) {
  const entries: { title: string; level: string; languageCode: string; category: string }[] = [];
  generalProgramLanguages.forEach((code) => {
    const m = meta.find((l) => l.code === code);
    if (m && packs[code]) entries.push({ title: `${m.name} Complete: Foundations`, level: "A1", languageCode: code, category: "general" });
  });
  specialties.forEach((s) => entries.push({ title: s.title, level: s.level, languageCode: s.languageCode, category: s.category }));
  return entries;
}
