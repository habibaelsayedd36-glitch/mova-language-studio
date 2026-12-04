export type CharacterCode = "maya" | "adam" | "nora" | "leo" | "sofia";

export type Character = {
  code: CharacterCode;
  name: string;
  role: string;
  oneLiner: string;
  bio: string;
  traits: string[];
  teachingStyle: string;
  bestFor: string[];
  quote: string;
  image: string;
  accent: string;
  accentSoft: string;
  silhouette: string;
  materials: string;
  concept: { palette: string[]; notes: string[] };
};

export const characters: Character[] = [
  {
    code: "maya",
    name: "Maya",
    role: "Learning Guide",
    oneLiner: "Turns a big goal into today's fifteen minutes.",
    bio: "Maya is the calm centre of MOVA. She remembers where you stopped, notices when a week has been heavy, and always has a smaller next step ready. Her teaching instinct is encouragement without empty praise.",
    traits: ["Warm", "Intelligent", "Encouraging"],
    teachingStyle: "Frames each lesson around one useful situation, then checks understanding with gentle retrieval.",
    bestFor: ["Daily lessons", "Onboarding", "Programme planning"],
    quote: "You do not need more motivation. You need a smaller first step.",
    image: "/characters/maya.svg",
    accent: "#7d6bd0",
    accentSoft: "#eae4fa",
    silhouette: "Soft-shouldered blazer over a coral turtleneck; hair gathered low with a visible curl line.",
    materials: "Brushed wool, fine cotton ribbing, small matte-gold earrings.",
    concept: {
      palette: ["Lavender #7D6BD0", "Coral #E4654F", "Ivory #FBF7F1"],
      notes: ["Expression range: encouraging → thoughtful → quietly proud", "Camera: three-quarter, soft rim light", "Avoid: exaggerated cartoon eyes"],
    },
  },
  {
    code: "adam",
    name: "Adam",
    role: "Conversation Partner",
    oneLiner: "Makes speaking feel like the easiest part of your day.",
    bio: "Adam runs the roleplays. He is socially confident without being slick, keeps turns short, and always leaves room for you to answer. He is the voice that helps you stop rehearsing and start replying.",
    traits: ["Confident", "Social", "Natural"],
    teachingStyle: "Short partner turns, one clear goal, feedback after the exchange rather than during it.",
    bestFor: ["Conversation practice", "Business English", "Travel situations"],
    quote: "Perfect grammar can wait. The conversation is happening now.",
    image: "/characters/adam.svg",
    accent: "#1c8a7e",
    accentSoft: "#d3ebe6",
    silhouette: "Open collar with a powder-blue overshirt, sleeves rolled once, watch on the left wrist.",
    materials: "Washed cotton, soft twill, brushed steel watch.",
    concept: {
      palette: ["Teal #1C8A7E", "Powder #D8E9F4", "Ivory #FBF7F1"],
      notes: ["Expression range: attentive → amused → focused", "Camera: relaxed three-quarter stance", "Signature: one hand mid-gesture"],
    },
  },
  {
    code: "nora",
    name: "Nora",
    role: "Grammar Specialist",
    oneLiner: "Explains the rule once, and it finally stays.",
    bio: "Nora is the reason structures stop feeling arbitrary. She thinks in patterns, teaches with contrasts and always gives the smallest useful rule first. Her explanations are precise but never cold.",
    traits: ["Intelligent", "Patient", "Analytical"],
    teachingStyle: "Contrast pairs, one rule at a time, then immediate production.",
    bestFor: ["Grammar library", "Error clinics", "Exam preparation"],
    quote: "A rule you can explain in one sentence is a rule you can actually use.",
    image: "/characters/nora.svg",
    accent: "#16203b",
    accentSoft: "#dde2ef",
    silhouette: "Deep-navy turtleneck, thin ivory cardigan, blunt fringe, tortoiseshell glasses.",
    materials: "Fine merino, matte acetate, paper and linen notebook.",
    concept: {
      palette: ["Navy #16203B", "Lavender #7D6BD0", "Cream #F3ECDF"],
      notes: ["Expression range: patient → precise → gently pleased", "Prop: slim notebook held low", "Avoid: stern teacher cliché"],
    },
  },
  {
    code: "leo",
    name: "Leo",
    role: "Challenge Host",
    oneLiner: "Makes the last five minutes the most fun.",
    bio: "Leo hosts timed challenges, streaks and leaderboard energy. He is playful, but the humour never undercuts the learning: every challenge is designed to expose retrieval, not to trick you.",
    traits: ["Energetic", "Playful", "Competitive"],
    teachingStyle: "Short time boxes, clear scoring, celebratory feedback with a next target.",
    bestFor: ["Daily challenges", "Assessment", "Milestones"],
    quote: "Speed is not the goal. Speed just shows you what is already automatic.",
    image: "/characters/leo.svg",
    accent: "#e4654f",
    accentSoft: "#fbdcd4",
    silhouette: "Coral bomber, cream tee, headphones resting around the neck.",
    materials: "Technical nylon, ribbed cotton, matte plastic headphones.",
    concept: {
      palette: ["Coral #E4654F", "Ivory #FBF7F1", "Teal #1C8A7E"],
      notes: ["Expression range: competitive grin → focused → proud", "Camera: dynamic three-quarter mid-gesture", "Energy stays premium, never shouty"],
    },
  },
  {
    code: "sofia",
    name: "Sofia",
    role: "Pronunciation Coach",
    oneLiner: "Teaches your mouth what the recording actually does.",
    bio: "Sofia works on rhythm, stress and the small physical moves that make an accent understandable. She listens for the one change that matters most and never overwhelms with a list of ten.",
    traits: ["Calm", "Elegant", "Expressive"],
    teachingStyle: "Model → shadow → record → compare. One sound focus per session.",
    bestFor: ["Pronunciation studio", "Listening", "Shadowing"],
    quote: "Slow is not careful. Slow is how you find the shape of the sound.",
    image: "/characters/sofia.svg",
    accent: "#1c8a7e",
    accentSoft: "#d3ebe6",
    silhouette: "Silk teal blouse under a draped cream blazer, long wavy hair over one shoulder.",
    materials: "Silk, soft wool drape, pearl earrings.",
    concept: {
      palette: ["Teal #1C8A7E", "Cream #F3ECDF", "Lavender #7D6BD0"],
      notes: ["Expression range: serene → listening → delighted", "Signature: slight head tilt while listening", "No microphone prop cliché"],
    },
  },
];

export function characterByCode(code?: string | null): Character {
  return characters.find((character) => character.code === code) ?? characters[0];
}
