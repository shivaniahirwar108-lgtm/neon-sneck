import React from 'react';

interface MosquitoIconProps {
  className?: string;
}

export const MosquitoIcon: React.FC<MosquitoIconProps> = ({ className = 'w-14 h-14' }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Back legs */}
      <path
        d="M44 54 L26 66 L18 82"
        stroke="#1F2937"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M56 54 L74 66 L82 82"
        stroke="#1F2937"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Middle legs */}
      <path
        d="M44 48 L22 50 L14 62"
        stroke="#1F2937"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M56 48 L78 50 L86 62"
        stroke="#1F2937"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Front legs */}
      <path
        d="M45 41 L30 31 L22 36"
        stroke="#1F2937"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M55 41 L70 31 L78 36"
        stroke="#1F2937"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Translucent wings with flutter animation */}
      <g className="animate-wing-left">
        <ellipse
          cx="31"
          cy="45"
          rx="18"
          ry="7.5"
          transform="rotate(-24 31 45)"
          fill="#E0F2FE"
          fillOpacity="0.88"
          stroke="#475569"
          strokeWidth="1.8"
        />
        <path
          d="M45 46 L20 42"
          stroke="#94A3B8"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      <g className="animate-wing-right">
        <ellipse
          cx="69"
          cy="45"
          rx="18"
          ry="7.5"
          transform="rotate(24 69 45)"
          fill="#E0F2FE"
          fillOpacity="0.88"
          stroke="#475569"
          strokeWidth="1.8"
        />
        <path
          d="M55 46 L80 42"
          stroke="#94A3B8"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      {/* Striped abdomen */}
      <ellipse cx="50" cy="64" rx="7" ry="15" fill="#374151" stroke="#111827" strokeWidth="2" />
      <path d="M44.2 58 H55.8" stroke="#D1D5DB" strokeWidth="2" strokeLinecap="round" />
      <path d="M43.6 64 H56.4" stroke="#D1D5DB" strokeWidth="2" strokeLinecap="round" />
      <path d="M44.8 70 H55.2" stroke="#D1D5DB" strokeWidth="2" strokeLinecap="round" />

      {/* Thorax */}
      <ellipse cx="50" cy="44" rx="7.5" ry="9" fill="#1F2937" stroke="#111827" strokeWidth="2" />

      {/* Head */}
      <circle cx="50" cy="31" r="5.8" fill="#111827" />

      {/* Eyes */}
      <circle cx="46.8" cy="29.5" r="2.2" fill="#DC2626" />
      <circle cx="53.2" cy="29.5" r="2.2" fill="#DC2626" />

      {/* Proboscis */}
      <path
        d="M50 25.5 L50 11"
        stroke="#111827"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Antennae */}
      <path
        d="M47 26.5 Q42 19 37 16"
        stroke="#374151"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M53 26.5 Q58 19 63 16"
        stroke="#374151"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
};
