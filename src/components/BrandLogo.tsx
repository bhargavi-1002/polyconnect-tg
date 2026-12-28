export function BrandLogo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="ma-logo-bg" x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="50%" stopColor="#4338CA" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="ma-logo-arc" x1="12" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#4ADE80" />
        </linearGradient>
        <radialGradient id="ma-logo-glow" cx="0.3" cy="0.2" r="0.8">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Squircle badge */}
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#ma-logo-bg)" />
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#ma-logo-glow)" />
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="42.5"
        rx="12.25"
        stroke="white"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Subtle track ring */}
      <circle
        cx="24"
        cy="24"
        r="13.5"
        stroke="white"
        strokeOpacity="0.16"
        strokeWidth="3.5"
      />

      {/* 80% attendance progress arc */}
      <circle
        cx="24"
        cy="24"
        r="13.5"
        stroke="url(#ma-logo-arc)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="66 85"
        transform="rotate(-90 24 24)"
      />

      {/* Crisp checkmark */}
      <path
        d="M18.2 24.4L22.1 28.3L30.2 19.8"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
