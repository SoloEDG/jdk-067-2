import type { CSSProperties } from 'react';
import { seconds } from '../../../shared/clock';
import type { World } from '../../../shared/document';
import { walkway } from '../model/level';

export function CrackLog({ world }: { world: World }) {
  const first = world.firstCrack;
  return <section className="crack-log" aria-labelledby="crack-title">
    <h2 id="crack-title">裂纹与挠度</h2>
    {first === null
      ? <p className="clear-divergence">尚未出现裂纹。</p>
      : <p className="crack-first" data-testid="first-crack">
          首个裂纹：第 {first.plank + 1} 块板 · {seconds(first.tick)} 秒
          {first.actor !== null && <> · 第 {first.actor} 轮角色被压裂</>}
        </p>}
    {world.cracks.filter(event => event !== first).map(event => <p key={event.plank} className="crack-line">
      第 {event.plank + 1} 块板于 {seconds(event.tick)} 秒开裂，此后该格关闭
    </p>)}
    <div className="plank-meter">
      {world.planks.map((plank, index) => <div key={index} className="meter-row">
        <span>板 {index + 1}</span>
        <span className="meter-track" aria-hidden="true">
          <i className={plank.cracked ? 'cracked' : ''}
            style={{ '--fill': Math.min(100, plank.strain / walkway.threshold * 100) + '%' } as CSSProperties} />
        </span>
        <strong className={plank.cracked ? 'cracked' : ''}>{plank.strain}/{walkway.threshold}</strong>
      </div>)}
    </div>
    <small className="rule-note">
      挠度按该拍载荷增加、卸载后逐拍回落；达到裂纹阈值即开裂，此后即使挠度回落也不再承重，该格永久关闭。
    </small>
  </section>;
}
