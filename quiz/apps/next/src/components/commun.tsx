import Link from 'next/link';
import { CONFETTIS } from '@/core/stores';

export const Forme = ({ n }: { n: number }) => <i className={`forme f${n}`} aria-hidden="true" />;

/** Les quatre formes, derrière chaque scène */
export const Decor = () => (
  <div className="decor" aria-hidden="true">
    {[0, 1, 2, 3].map((n) => <Forme key={n} n={n} />)}
  </div>
);

export const Marque = () => (
  <Link className="marque" href="/">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/logo.svg" alt="" width={40} height={40} />
    Quiz en direct
  </Link>
);

export const Confettis = () => (
  <div className="confettis" aria-hidden="true">
    {CONFETTIS.map(({ forme, ...style }, i) => <i key={i} className={`forme f${forme}`} style={style} />)}
  </div>
);
