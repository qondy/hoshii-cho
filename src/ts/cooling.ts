// 衝動買いストッパー（冷却期間）
// ・欲しいと思った日（未入力なら登録日）から決めた日数がたつまでは「冷却中」
// ・冷却中に「買う予定」「買った」にする・お店のリンクを開くときは、確認の問いかけを挟む
// ・日数の設定は users/{uid}/meta/profile の coolDays に保存（未設定なら既定値）。欲しい物のデータは変えない
import { Item, Status } from './types';

export const COOL_DAY_OPTIONS = [0, 1, 3, 7, 14, 30] as const;
export const DEFAULT_COOL_DAYS = 3;

/** 冷却中に「進む」前に、すべてチェックしてもらう問いかけ */
export const COOL_QUESTIONS = [
  '似た物をもう持っていない（家にある物では代わりにならない）',
  '置き場所と、使う場面が決まっている',
  '1か月後の自分も「買ってよかった」と言いそう',
];

export function safeCoolDays(v: unknown): number {
  return typeof v === 'number' && (COOL_DAY_OPTIONS as readonly number[]).includes(v) ? v : DEFAULT_COOL_DAYS;
}

export function coolDaysLabel(days: number): string {
  return days === 0 ? 'なし' : `${days}日`;
}

function parseLocal(s: string): number {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

function startOfDay(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function dateStr(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface CoolState {
  /** 冷却が明ける日 'YYYY-MM-DD' */
  until: string;
  /** あと何日（1以上） */
  daysLeft: number;
}

/**
 * 冷却中なら残り日数を返す。冷却が終わっている・対象外なら null。
 * 対象は「気になる」「買う予定」の物だけ（買った・やめたは対象外）。
 */
export function coolState(item: Item, coolDays: number, now = Date.now()): CoolState | null {
  if (coolDays <= 0) return null;
  if (item.status !== 'want' && item.status !== 'plan') return null;
  const start = item.wantedAt ? parseLocal(item.wantedAt) : startOfDay(item.createdAt);
  const untilDate = new Date(start);
  untilDate.setDate(untilDate.getDate() + coolDays);
  const until = untilDate.getTime();
  // 日付で数える（夏時間などの端数は丸める）
  const left = Math.round((until - startOfDay(now)) / 86_400_000);
  if (left <= 0) return null;
  return { until: dateStr(until), daysLeft: left };
}

/** この状態の変更は冷却中に確認を挟むか（買う予定・買ったへ進むときだけ） */
export function needsPause(item: Item, next: Status, coolDays: number, now = Date.now()): boolean {
  if (next !== 'plan' && next !== 'bought') return false;
  if (item.status === next) return false;
  return coolState(item, coolDays, now) !== null;
}
