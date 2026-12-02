import { useId } from 'react';

const DUMBBELL_ITEMS = [
  // Left outer flank
  { side: 'left', offset: '2.5%', size: 62, duration: '10.5s', delay: '-1.5s', opacity: 0.65, spinStart: '-18deg', spinEnd: '342deg', drift: '8px', blur: '' },
  { side: 'left', offset: '8.5%', size: 42, duration: '14s', delay: '-5.2s', opacity: 0.42, spinStart: '24deg', spinEnd: '-336deg', drift: '-6px', blur: 'blur-[0.5px]' },
  { side: 'left', offset: '13.5%', size: 54, duration: '11.8s', delay: '-8.9s', opacity: 0.56, spinStart: '12deg', spinEnd: '372deg', drift: '5px', blur: '' },
  { side: 'left', offset: '4.5%', size: 34, duration: '16.5s', delay: '-11.4s', opacity: 0.34, spinStart: '-35deg', spinEnd: '-395deg', drift: '-8px', blur: 'blur-[1px]' },
  { side: 'left', offset: '11%', size: 66, duration: '9.6s', delay: '-3.8s', opacity: 0.68, spinStart: '40deg', spinEnd: '400deg', drift: '10px', blur: '' },
  { side: 'left', offset: '6.5%', size: 46, duration: '13.2s', delay: '-7.1s', opacity: 0.48, spinStart: '-12deg', spinEnd: '348deg', drift: '-5px', blur: '' },
  { side: 'left', offset: '1.5%', size: 38, duration: '15.2s', delay: '-13.6s', opacity: 0.38, spinStart: '55deg', spinEnd: '-305deg', drift: '6px', blur: 'blur-[0.5px]' },
  { side: 'left', offset: '14%', size: 44, duration: '12.4s', delay: '-2.1s', opacity: 0.45, spinStart: '-45deg', spinEnd: '315deg', drift: '-7px', blur: '' },

  // Right outer flank
  { side: 'right', offset: '2.5%', size: 60, duration: '10.8s', delay: '-2.6s', opacity: 0.64, spinStart: '22deg', spinEnd: '-338deg', drift: '-8px', blur: '' },
  { side: 'right', offset: '9%', size: 44, duration: '13.6s', delay: '-6.4s', opacity: 0.44, spinStart: '-28deg', spinEnd: '332deg', drift: '6px', blur: 'blur-[0.5px]' },
  { side: 'right', offset: '13.5%', size: 56, duration: '11.4s', delay: '-9.7s', opacity: 0.58, spinStart: '-14deg', spinEnd: '-374deg', drift: '-6px', blur: '' },
  { side: 'right', offset: '5%', size: 36, duration: '16s', delay: '-12.2s', opacity: 0.35, spinStart: '32deg', spinEnd: '392deg', drift: '9px', blur: 'blur-[1px]' },
  { side: 'right', offset: '11.5%', size: 64, duration: '9.8s', delay: '-0.9s', opacity: 0.66, spinStart: '-38deg', spinEnd: '-398deg', drift: '-10px', blur: '' },
  { side: 'right', offset: '6.5%', size: 48, duration: '12.8s', delay: '-4.7s', opacity: 0.5, spinStart: '16deg', spinEnd: '-344deg', drift: '5px', blur: '' },
  { side: 'right', offset: '1.5%', size: 38, duration: '15s', delay: '-14.1s', opacity: 0.38, spinStart: '-50deg', spinEnd: '310deg', drift: '-7px', blur: 'blur-[0.5px]' },
  { side: 'right', offset: '14%', size: 42, duration: '12.1s', delay: '-7.8s', opacity: 0.46, spinStart: '48deg', spinEnd: '-312deg', drift: '7px', blur: '' },
];

