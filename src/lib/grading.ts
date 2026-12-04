import type { Exercise, ExercisePayload } from "@/db/schema";

export type SubmittedAnswer = { exerciseId: number; response: unknown };

export type GradedAnswer = {
  exerciseId: number;
  type: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  points: number;
  awarded: number;
};

export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿¡.,!?;:"'«»“”()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function responseText(response: unknown): string {
  if (typeof response === "string") return response;
  if (Array.isArray(response)) return response.join(" ");
  if (response && typeof response === "object") {
    const obj = response as Record<string, unknown>;
    if (typeof obj.text === "string") return obj.text;
    if (typeof obj.transcript === "string") return obj.transcript;
    if (typeof obj.value === "string") return obj.value;
    if (Array.isArray(obj.tokens)) return obj.tokens.join(" ");
  }
  return "";
}

export function correctAnswerLabel(exercise: Pick<Exercise, "type" | "payload">): string {
  const payload: ExercisePayload = exercise.payload ?? {};
  if (payload.answer) return payload.answer;
  if (payload.pairs?.length) {
    return payload.pairs.map((p) => `${p.left} → ${p.right}`).join(", ");
  }
  return "See explanation";
}

export function gradeExercise(exercise: Pick<Exercise, "id" | "type" | "payload" | "points" | "explanation">, response: unknown): GradedAnswer {
  const payload = (exercise.payload ?? {}) as ExercisePayload;
  const answer = payload.answer ?? "";
  const accepted = [answer, ...(payload.accepted ?? [])].filter(Boolean);
  const text = responseText(response);
  let isCorrect = false;

  switch (exercise.type) {
    case "multiple_choice":
    case "listening":
    case "audio_recognition":
    case "timed_challenge":
    case "reading_comprehension":
    case "grammar": {
      if (payload.options?.length) {
        isCorrect = normalize(text) === normalize(answer);
      } else {
        isCorrect = accepted.some((a) => normalize(a) === normalize(text));
      }
      break;
    }
    case "word_matching": {
      const obj = (response ?? {}) as Record<string, string>;
      const pairs = payload.pairs ?? [];
      isCorrect = pairs.length > 0 && pairs.every((pair) => normalize(obj[pair.left] ?? "") === normalize(pair.right));
      break;
    }
    case "sentence_building": {
      isCorrect = accepted.some((a) => normalize(a) === normalize(text));
      break;
    }
    case "vocabulary_flashcard": {
      const obj = (response ?? {}) as Record<string, unknown>;
      isCorrect = obj.knew === true;
      break;
    }
    case "pronunciation": {
      const obj = (response ?? {}) as Record<string, unknown>;
      if (typeof obj.transcript === "string" && obj.transcript.trim().length > 0) {
        const target = normalize(answer).split(" ").filter(Boolean);
        const said = new Set(normalize(obj.transcript).split(" ").filter(Boolean));
        const hits = target.filter((word) => said.has(word)).length;
        isCorrect = target.length > 0 ? hits / target.length >= 0.6 : false;
      } else {
        isCorrect = obj.selfScore === true;
      }
      break;
    }
    case "speaking":
    case "conversation_simulation": {
      const words = normalize(text).split(" ").filter(Boolean);
      isCorrect = words.length >= (payload.minWords ?? 5);
      break;
    }
    default: {
      isCorrect = accepted.some((a) => normalize(a) === normalize(text));
    }
  }

  return {
    exerciseId: exercise.id,
    type: exercise.type,
    isCorrect,
    correctAnswer: correctAnswerLabel(exercise),
    explanation: exercise.explanation ?? "",
    points: exercise.points,
    awarded: isCorrect ? exercise.points : 0,
  };
}

export function stripPunctuation(value: string): string {
  return value.replace(/[¿¡.,!?;:"'«»“”]/g, "").replace(/\s+/g, " ").trim();
}
