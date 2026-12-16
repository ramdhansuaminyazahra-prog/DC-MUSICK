import { useId } from 'react';

export default function Logo({ size = 36, className = '' }) {
  const gid = 'logo-' + useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-label="DC MUSICK" role="img">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#c9c9d1" />
          <stop offset="1" stopColor="#8e8e99" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${gid})`} />
      <rect x="2.6" y="2.6" width="58.8" height="58.8" rx="17.4" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
      <g fill="#000000">
        <rect x="14" y="25" width="5" height="14" rx="2.5" />
        <rect x="22" y="18" width="5" height="28" rx="2.5" />
        <rect x="30" y="12" width="5" height="40" rx="2.5" />
        <rect x="38" y="20" width="5" height="24" rx="2.5" />
        <rect x="46" y="27" width="5" height="10" rx="2.5" />
      </g>
    </svg>
  );
}

export function Wordmark({ className = '' }) {
  return (
    <span className={`font-display tracking-[0.16em] text-[15px] font-semibold ${className}`}>
      DC <span className="text-lime">MUSICK</span>
    </span>
  );
}
