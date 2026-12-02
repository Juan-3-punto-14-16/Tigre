export function HappyTigerIllustration() {
  return (
    <svg
      viewBox="0 0 280 240"
      className="w-56 h-48 mx-auto drop-shadow-sm"
      role="img"
      aria-label="Ilustración de tigre feliz con ojos de billete sin adeudos"
    >
      {/* Floating bank notes */}
      <g transform="translate(22 30) rotate(-18)">
        <rect width="46" height="24" rx="5" fill="#86EFAC" stroke="#15803D" strokeWidth="2.5" />
        <circle cx="23" cy="12" r="6" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.5" />
        <text x="23" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15803D">
          $
        </text>
      </g>
      <g transform="translate(208 24) rotate(16)">
        <rect width="46" height="24" rx="5" fill="#86EFAC" stroke="#15803D" strokeWidth="2.5" />
        <circle cx="23" cy="12" r="6" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.5" />
        <text x="23" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15803D">
          $
        </text>
      </g>
      <g transform="translate(216 146) rotate(-12)">
        <rect width="42" height="22" rx="5" fill="#BBF7D0" stroke="#15803D" strokeWidth="2" />
        <text x="21" y="15" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15803D">
          $
        </text>
      </g>
      <g transform="translate(18 152) rotate(14)">
        <rect width="42" height="22" rx="5" fill="#BBF7D0" stroke="#15803D" strokeWidth="2" />
        <text x="21" y="15" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15803D">
          $
        </text>
      </g>

      {/* Soft cream aura */}
      <circle cx="140" cy="126" r="88" fill="#FDE68A" opacity="0.65" />

      {/* Ears */}
      <circle cx="82" cy="64" r="24" fill="#F59E0B" stroke="#78350F" strokeWidth="4" />
      <circle cx="82" cy="64" r="12" fill="#FEF3C7" />
      <circle cx="198" cy="64" r="24" fill="#F59E0B" stroke="#78350F" strokeWidth="4" />
      <circle cx="198" cy="64" r="12" fill="#FEF3C7" />

      {/* Tiger Head */}
      <ellipse cx="140" cy="124" rx="76" ry="68" fill="#F59E0B" stroke="#78350F" strokeWidth="4.5" />

      {/* Cheeks */}
      <ellipse cx="98" cy="144" rx="28" ry="22" fill="#FEF3C7" />
      <ellipse cx="182" cy="144" rx="28" ry="22" fill="#FEF3C7" />
      <ellipse cx="140" cy="150" rx="46" ry="30" fill="#FEF3C7" />

      {/* Tiger Stripes */}
      <path d="M132 58 L140 76 L148 58" fill="#78350F" />
      <path d="M116 62 L124 75 L128 60" fill="#78350F" />
      <path d="M164 62 L156 75 L152 60" fill="#78350F" />
      <path d="M67 110 L86 116 L69 124" fill="#78350F" />
      <path d="M213 110 L194 116 L211 124" fill="#78350F" />

      {/* Dollar-bill Eyes */}
      <g transform="translate(88 92)">
        <rect width="36" height="26" rx="6" fill="#4ADE80" stroke="#14532D" strokeWidth="3" />
        <rect x="4" y="4" width="28" height="18" rx="3" fill="#BBF7D0" />
        <text x="18" y="19" textAnchor="middle" fontSize="16" fontWeight="900" fill="#15803D">
          $
        </text>
      </g>
      <g transform="translate(156 92)">
        <rect width="36" height="26" rx="6" fill="#4ADE80" stroke="#14532D" strokeWidth="3" />
        <rect x="4" y="4" width="28" height="18" rx="3" fill="#BBF7D0" />
        <text x="18" y="19" textAnchor="middle" fontSize="16" fontWeight="900" fill="#15803D">
          $
        </text>
      </g>

      {/* Nose */}
      <path
        d="M128 130 Q140 124 152 130 L140 144 Z"
        fill="#FB7185"
        stroke="#78350F"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Big Happy Smile */}
      <path
        d="M116 150 Q140 174 164 150"
        fill="#FFFFFF"
        stroke="#78350F"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M140 144 L140 154"
        stroke="#78350F"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Sparkles */}
      <path d="M56 84 L60 74 L64 84 L74 88 L64 92 L60 102 L56 92 L46 88 Z" fill="#F59E0B" />
      <path d="M222 86 L225 78 L228 86 L236 89 L228 92 L225 100 L222 92 L214 89 Z" fill="#F59E0B" />
    </svg>
  );
}
