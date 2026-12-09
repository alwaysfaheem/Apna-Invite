import { OrnamentStyle } from '../../types/wedding';

interface OrnamentProps {
  style: OrnamentStyle;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  initials?: string;
}

export function OrnamentHeader({ style, color, size = 'md', initials = 'A & B' }: OrnamentProps) {
  const dim = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-16' : 'h-12';

  switch (style) {
    case 'indian-mandala':
      return (
        <svg viewBox="0 0 180 64" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.2">
            <circle cx="90" cy="32" r="18" />
            <circle cx="90" cy="32" r="11" strokeDasharray="2 2" />
            <path d="M90 6 C96 18, 96 18, 90 24 C84 18, 84 18, 90 6 Z" fill={color} fillOpacity="0.18" />
            <path d="M90 58 C96 46, 96 46, 90 40 C84 46, 84 46, 90 58 Z" fill={color} fillOpacity="0.18" />
            <path d="M64 32 C76 26, 76 26, 82 32 C76 38, 76 38, 64 32 Z" fill={color} fillOpacity="0.18" />
            <path d="M116 32 C104 26, 104 26, 98 32 C104 38, 104 38, 116 32 Z" fill={color} fillOpacity="0.18" />
            <path d="M12 32 H58 M122 32 H168" strokeOpacity="0.6" />
            <circle cx="34" cy="32" r="2.5" fill={color} />
            <circle cx="146" cy="32" r="2.5" fill={color} />
            <circle cx="90" cy="32" r="3" fill={color} />
          </g>
        </svg>
      );

    case 'marigold-toran':
      return (
        <svg viewBox="0 0 220 52" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <path d="M10 10 Q60 44 110 16 Q160 44 210 10" stroke={color} strokeWidth="1.4" />
          <path d="M10 10 Q60 32 110 12 Q160 32 210 10" stroke={color} strokeWidth="0.9" strokeOpacity="0.55" />
          {[35, 60, 85, 110, 135, 160, 185].map((x, idx) => (
            <g key={x}>
              <circle
                cx={x}
                cy={idx === 3 ? 22 : idx === 1 || idx === 5 ? 31 : 25}
                r={idx === 3 ? 6 : 4}
                fill={color}
                fillOpacity={idx % 2 === 0 ? '0.85' : '0.4'}
              />
            </g>
          ))}
        </svg>
      );

    case 'royal-crest':
      return (
        <svg viewBox="0 0 180 62" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.3">
            <path d="M68 42 L74 20 L84 30 L90 14 L96 30 L106 20 L112 42 Z" fill={color} fillOpacity="0.15" />
            <line x1="66" y1="46" x2="114" y2="46" strokeWidth="1.6" />
            <circle cx="90" cy="11" r="2.5" fill={color} />
            <circle cx="74" cy="17" r="2" fill={color} />
            <circle cx="106" cy="17" r="2" fill={color} />
            <path d="M16 44 Q42 36 60 44 M120 44 Q138 36 164 44" strokeOpacity="0.65" />
          </g>
        </svg>
      );

    case 'islamic-star':
      return (
        <svg viewBox="0 0 180 64" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.2">
            <rect x="74" y="16" width="32" height="32" fill={color} fillOpacity="0.12" />
            <rect x="74" y="16" width="32" height="32" transform="rotate(45 90 32)" fill={color} fillOpacity="0.12" />
            <circle cx="90" cy="32" r="6" />
            <circle cx="90" cy="32" r="2" fill={color} />
            <path d="M16 32 L58 32 M122 32 L164 32" strokeOpacity="0.6" />
            <path d="M52 27 L58 32 L52 37 M128 27 L122 32 L128 37" />
          </g>
        </svg>
      );

    case 'floral-vine':
      return (
        <svg viewBox="0 0 220 56" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.2" strokeLinecap="round">
            <path d="M20 30 Q65 14 110 30 Q155 46 200 30" />
            <path d="M56 23 C52 14, 62 12, 66 21" fill={color} fillOpacity="0.15" />
            <path d="M82 24 C86 15, 96 18, 90 27" fill={color} fillOpacity="0.15" />
            <path d="M138 37 C134 46, 124 43, 130 34" fill={color} fillOpacity="0.15" />
            <path d="M164 36 C168 45, 158 47, 154 38" fill={color} fillOpacity="0.15" />
            <circle cx="110" cy="30" r="6" fill={color} fillOpacity="0.2" />
            <circle cx="110" cy="30" r="2.5" fill={color} />
          </g>
        </svg>
      );

    case 'christian-botanical':
      return (
        <svg viewBox="0 0 180 60" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.3" strokeLinecap="round">
            <line x1="90" y1="10" x2="90" y2="50" />
            <line x1="76" y1="22" x2="104" y2="22" />
            <path d="M40 38 Q62 38 78 28 M140 38 Q118 38 102 28" strokeOpacity="0.7" />
            <ellipse cx="52" cy="34" rx="5" ry="2.5" transform="rotate(-20 52 34)" fill={color} fillOpacity="0.2" />
            <ellipse cx="128" cy="34" rx="5" ry="2.5" transform="rotate(20 128 34)" fill={color} fillOpacity="0.2" />
          </g>
        </svg>
      );

    case 'asian-clouds':
      return (
        <svg viewBox="0 0 200 58" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.4">
            <rect x="74" y="11" width="52" height="36" rx="4" fill={color} fillOpacity="0.14" />
            <text
              x="100"
              y="36"
              textAnchor="middle"
              fill={color}
              stroke="none"
              fontSize="22"
              fontFamily="serif"
            >
              囍
            </text>
            <path d="M16 29 H64 M136 29 H184" strokeOpacity="0.7" />
            <path d="M24 22 H40 V36 H24 M176 22 H160 V36 H176" strokeOpacity="0.55" />
          </g>
        </svg>
      );

    case 'art-deco-fan':
      return (
        <svg viewBox="0 0 220 54" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.2">
            <path d="M74 44 A36 36 0 0 1 146 44" />
            <path d="M84 44 A26 26 0 0 1 136 44" />
            <line x1="110" y1="44" x2="110" y2="8" />
            <line x1="110" y1="44" x2="86" y2="16" />
            <line x1="110" y1="44" x2="134" y2="16" />
            <line x1="110" y1="44" x2="72" y2="28" />
            <line x1="110" y1="44" x2="148" y2="28" />
            <line x1="16" y1="44" x2="204" y2="44" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'wax-monogram':
      return (
        <div
          className="mx-auto inline-flex items-center justify-center rounded-full border-2 font-editorial tracking-widest"
          style={{
            borderColor: color,
            color,
            width: size === 'sm' ? 40 : size === 'lg' ? 68 : 54,
            height: size === 'sm' ? 40 : size === 'lg' ? 68 : 54,
            fontSize: size === 'sm' ? 12 : size === 'lg' ? 18 : 14,
            backgroundColor: `${color}14`,
          }}
        >
          {initials}
        </div>
      );

    case 'coastal-shell':
      return (
        <svg viewBox="0 0 200 50" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.2">
            <path d="M20 30 Q40 20 60 30 T100 30 T140 30 T180 30" strokeOpacity="0.65" />
            <circle cx="100" cy="22" r="9" fill={color} fillOpacity="0.14" />
            <path d="M100 13 V31 M94 16 L100 31 L106 16" />
          </g>
        </svg>
      );

    case 'pastel-ribbon':
      return (
        <svg viewBox="0 0 200 52" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.2">
            <path d="M100 26 C84 10, 62 18, 76 30 C84 36, 94 30, 100 26 Z" fill={color} fillOpacity="0.14" />
            <path d="M100 26 C116 10, 138 18, 124 30 C116 36, 106 30, 100 26 Z" fill={color} fillOpacity="0.14" />
            <path d="M96 30 L84 46 M104 30 L116 46" />
            <path d="M24 26 H64 M136 26 H176" strokeDasharray="3 4" strokeOpacity="0.6" />
          </g>
        </svg>
      );

    case 'celtic-knot':
      return (
        <svg viewBox="0 0 200 52" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.4">
            <path d="M62 26 C62 12, 86 12, 100 26 C114 40, 138 40, 138 26 C138 12, 114 12, 100 26 C86 40, 62 40, 62 26 Z" />
            <circle cx="100" cy="26" r="14" strokeOpacity="0.45" />
            <line x1="16" y1="26" x2="52" y2="26" strokeOpacity="0.6" />
            <line x1="148" y1="26" x2="184" y2="26" strokeOpacity="0.6" />
          </g>
        </svg>
      );

    case 'vintage-stamp':
      return (
        <svg viewBox="0 0 180 54" className={`${dim} mx-auto`} fill="none" aria-hidden="true">
          <g stroke={color} strokeWidth="1.2">
            <rect x="66" y="7" width="48" height="40" strokeDasharray="3 3" />
            <rect x="72" y="13" width="36" height="28" fill={color} fillOpacity="0.1" />
            <path d="M90 17 L93 25 L101 27 L93 29 L90 37 L87 29 L79 27 L87 25 Z" fill={color} fillOpacity="0.5" />
            <line x1="18" y1="27" x2="56" y2="27" strokeOpacity="0.5" />
            <line x1="124" y1="27" x2="162" y2="27" strokeOpacity="0.5" />
          </g>
        </svg>
      );

    case 'minimal-hairline':
    default:
      return (
        <div className="flex items-center justify-center gap-3 py-2" aria-hidden="true">
          <span className="h-px w-10 opacity-40" style={{ backgroundColor: color }} />
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: color }} />
          <span className="h-px w-10 opacity-40" style={{ backgroundColor: color }} />
        </div>
      );
  }
}

