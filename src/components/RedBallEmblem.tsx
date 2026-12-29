/**
 * RedBallEmblem
 * -------------
 * Inline SVG version of the Red Ball hero character used on the Start Screen
 * so the UI mark matches the live Canvas character perfectly.
 */
export function RedBallEmblem({ size = 84 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_12px_20px_rgba(120,14,14,0.32)]"
    >
      <defs>
        <radialGradient id="rbBody" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FF6E6E" />
          <stop offset="40%" stopColor="#E83232" />
          <stop offset="85%" stopColor="#9E1414" />
          <stop offset="100%" stopColor="#730D0D" />
        </radialGradient>
        <clipPath id="rbClip">
          <circle cx="50" cy="50" r="43" />
        </clipPath>
      </defs>

      {/* Main glossy sphere */}
      <circle cx="50" cy="50" r="44" fill="url(#rbBody)" stroke="#590C0C" strokeWidth="4.5" />

      {/* Subtle rolling stripe */}
      <g clipPath="url(#rbClip)" transform="rotate(-14 50 50)">
        <rect x="0" y="42" width="100" height="16" fill="rgba(120, 14, 14, 0.25)" />
      </g>

      {/* Glossy highlight reflection */}
      <ellipse
        cx="35"
        cy="31"
        rx="13"
        ry="7.5"
        transform="rotate(-32 35 31)"
        fill="rgba(255,255,255,0.72)"
      />
      <circle cx="46" cy="22" r="3.4" fill="rgba(255,255,255,0.48)" />

      {/* Expressive eyes */}
      <ellipse cx="42" cy="46" rx="8" ry="9.5" fill="#FFFFFF" stroke="#590C0C" strokeWidth="2.5" />
      <ellipse cx="62" cy="46" rx="8" ry="9.5" fill="#FFFFFF" stroke="#590C0C" strokeWidth="2.5" />
      <circle cx="45" cy="47" r="4" fill="#1F2937" />
      <circle cx="65" cy="47" r="4" fill="#1F2937" />
      <circle cx="43.5" cy="44.5" r="1.5" fill="#FFFFFF" />
      <circle cx="63.5" cy="44.5" r="1.5" fill="#FFFFFF" />

      {/* Cheerful smile */}
      <path
        d="M42 62 C46 70, 58 70, 62 62"
        stroke="#590C0C"
        strokeWidth="3.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
