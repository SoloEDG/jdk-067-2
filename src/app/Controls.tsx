import { roundLimit, roundTicks, seconds } from '../shared/clock';
import type { World } from '../shared/document';
import type { ComponentProps } from 'react';
import type { Interval } from '../features/recording';

export function Controls({ world, total, recording, paused, interval, onStart, onPause, onWait, onCancel }: {
  world: World;
  total: number;
  recording: boolean;
  paused: boolean;
  interval?: Interval;
  onStart: ComponentProps<'button'>['onClick'];
  onPause: ComponentProps<'button'>['onClick'];
  onWait: ComponentProps<'button'>['onClick'];
  onCancel: ComponentProps<'button'>['onClick'];
}) {
  const limit = interval?.end ?? roundTicks;
  const remaining = Math.max(0, limit - world.tick);
  return <div className="controls">
    <div className="clock" aria-label={interval ? '重录剩余时间' : '本轮剩余时间'}>
      <span>{interval ? '选段剩余' : '剩余时间'}</span>
      <div className="time-readout" data-testid="clock">{seconds(remaining)}<small> S</small></div>
    </div>
    <div className="bearing-summary" aria-label="本拍共用支点载荷">
      {world.supports.slice(1, -1).map((support, index) => <span key={index}
        className={'bearing-chip bearing-' + support.status}
        data-testid={`shared-bearing-${index + 1}`}>
        支点 {index + 1} · {support.load}/{support.capacity}
        {support.ends[0] > 0 && support.ends[1] > 0 ? ' 两端共担' : ''}
      </span>)}
    </div>
    <div className="control-actions">
      {recording ? <>
        <button type="button" className="secondary" onClick={onPause}>{paused ? '继续' : '暂停'}</button>
        <button type="button" className="secondary" onClick={onWait}>{interval ? '原地等待至选段结束' : '原地等待至本轮结束'}</button>
        {interval && <button type="button" onClick={onCancel}>取消重录</button>}
      </> : total < roundLimit &&
        <button className="primary start" type="button" onClick={onStart}>开始第 {total + 1} 轮 <span aria-hidden="true">→</span></button>}
      {!recording && total === roundLimit && <p className={world.cleared ? 'end-state powered' : 'end-state'}>
        {world.cleared ? '全员走通' : activeRound(world)}
      </p>}
    </div>
  </div>;
}

function activeRound(world: World) {
  const closed = world.planks.filter(plank => plank.cracked).length;
  return closed ? `${closed} 块板已关闭，可在录制区重试选段` : '正在查看已存录制';
}
