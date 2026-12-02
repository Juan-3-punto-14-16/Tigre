export function HomeMemeCard() {
  return (
    <div className="max-w-sm mx-auto bg-white rounded-2xl border-2 border-amber-300 shadow-md overflow-hidden">
      {/* Classic meme caption header */}
      <div className="px-4 py-3 bg-white border-b border-amber-100 text-center">
        <p className="text-sm sm:text-base font-extrabold text-gray-900 leading-snug">
          Tu única neurona intentando seguir animándote
        </p>
      </div>

      {/* Warm illustrated tiger student cheering with snare drum */}
      <div className="bg-gradient-to-b from-amber-100 via-amber-50 to-[#FEF3C7] px-4 pt-4 pb-2 flex flex-col items-center">
        <svg
          viewBox="0 0 320 220"
          className="w-full max-w-[270px] h-auto"
          role="img"
          aria-label="Ilustración amigable de tigre universitario tocando el tambor para animarte"
        >
          {/* Stadium seats background in warm muted tones */}
          <rect x="0" y="0" width="320" height="220" rx="14" fill="#FDE68A" opacity="0.45" />
          <g fill="#FCD34D" opacity="0.7">
            <rect x="16" y="18" width="36" height="22" rx="6" />
            <rect x="62" y="18" width="36" height="22" rx="6" />
            <rect x="222" y="18" width="36" height="22" rx="6" />
            <rect x="268" y="18" width="36" height="22" rx="6" />
            <rect x="16" y="52" width="36" height="22" rx="6" />
            <rect x="268" y="52" width="36" height="22" rx="6" />
          </g>

          {/* Student Tiger Hoodie Torso */}
          <path
            d="M84 218 C84 168 112 148 160 148 C208 148 236 168 236 218 Z"
            fill="#F59E0B"
            stroke="#78350F"
            strokeWidth="3.5"
          />
          <path d="M132 152 L160 178 L188 152" fill="#FFFBEB" stroke="#78350F" strokeWidth="3" />

          {/* Tiger Ears */}
          <circle cx="114" cy="64" r="16" fill="#F59E0B" stroke="#78350F" strokeWidth="3.5" />
          <circle cx="206" cy="64" r="16" fill="#F59E0B" stroke="#78350F" strokeWidth="3.5" />

          {/* Tiger Head */}
          <ellipse cx="160" cy="100" rx="52" ry="46" fill="#FB923C" stroke="#78350F" strokeWidth="3.5" />
          <ellipse cx="160" cy="118" rx="34" ry="22" fill="#FEF3C7" />

          {/* Cozy CUCEI Beanie */}
          <path
            d="M108 82 C110 42 210 42 212 82 Z"
            fill="#D97706"
            stroke="#78350F"
            strokeWidth="3.5"
          />
          <rect
            x="104"
            y="74"
            width="112"
            height="16"
            rx="8"
            fill="#FFFBEB"
            stroke="#78350F"
            strokeWidth="3"
          />
          <circle cx="160" cy="40" r="9" fill="#FFFBEB" stroke="#78350F" strokeWidth="3" />

          {/* Brave "Hide the pain" encouraging eyes & smile */}
          <circle cx="140" cy="100" r="4.5" fill="#1F2937" />
          <circle cx="180" cy="100" r="4.5" fill="#1F2937" />
          <path d="M131 92 Q140 88 148 93" stroke="#78350F" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M172 93 Q180 88 189 92" stroke="#78350F" strokeWidth="2.5" fill="none" strokeLinecap="round" />

          {/* Nose & brave smile */}
          <path d="M153 110 L167 110 L160 118 Z" fill="#FB7185" stroke="#78350F" strokeWidth="2" />
          <path
            d="M144 126 Q160 135 176 126"
            fill="none"
            stroke="#78350F"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Snare Drum */}
          <g transform="translate(96 146)">
            <ellipse cx="48" cy="50" rx="44" ry="12" fill="#D97706" stroke="#78350F" strokeWidth="3" />
            <rect x="4" y="18" width="88" height="32" fill="#FFFBEB" stroke="#78350F" strokeWidth="3" />
            <ellipse cx="48" cy="18" rx="44" ry="12" fill="#FDE68A" stroke="#78350F" strokeWidth="3" />
            <path d="M18 28 L34 48 L50 28 L66 48 L82 28" fill="none" stroke="#F59E0B" strokeWidth="3" />
          </g>

          {/* Drumstick & Paw */}
          <line
            x1="214"
            y1="142"
            x2="152"
            y2="164"
            stroke="#78350F"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="150" cy="165" r="5" fill="#FFFBEB" stroke="#78350F" strokeWidth="2" />
          <circle cx="215" cy="148" r="12" fill="#FB923C" stroke="#78350F" strokeWidth="3" />

          {/* Musical notes / cheer sparkles */}
          <text x="248" y="96" fontSize="22" fontWeight="900" fill="#D97706">
            ♪
          </text>
          <text x="58" y="114" fontSize="18" fontWeight="900" fill="#D97706">
            ♫
          </text>
        </svg>

        <p className="text-[11px] font-bold text-amber-800 pb-2">
          ¡Ánimo con el semestre 2026-B, Tigre! 🥁🐯
        </p>
      </div>
    </div>
  );
}
