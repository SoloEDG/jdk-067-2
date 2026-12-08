import type { CSSProperties } from 'react';
import type { Level, Point, SupportState, World } from '../../../shared/document';
import { samePoint } from '../../../shared/grid';
import { bearings, plankAt, walkway } from '../model/level';

export function Board({ level, world, active, interactive, route, onTile }: {
  level: Level;
  world: World;
  active: number;
  interactive: boolean;
  route: readonly Point[];
  onTile: (point: Point) => void;
}) {
  const cols = level.map[0].length;
  const rows = level.map.length;
  const sag = (index: number) => Math.min(1, world.planks[index].strain / level.threshold);
  return <div className="board walkway-board"
    style={{ '--cols': cols, '--rows': rows } as CSSProperties}
    aria-label={`${level.name}：三块两端支撑的弹性板，相邻板共用支点`}>
    {level.map.flatMap((row, y) => [...row].map((tile, x) => {
      const point = { x, y };
      const plank = plankAt(point);
      if (plank !== null) {
        const state = world.planks[plank];
        return <button type="button" key={plank}
          className={'cell plank-tile' + (state.cracked ? ' cracked' : '')
            + (state.strain > 0 && !state.cracked ? ' loaded' : '')}
          disabled={!interactive} tabIndex={-1}
          aria-label={`第 ${plank + 1} 块板${state.cracked ? '，已开裂关闭' : `，挠度 ${state.strain}`}`}
          data-plank={plank} data-strain={state.strain} data-cracked={state.cracked ? 'true' : 'false'}
          onClick={() => onTile(point)}
          style={{ '--sag': (sag(plank) * 26).toFixed(1) + 'px' } as CSSProperties}>
          <span className="plank-deck" aria-hidden="true"><i /><i /><i /><i /></span>
          {state.cracked && <span className="crack-mark" aria-hidden="true">✕</span>}
          <span className="plank-index" aria-hidden="true">{plank + 1}</span>
        </button>;
      }
      if (tile === '.') return <span className="cell water" key={x + ':' + y} aria-hidden="true" />;
      const kind = samePoint(point, level.exit) ? 'exit' : 'bank';
      return <button type="button" key={x + ':' + y}
        className={`cell bank-cell ${kind}`} disabled={!interactive} tabIndex={-1}
        aria-label={kind === 'exit' ? '出口' : `岸边 ${x},${y}`} data-tile={x + ':' + y}
        onClick={() => onTile(point)}>{kind === 'exit' ? <i>↗</i> : null}</button>;
    }))}
    {bearings.map((point, index) => <Bearing key={index} index={index} point={point}
      cols={cols} rows={rows} support={world.supports[index]} />)}
    {route.map(point => <i className="marker route" key={point.x + ':' + point.y}
      style={position(point)} />)}
    {world.actors.map(actor => {
      if (actor.state === 'evacuated') return null;
      const siblings = world.actors.filter(other =>
        other.state === 'walking' && samePoint(other.position, actor.position));
      const place = siblings.findIndex(other => other.id === actor.id);
      const offset = (place - (siblings.length - 1) / 2) * 22;
      return <span key={actor.id}
        className={'marker actor ' + (actor.id === active ? 'present' : 'ghost') + ' actor-' + actor.id}
        style={{ ...position(actor.position), '--offset': offset + '%' } as CSSProperties}
        aria-label={`第 ${actor.id} 轮位于 ${actor.position.x},${actor.position.y}`}
        data-testid={'actor-' + actor.id} data-x={actor.position.x} data-y={actor.position.y}>
        <i>{actor.id}</i>
      </span>;
    })}
  </div>;
}

function Bearing({ index, point, cols, rows, support }: {
  index: number; point: Point; cols: number; rows: number; support: SupportState;
}) {
  const shared = support.ends[0] > 0 && support.ends[1] > 0;
  return <span className={'marker bearing bearing-' + support.status + (shared ? ' shared' : '')}
    style={{
      left: (point.x + 0.5) / cols * 100 + '%',
      top: (point.y + 0.5) / rows * 100 + '%',
    }}
    aria-label={`支点 ${index}：两端载荷 ${support.ends[0]} + ${support.ends[1]}，合计 ${support.load} / 设计 ${support.capacity}`}
    data-testid={`bearing-${index}`} data-load={support.load} data-status={support.status}>
    <i>{support.load || ''}</i>
  </span>;
}

function position(point: Point): CSSProperties {
  return { '--x': point.x + 1, '--y': point.y + 1 } as CSSProperties;
}
