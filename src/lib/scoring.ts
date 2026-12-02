export function points(correct: boolean, streakIncludingAnswer: number, questionNumber: number): number {
  if (!correct) return 0;
  const bonus = Math.min(100, Math.max(0, streakIncludingAnswer - 1) * 20);
  return (100 + bonus) * (questionNumber === 10 ? 2 : 1);
}

export function scoreRound(answers: readonly boolean[]): number {
  let streak = 0;
  return answers.reduce((score, correct, i) => {
    streak = correct ? streak + 1 : 0;
    return score + points(correct, streak, i + 1);
  }, 0);
}

export function rank(correct: number) {
  if (correct < 4) return { lake: 'Useless Lake', ja: '役立たず' };
  if (correct < 6) return { lake: 'Odd Lake', ja: '変な人' };
  if (correct < 8) return { lake: 'Okay Lake', ja: 'まあまあ' };
  if (correct < 10) return { lake: 'Eureka Lake', ja: 'ひらめき' };
  return { lake: 'Pekwachnamaykoskwaskwaypinwanik Lake', ja: '伝説' };
}
