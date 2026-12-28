export function BrandLogo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* 3D bottom extrusion / shadow lip */}
      <rect x="2" y="4.5" width="44" height="42.5" rx="13" fill="#1E1B4B" />

      {/* Main 3D squircle face */}
      <rect x="2" y="2" width="44" height="42.5" rx="13" fill="#3730A3" />
      <rect x="3" y="3" width="42" height="40.5" rx="12" fill="#4F46E5" fillOpacity="0.88" />

      {/* Glossy top dome highlight */}
      <path
        d="M3 14C3 8.477 7.477 4 13 4H35C40.523 4 45 8.477 45 14V18.5C35.5 23 12.5 23 3 18.5V14Z"
        fill="#FFFFFF"
        fillOpacity="0.2"
      />
      {/* Crisp top-left specular bevel */}
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="41"
        rx="12.25"
        stroke="#C7D2FE"
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />

      {/* Recessed progress ring track */}
      <circle
        cx="24"
        cy="23.5"
        r="14.8"
        stroke="#1E1B4B"
        strokeOpacity="0.45"
        strokeWidth="3.4"
      />
      {/* Glowing cyan 80% attendance progress arc */}
      <circle
        cx="24"
        cy="23.5"
        r="14.8"
        stroke="#22D3EE"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="74 94"
        transform="rotate(-90 24 23.5)"
      />

      {/* 3D shadow behind floating calendar card */}
      <rect
        x="15.2"
        y="16.8"
        width="18.6"
        height="17.2"
        rx="5"
        fill="#1E1B4B"
        fillOpacity="0.55"
      />

      {/* Floating frosted-glass calendar card */}
      <rect
        x="14.5"
        y="14.8"
        width="19"
        height="17.2"
        rx="5"
        fill="#FFFFFF"
        fillOpacity="0.22"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1.4"
      />
      {/* Calendar top gloss strip */}
      <path
        d="M15.5 18.5C15.5 16.4 17.1 15.2 19.2 15.2H28.8C30.9 15.2 32.5 16.4 32.5 18.5V19.6H15.5V18.5Z"
        fill="#FFFFFF"
        fillOpacity="0.25"
      />
      {/* Metallic calendar pins */}
      <path
        d="M19.5 12.6V16.2M28.5 12.6V16.2"
        stroke="#E0F2FE"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* 3D extruded Present checkmark (shadow + emerald fill + bright highlight) */}
      <path
        d="M18.8 25.5L22.4 29.1L29.6 21.7"
        stroke="#064E3B"
        strokeOpacity="0.6"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.8 24.3L22.4 27.9L29.6 20.5"
        stroke="#4ADE80"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.1 23.9L22.4 27.2L29.2 20.2"
        stroke="#ECFDF5"
        strokeOpacity="0.7"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glossy live cyan badge dot */}
      <circle cx="35.5" cy="11.5" r="2.7" fill="#22D3EE" />
      <circle cx="34.8" cy="10.8" r="0.9" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}
