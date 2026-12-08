import type { World } from '../../../shared/document';
import { clearedPath, hintForRound } from '../model/objectives';

export function Mission({ world }: { world: World }) {
  const open = clearedPath(world);
  return <section className="mission" aria-labelledby="mission-title">
    <h2 id="mission-title">走道目标</h2>
    <p>{hintForRound(world)}</p>
    <div className="objective-progress">
      <span>仍可通行的板</span>
      <strong data-testid="open-planks">{open.join(' · ') || '全部关闭'}</strong>
    </div>
    <div className="objective-progress">
      <span>按实际走过的完好路径</span>
      <strong data-testid="result" className={world.cleared ? 'powered' : ''}>
        {world.cleared ? '全员走通' : '尚未走通'}
      </strong>
    </div>
  </section>;
}
