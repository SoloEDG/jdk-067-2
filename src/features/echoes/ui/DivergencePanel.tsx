import { seconds } from '../../../shared/clock';
import type { Outcome } from '../../../shared/document';
import type { Divergence } from '../lib/divergence';

function describe(outcome: Outcome) {
  switch (outcome.kind) {
    case 'move': return outcome.plank === null ? '在岸上移动' : `走上第 ${outcome.plank + 1} 块板`;
    case 'evacuate': return '走出走道';
    case 'blocked': return outcome.reason === 'closed' ? '踩上已关闭的板，受阻' : '被挡住';
    case 'wait': return '原地等待';
    case 'done': return '已撤离';
  }
}

export function DivergencePanel({ divergences, canSeek, onSeek }: {
  divergences: readonly Divergence[];
  canSeek: boolean;
  onSeek: (tick: number) => void;
}) {
  return <section className="divergence-panel" aria-labelledby="divergence-title">
    <h2 id="divergence-title">回放偏差</h2>
    {!divergences.length ? <p className="clear-divergence">暂无偏差</p> :
      divergences.map(diff => {
        const details = `分身 ${diff.actor} · ${seconds(diff.tick)} 秒`;
        return <div className="divergence" key={diff.actor} data-testid={`deviation-${diff.actor}`}>
          {canSeek ? <button type="button" onClick={() => onSeek(diff.tick)}>{details} ↗</button> : <strong>{details}</strong>}
          <p>原录制{describe(diff.expected.outcome)}，回放{describe(diff.actual.outcome)}。</p>
          <small>位置 {diff.expected.position.x},{diff.expected.position.y} → {diff.actual.position.x},{diff.actual.position.y}</small>
        </div>;
      })}
  </section>;
}
