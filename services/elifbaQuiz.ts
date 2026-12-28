import { LETTERS, type Letter } from '@/data/elifba';

export interface QuizQuestion {
  answer: Letter;
  options: Letter[];
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Her harf bir kez sorulur; dört seçenek, biri doğru. */
export function makeQuiz(count: number, random: () => number): QuizQuestion[] {
  return shuffle(LETTERS, random)
    .slice(0, count)
    .map((answer) => ({
      answer,
      options: shuffle([answer, ...shuffle(LETTERS.filter((l) => l.id !== answer.id), random).slice(0, 3)], random),
    }));
}
