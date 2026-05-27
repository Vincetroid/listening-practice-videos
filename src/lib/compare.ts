export interface WordResult {
  word: string;
  status: 'correct' | 'close' | 'wrong' | 'missing';
}

export interface ComparisonResult {
  wordResults: WordResult[];
  score: number;
  total: number;
  correct: number;
  message: string;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[m][n];
}

export function compareTexts(userInput: string, expected: string): ComparisonResult {
  const userWords = normalize(userInput).split(' ').filter(Boolean);
  const expectedWords = normalize(expected).split(' ').filter(Boolean);

  const wordResults: WordResult[] = expectedWords.map((exp, i) => {
    const user = userWords[i];
    if (!user) return { word: exp, status: 'missing' };
    if (user === exp) return { word: exp, status: 'correct' };
    const dist = levenshtein(user, exp);
    const threshold = Math.max(1, Math.floor(exp.length * 0.3));
    if (dist <= threshold) return { word: exp, status: 'close' };
    return { word: exp, status: 'wrong' };
  });

  const correct = wordResults.filter(w => w.status === 'correct').length;
  const close = wordResults.filter(w => w.status === 'close').length;
  const total = expectedWords.length;
  const score = total > 0 ? Math.round(((correct + close * 0.5) / total) * 100) : 0;

  let message = '';
  if (score === 100) message = 'Perfect! Great listening!';
  else if (score >= 80) message = 'Almost perfect! A few small mistakes.';
  else if (score >= 60) message = 'Good effort! Keep practicing.';
  else if (score >= 40) message = 'Not bad, but there is room to improve.';
  else message = 'Keep trying! Listening takes practice.';

  return { wordResults, score, total, correct, message };
}
