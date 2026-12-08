import type { World } from '../../../shared/document';
import { bearings } from '../model/level';

const statusText: Record<string, string> = {
  idle: '空载',
  single: '单端载荷',
  shared: '两端共担',
  over: '超设计载荷',
};

export function WalkwayStatus({ world, active }: { world: World; active: number }) {
  const actor = world.actors[active - 1];
  return <section className="walkway-status" aria-labelledby="walkway-title">
    <h2 id="walkway-title">支点载荷</h2>
    <div className="bearing-list">
      {world.supports.map((support, index) => <div key={index}
        className={`bearing-row bearing-${support.status}`} data-testid={`support-row-${index}`}>
        <span className="bearing-badge">{index}</span>
        <span>{index === 0 ? '岸边支点' : index === bearings.length - 1 ? '对岸支点' : `共用支点 ${index}`}</span>
        <span className="bearing-ends" aria-label="两端载荷">
          {support.planks.map((plank, side) => `${plank + 1}号板端 ${support.ends[side]}`).join(' · ')}
        </span>
        <strong className={support.status === 'over' ? 'over' : support.status === 'shared' ? 'powered' : ''}
          data-testid={`support-${index}`}>
          {support.load}/{support.capacity} · {statusText[support.status]}
        </strong>
      </div>)}
    </div>
    <div className="objective-progress">
      <span>本轮落脚</span>
      <strong data-testid="footfall-count">
        {world.footfalls.filter(footfall => footfall.actor === active).length}
      </strong>
    </div>
    <div className="objective-progress">
      <span>已关闭的板</span>
      <strong data-testid="closed-count">
        {world.planks.filter(plank => plank.cracked).length} / {world.planks.length}
      </strong>
    </div>
    {actor?.state === 'evacuated' && <p className="end-state powered">本轮角色已走出走道。</p>}
    <small className="rule-note">
      每拍载荷计入两端支点；同一拍两块相邻板都有角色时，共用支点同时承担两块板的端部载荷。
    </small>
  </section>;
}
