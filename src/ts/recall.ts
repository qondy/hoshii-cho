// 「そういえば、これまだ欲しい？」：前に登録した欲しい物を、1日1件だけ聞き返す。
// ・対象: 気になる / 買う予定で、欲しいと思ってから7日以上。「まだ欲しい」と答えた物は30日あける
// ・どれを出したか・今日答えたかは端末内に保存する（保存できない環境では、開いている間だけ有効）
// ・画面は textContent で組み立てる（入力した文字を HTML として扱わない）
import { Item } from './types';

export const MIN_AGE_DAYS = 7;
export const SNOOZE_DAYS = 30;
const DAY = 86_400_000;

export type RecallAnswer = 'keep' | 'drop' | 'skip';

interface Saved {
  date: string;
  id: string;
  answered: boolean;
}

let memory: Saved | null = null;
const keyOf = (uid: string): string => `hoshii-recall:${uid}`;

function load(uid: string): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(keyOf(uid)) ?? 'null') as Partial<Saved> | null;
    if (v && typeof v.date === 'string' && typeof v.id === 'string') {
      return { date: v.date, id: v.id, answered: v.answered === true };
    }
  } catch {
    // 読めない場合はメモリの値を使う
  }
  return memory;
}

function store(uid: string, value: Saved): void {
  memory = value;
  try {
    localStorage.setItem(keyOf(uid), JSON.stringify(value));
  } catch {
    // 保存できない環境
  }
}

export const markAnswered = (uid: string, today: string, id: string, answered: boolean): void =>
  store(uid, { date: today, id, answered });

/** 今日聞く1件。今日すでに答えていたら null */
export function todaysRecall(
  uid: string,
  today: string,
  items: Item[],
  ageOf: (item: Item) => number | null,
  now = Date.now(),
): Item | null {
  const saved = load(uid);
  if (saved?.date === today && saved.answered) return null;
  const candidates = items.filter(
    (i) =>
      (i.status === 'want' || i.status === 'plan') &&
      (ageOf(i) ?? 0) >= MIN_AGE_DAYS &&
      now - i.askedAt >= SNOOZE_DAYS * DAY,
  );
  if (candidates.length === 0) return null;
  if (saved?.date === today) {
    const same = candidates.find((i) => i.id === saved.id);
    if (same) return same;
  }
  const next = candidates[Math.floor(Math.random() * candidates.length)];
  store(uid, { date: today, id: next.id, answered: false });
  return next;
}
