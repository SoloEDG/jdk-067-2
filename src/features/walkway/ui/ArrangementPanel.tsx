import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { seconds } from '../../../shared/clock';
import { arrangements, runArrangement, trailArrangement, type RunResult } from '../model/patterns';
import { walkway } from '../model/level';

export function ArrangementPanel() {
  const runs = useMemo(() => [...arrangements, trailArrangement].map(runArrangement), []);
  const [beat, setBeat] = useState(0);
  const paired = runs.filter(run => run.arrangement.key !== 'trail');
  const span = Math.max(...runs.map(run => run.timeline.length));
  const matched = paired[0].footfalls === paired[1].footfalls;

  return <section className="arrangement-panel" aria-labelledby="arrangement-title">
    <header className="arrangement-head">
      <div>
        <h2 id="arrangement-title">录制对照</h2>
        <p>前两组录制落脚次数相同、先后不同。拖动播放头逐拍对照支点载荷、挠度与首个裂纹位置。</p>
      </div>
      <span className={matched ? 'match-badge' : 'match-badge mismatch'} data-testid="footfall-match">
        {matched ? `落脚同为 ${paired[0].footfalls} 次` : '落脚次数不同'}
      </span>
    </header>
    <label className="arrangement-seek">
      <span>第 {beat + 1} / {span} 拍</span>
      <input type="range" min={0} max={span - 1} value={beat}
        onChange={event => setBeat(Number(event.target.value))} aria-label="逐拍对照" />
      <span className="mono">{seconds(beat + 1)} 秒</span>
    </label>
    <div className="arrangement-grid">
      {runs.map(run => <ArrangementCard key={run.arrangement.key} run={run} beat={beat} />)}
    </div>
  </section>;
}

function ArrangementCard({ run, beat }: { run: RunResult; beat: number }) {
  const world = run.timeline[Math.min(beat, run.timeline.length - 1)];
  const closed = world.planks.filter(plank => plank.cracked).length;
  const lastBlock = world.blocks.at(-1);
  return <div className={'arrangement-card ' + (run.arrangement.key === 'trail' ? 'trail' : '')}>
    <header>
      <strong>{run.arrangement.label}</strong>
      <span className="arrangement-tag">
        {world.cleared ? '全员走通' : closed ? `${closed} 板关闭` : '进行中'}
      </span>
    </header>
    <p className="arrangement-note">{run.arrangement.note}</p>
    <div className="arrangement-stats">
      <span>落脚 <b data-testid={`footfalls-${run.arrangement.key}`}>{world.footfalls.length}</b></span>
      <span>裂纹 <b className={world.cracks.length ? 'cracked' : ''}>{world.cracks.length}</b></span>
      <span>受阻 <b className={world.blocks.length ? 'cracked' : ''}>{world.blocks.length}</b></span>
    </div>
    <div className="arrangement-strain" aria-hidden="true">
      {world.planks.map((plank, index) => <span key={index}
        className={'strain-bar' + (plank.cracked ? ' cracked' : '')}
        style={{ '--fill': Math.min(100, plank.strain / walkway.threshold * 100) + '%' } as CSSProperties}>
        <i />
      </span>)}
    </div>
    <div className="arrangement-bearings" aria-hidden="true">
      {world.supports.map((support, index) => <span key={index}
        className={'bearing-pip bearing-' + support.status}>{support.load}</span>)}
    </div>
    <div className="arrangement-positions">
      {world.actors.map(actor => <span key={actor.id}
        className={'actor-dot' + (actor.state === 'evacuated' ? ' done' : '')}>
        {actor.id}@{actor.position.x}{actor.state === 'evacuated' ? ' ✓' : ''}
      </span>)}
    </div>
    {world.firstCrack && <p className="crack-line">
      首个裂纹：第 {world.firstCrack.plank + 1} 块板 · 第 {world.firstCrack.tick} 拍
    </p>}
    {lastBlock && <p className="block-note" data-testid={`blocked-${run.arrangement.key}`}>
      第 {lastBlock.actor} 轮踏向已关闭的第 {lastBlock.plank + 1} 块板，受阻。
    </p>}
  </div>;
}
