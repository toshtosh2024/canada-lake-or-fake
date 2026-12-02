import { rank } from './scoring';

export function shareText(answers: readonly boolean[], dailyNumber?: number): string {
  const correct = answers.filter(Boolean).length;
  const mode = dailyNumber === undefined ? 'フリープレイ' : 'デイリー#' + dailyNumber;
  return [
    'Lake or Fake? カナダ変な湖クイズ ' + mode,
    correct + '/10 ' + answers.map(result => result ? '🟩' : '🟥').join(''),
    '称号: ' + rank(correct).lake + '級',
    'https://toshtosh2024.github.io/canada-lake-or-fake/',
  ].join('\n');
}