export function CornerFiligree({ style, color }: { style: OrnamentStyle; color: string }) {
  if (style === 'minimal-hairline') {
    return (
      <>
        <span
          className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l opacity-40"
          style={{ borderColor: color }}
        />
        <span
          className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r opacity-40"
          style={{ borderColor: color }}
        />
        <span
          className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l opacity-40"
          style={{ borderColor: color }}
        />
        <span
          className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r opacity-40"
          style={{ borderColor: color }}
        />
      </>
    );
  }

  if (style === 'art-deco-fan') {
    return (
      <>
        {[
          'top-2.5 left-2.5',
          'top-2.5 right-2.5 -scale-x-100',
          'bottom-2.5 left-2.5 -scale-y-100',
          'bottom-2.5 right-2.5 -scale-x-100 -scale-y-100',
        ].map((pos) => (
          <svg
            key={pos}
            viewBox="0 0 36 36"
            className={`pointer-events-none absolute w-7 h-7 opacity-65 ${pos}`}
            fill="none"
            aria-hidden="true"
          >
            <path d="M2 34 V2 H34 M8 34 V8 H34 M14 22 V14 H22" stroke={color} strokeWidth="1.4" />
          </svg>
        ))}
      </>
    );
  }

  return (
    <>
      {[
        'top-2.5 left-2.5',
        'top-2.5 right-2.5 -scale-x-100',
        'bottom-2.5 left-2.5 -scale-y-100',
        'bottom-2.5 right-2.5 -scale-x-100 -scale-y-100',
      ].map((pos) => (
        <svg
          key={pos}
          viewBox="0 0 40 40"
          className={`pointer-events-none absolute w-7 h-7 opacity-55 ${pos}`}
          fill="none"
          aria-hidden="true"
        >
          <path d="M4 34 C4 14, 14 4, 34 4" stroke={color} strokeWidth="1.2" />
          <path d="M4 22 C8 14, 14 8, 22 4" stroke={color} strokeWidth="0.9" strokeOpacity="0.7" />
          <circle cx="8" cy="8" r="2" fill={color} />
        </svg>
      ))}
    </>
  );
}
