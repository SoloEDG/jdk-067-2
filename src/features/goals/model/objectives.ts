import type { World } from '../../../shared/document';
import { walkway } from '../../walkway/model/level';

export function hintForRound(world: World) {
  if (world.blocks.length) return '有人踏向了已关闭的板：沿完好的板走，或换一种先后节奏。';
  const first = world.firstCrack;
  if (first) return `第 ${first.plank + 1} 块板已于第 ${first.tick} 拍开裂；旁边是水，只能另择时机或另走一趟。`;
  if (world.planks.some(plank => plank.strain > 0)) {
    return '挠度逐拍累加、卸载后逐拍回落；相邻两块板同拍落脚时，共用支点的两端载荷会叠加。';
  }
  return '让角色按先后错开上板，一次只压一块板，挠度就不会叠到裂纹阈值。';
}

/** Planks still usable, in walking order: the完好路径 the party actually has. */
export function clearedPath(world: World) {
  return walkway.planks
    .map((_, index) => index)
    .filter(index => !world.planks[index].cracked)
    .map(index => index + 1);
}
