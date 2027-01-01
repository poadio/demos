import { APP } from '@/app.meta';

/** Logo + nom de l'application (public/logo.svg, title de package.json) */
export function Brand({ size = 32, version = false, className }: { size?: number; version?: boolean; className?: string }) {
  return (
    <span className={className ? `brand ${className}` : 'brand'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="brand-logo" src="/logo.svg" alt="" width={size} height={size} />
      <span className="brand-txt">
        <span className="brand-title">{APP.name}</span>
        {version && <span className="brand-ver">{APP.version}</span>}
      </span>
    </span>
  );
}
