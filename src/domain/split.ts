export const MAX_ITEMS = 20;
export const MAX_ITEM_LENGTH = 200;
export const MAX_SPLIT_INPUT = 4000;

// LINE 匯出：「下午 3:21 王小姐 訊息」或「15:21<Tab>王小姐<Tab>訊息」；不吃掉「10:30 首頁…」這種一般句子
const LINE_EXPORT_PREFIX = /^(?:(?:上午|下午)\s*\d{1,2}:\d{2}\s+\S+\s+|\d{1,2}:\d{2}\t[^\t]+\t)/;
const LIST_MARKER = /^\s*(?:[-*•・]|\d+[.)、]|[（(]?\d+[）)])\s*/;
const SENTENCE_BREAK = /(?:[。！!？?；;]|，?(?:另外|還有|然後|再來)[，,]?)/;

function cleanLine(line: string): string {
  return line.replace(LINE_EXPORT_PREFIX, "").replace(LIST_MARKER, "").trim();
}

export function splitRevisionText(raw: string): string[] {
  const pieces = raw
    .split(/\r?\n/)
    .map(cleanLine)
    .flatMap((line) => line.split(SENTENCE_BREAK))
    .map((piece) => piece.replace(/^[，,、\s]+|[，,、\s]+$/g, ""))
    .filter((piece) => piece.length >= 2)
    .map((piece) => piece.slice(0, MAX_ITEM_LENGTH));

  return [...new Set(pieces)].slice(0, MAX_ITEMS);
}
