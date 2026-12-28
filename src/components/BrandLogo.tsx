export function BrandLogo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="my-attendance-logo-bg" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#my-attendance-logo-bg)" />
      {/* Subtle calendar / card frame */}
      <rect
        x="9.5"
        y="11"
        width="21"
        height="19.5"
        rx="4"
        stroke="white"
        strokeOpacity="0.92"
        strokeWidth="2.2"
      />
      <path d="M14.5 9V12.5M25.5 9V12.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
      {/* Crisp attendance checkmark */}
      <path
        d="M15.2 21.3L18.6 24.7L25.2 17.6"
        stroke="#A5F3FC"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
