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
      <rect x="2" y="4.8" width="44" height="41.2" rx="13" fill="#1E1B4B" />

      {/* Main 3D squircle face with rich indigo-violet layering */}
      <rect x="2" y="2" width="44" height="41.8" rx="13" fill="#312E81" />
      <rect x="2.8" y="2.8" width="42.4" height="40.2" rx="12.2" fill="#4338CA" />
      <path
        d="M14 2.8H34C40.186 2.8 45.2 7.814 45.2 14V25C36 29 14 29 2.8 25V14C2.8 7.814 7.814 2.8 14 2.8Z"
        fill="#6366F1"
        fillOpacity="0.45"
      />

      {/* Glossy diagonal glass sheen */}
      <path
        d="M5 13C5 8.029 9.029 4 14 4H34C38.971 4 43 8.029 43 13V16.2C33.5 20.8 14.5 20.8 5 16.2V13Z"
        fill="#FFFFFF"
        fillOpacity="0.22"
      />
      <path
        d="M7 9.5C9.5 6.8 13.5 5.5 18.5 5.5H27.5C21 9.5 12.5 14 6.5 19.5V13C6.5 11.6 6.7 10.4 7 9.5Z"
        fill="#FFFFFF"
        fillOpacity="0.14"
      />

      {/* Crisp 3D rim bevel */}
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="40.3"
        rx="12.25"
        stroke="#C7D2FE"
        strokeOpacity="0.6"
        strokeWidth="1.4"
      />

      {/* Recessed progress ring track */}
      <circle
        cx="24"
        cy="23.2"
        r="14.8"
        stroke="#1E1B4B"
        strokeOpacity="0.45"
        strokeWidth="3.6"
      />
      {/* Illuminated cyan-emerald 80% attendance progress arc */}
      <circle
        cx="24"
        cy="23.2"
        r="14.8"
        stroke="#22D3EE"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="74 94"
        transform="rotate(-90 24 23.2)"
      />
      {/* Glowing arc endpoint orb */}
      <circle cx="9.8" cy="27.2" r="2.1" fill="#67E8F9" />
      <circle cx="9.8" cy="27.2" r="0.9" fill="#FFFFFF" />

      {/* 3D drop shadow behind floating calendar card */}
      <rect
        x="15.3"
        y="16.7"
        width="18.6"
        height="17"
        rx="5"
        fill="#1E1B4B"
        fillOpacity="0.6"
      />

      {/* Floating frosted-glass calendar card */}
      <rect
        x="14.5"
        y="14.6"
        width="19"
        height="17"
        rx="5"
        fill="#FFFFFF"
        fillOpacity="0.24"
        stroke="#FFFFFF"
        strokeOpacity="0.72"
        strokeWidth="1.4"
      />
      {/* Calendar top gloss strip */}
      <path
        d="M15.4 18.2C15.4 16.2 17 15 19 15H29C31 15 32.6 16.2 32.6 18.2V19.4H15.4V18.2Z"
        fill="#FFFFFF"
        fillOpacity="0.28"
      />
      {/* Metallic calendar pins */}
      <path
        d="M19.5 12.4V16M28.5 12.4V16"
        stroke="#E0F2FE"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* 3D extruded Present checkmark */}
      <path
        d="M18.8 25.3L22.4 28.9L29.6 21.5"
        stroke="#064E3B"
        strokeOpacity="0.65"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.8 24.1L22.4 27.7L29.6 20.3"
        stroke="#4ADE80"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.1 23.7L22.4 27L29.2 20"
        stroke="#ECFDF5"
        strokeOpacity="0.8"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glossy top-right emerald status orb */}
      <circle cx="35.6" cy="11.4" r="2.8" fill="#4ADE80" />
      <circle cx="34.9" cy="10.7" r="1" fill="#FFFFFF" fillOpacity="0.95" />
    </svg>
  );
}