function DumbbellIcon({ size, uid, idx }) {
  const barId = `${uid}-bar-${idx}`;
  const plateId = `${uid}-plate-${idx}`;
  const redId = `${uid}-red-${idx}`;

  return (
    <svg
      width={size}
      height={size * 0.62}
      viewBox="0 0 120 74"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 6px 14px rgba(220, 38, 38, 0.28))' }}
    >
      <defs>
        <linearGradient id={barId} x1="0" y1="30" x2="0" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f4f4f5" />
          <stop offset="45%" stopColor="#a1a1aa" />
          <stop offset="100%" stopColor="#3f3f46" />
        </linearGradient>
        <linearGradient id={plateId} x1="0" y1="8" x2="0" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#52525b" />
          <stop offset="30%" stopColor="#27272a" />
          <stop offset="75%" stopColor="#18181b" />
          <stop offset="100%" stopColor="#3f3f46" />
        </linearGradient>
        <linearGradient id={redId} x1="0" y1="10" x2="0" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="50%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>

      {/* Center chrome grip bar */}
      <rect x="34" y="31.5" width="52" height="11" rx="2" fill={`url(#${barId})`} />
      {/* Knurling grip grooves */}
      <g stroke="#27272a" strokeOpacity="0.45" strokeWidth="1.2">
        <line x1="46" y1="32" x2="46" y2="42" />
        <line x1="50" y1="32" x2="50" y2="42" />
        <line x1="54" y1="32" x2="54" y2="42" />
        <line x1="58" y1="32" x2="58" y2="42" />
        <line x1="62" y1="32" x2="62" y2="42" />
        <line x1="66" y1="32" x2="66" y2="42" />
        <line x1="70" y1="32" x2="70" y2="42" />
        <line x1="74" y1="32" x2="74" y2="42" />
      </g>

      {/* Left outer end cap */}
      <rect x="4" y="29" width="7" height="16" rx="2.5" fill={`url(#${barId})`} />
      {/* Left outer heavy plate */}
      <rect x="11" y="13" width="11" height="48" rx="3.5" fill={`url(#${plateId})`} stroke="#71717a" strokeWidth="1.2" />
      {/* Left inner large plate + crimson trim */}
      <rect x="23" y="7" width="12" height="60" rx="4" fill={`url(#${plateId})`} stroke="#71717a" strokeWidth="1.3" />
      <rect x="26.5" y="10" width="3" height="54" rx="1.5" fill={`url(#${redId})`} />
      {/* Left collar */}
      <rect x="35" y="26" width="5" height="22" rx="1.5" fill={`url(#${redId})`} />

      {/* Right collar */}
      <rect x="80" y="26" width="5" height="22" rx="1.5" fill={`url(#${redId})`} />
      {/* Right inner large plate + crimson trim */}
      <rect x="85" y="7" width="12" height="60" rx="4" fill={`url(#${plateId})`} stroke="#71717a" strokeWidth="1.3" />
      <rect x="90.5" y="10" width="3" height="54" rx="1.5" fill={`url(#${redId})`} />
      {/* Right outer heavy plate */}
      <rect x="98" y="13" width="11" height="48" rx="3.5" fill={`url(#${plateId})`} stroke="#71717a" strokeWidth="1.2" />
      {/* Right outer end cap */}
      <rect x="109" y="29" width="7" height="16" rx="2.5" fill={`url(#${barId})`} />
    </svg>
  );
}

/**
 * Renders continuously falling metallic dumbbells along the left and right outer backdrop flanks.
 */
export default function FallingDumbbells() {
  const uid = useId();

  return (
    <div
      aria-hidden="true"
      className="hidden md:block absolute inset-0 overflow-hidden pointer-events-none select-none z-[1]"
    >
      {DUMBBELL_ITEMS.map((item, idx) => (
        <div
          key={idx}
          className={`atlas-dumbbell-fall absolute top-0 ${item.blur}`}
          style={{
            [item.side]: item.offset,
            animationDuration: item.duration,
            animationDelay: item.delay,
            '--item-opacity': item.opacity,
            '--spin-start': item.spinStart,
            '--spin-end': item.spinEnd,
            '--drift-x': item.drift,
          }}
        >
          <DumbbellIcon size={item.size} uid={uid} idx={idx} />
        </div>
      ))}
    </div>
  );
}
