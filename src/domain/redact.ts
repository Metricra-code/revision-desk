const PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "EMAIL"],
  [/(?<!\d)(?:\+886[-\s]?|0)9\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/g, "PHONE"],
  [/(?<!\d)0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}(?!\d)/g, "PHONE"],
  [/(?<![A-Za-z0-9])[A-Z][12]\d{8}(?!\d)/g, "ID"],
];

export interface Redaction {
  readonly text: string;
  readonly restore: (value: string) => string;
}

// 送給外部 AI 前把個資換成 [PHONE_1] 這類代號，拿回結果後再換回原值，避免「把電話改成…」這種需求本身被抹掉
export function redactPersonalData(text: string): Redaction {
  const originals = new Map<string, string>();
  const counters = new Map<string, number>();
  const redacted = PATTERNS.reduce(
    (acc, [pattern, label]) =>
      acc.replace(pattern, (match) => {
        const n = (counters.get(label) ?? 0) + 1;
        counters.set(label, n);
        const token = `[${label}_${n}]`;
        originals.set(token, match);
        return token;
      }),
    text,
  );
  return {
    text: redacted,
    restore: (value) => value.replace(/\[(?:EMAIL|PHONE|ID)_\d+\]/g, (token) => originals.get(token) ?? token),
  };
}
