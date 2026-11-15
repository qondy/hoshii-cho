// ほしいもの帳のワクワク要素: 登録した数・理由を書いた数・「買った/やめた」と決めた数で、ランク（称号）が上がる。
// 保存データは増やさず、記録（items）から計算する。
import { Item } from './types';
import { RankDef, RankState, rankOf } from './wakuwaku';

export const RANKS: RankDef[] = [
  { name: 'ほしい見習い', min: 0 },
  { name: '物欲ウォッチャー', min: 60 },
  { name: '見極め上手', min: 160 },
  { name: '賢い買い手', min: 360 },
  { name: '吟味の達人', min: 700 },
  { name: 'ほしいの神様', min: 1200 },
];

export const XP_HINT = '登録 +5 / 理由を書く +3 / 買った・やめたと決める +10';

/** 経験値 = 登録×5 ＋ 理由を書いた物×3 ＋ 決めた物（買った・やめた）×10 */
export function computeRank(items: Item[]): RankState {
  let xp = 0;
  items.forEach((i) => {
    xp += 5;
    if (i.reason.trim()) xp += 3;
    if (i.status === 'bought' || i.status === 'dropped') xp += 10;
  });
  return rankOf(xp, RANKS);
}
