import { useId } from "react";

// Pure inline SVG sports-card frames on the 750 × 1050 (5:7) Nano canvas.
// Uses only clean SVG gradients, paths, strokes, and polygons (no <filter>
// primitives) so html2canvas exports match the on-screen render 1:1.

const STAR_PATH =
  "M0,-12 L3.1,-3.8 L11.8,-3.8 L4.8,1.5 L7.4,10 L0,4.8 L-7.4,10 L-4.8,1.5 L-11.8,-3.8 L-3.1,-3.8 Z";

function SignatureFrame({ id, side, accent }) {
  if (side === "back") {
    return (
      <>
        <defs>
          <linearGradient id={`${id}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f3d47a" />
            <stop offset="50%" stopColor={accent} />
            <stop offset="100%" stopColor="#7a5410" />
          </linearGradient>
        </defs>
        <rect x="14" y="14" width="722" height="1022" rx="14" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="6" />
        <rect x="26" y="26" width="698" height="998" rx="8" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
        <path d="M14,70 L14,14 L70,14" fill="none" stroke="#f6dfa0" strokeWidth="8" />
        <path d="M736,70 L736,14 L680,14" fill="none" stroke="#f6dfa0" strokeWidth="8" />
        <path d="M14,980 L14,1036 L70,1036" fill="none" stroke="#f6dfa0" strokeWidth="8" />
        <path d="M736,980 L736,1036 L680,1036" fill="none" stroke="#f6dfa0" strokeWidth="8" />
      </>
    );
  }

  return (
    <>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5db8c" />
          <stop offset="48%" stopColor={accent} />
          <stop offset="100%" stopColor="#6e4b0e" />
        </linearGradient>
        <linearGradient id={`${id}-plate`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#121216" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#1e1c18" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {/* Outer metallic bevel */}
      <rect x="12" y="12" width="726" height="1026" rx="14" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="8" />
      <rect x="25" y="25" width="700" height="1000" rx="8" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="2" />

      {/* Top header ribbon */}
      <polygon points="25,25 560,25 536,84 25,84" fill="#0d0d11" fillOpacity="0.72" />
      <line x1="25" y1="84" x2="536" y2="84" stroke={`url(#${id}-gold)`} strokeWidth="2.5" />

      {/* Corner metallic brackets */}
      <path d="M12,76 L12,12 L76,12" fill="none" stroke="#fae5a5" strokeWidth="9" />
      <path d="M738,76 L738,12 L674,12" fill="none" stroke="#fae5a5" strokeWidth="9" />
      <path d="M12,974 L12,1038 L76,1038" fill="none" stroke="#fae5a5" strokeWidth="9" />
      <path d="M738,974 L738,1038 L674,1038" fill="none" stroke="#fae5a5" strokeWidth="9" />

      {/* Angled nameplate bar */}
      <polygon points="25,648 725,648 725,754 25,754" fill={`url(#${id}-plate)`} />
      <polygon points="25,648 725,648 712,658 25,658" fill={`url(#${id}-gold)`} />
      <line x1="25" y1="754" x2="725" y2="754" stroke={accent} strokeOpacity="0.6" strokeWidth="2" />

      {/* Bottom edition rule */}
      <line x1="38" y1="956" x2="712" y2="956" stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />
    </>
  );
}

function ClassicFrame({ id, side, accent }) {
  if (side === "back") {
    return (
      <>
        <rect x="10" y="10" width="730" height="1030" fill="none" stroke="#f3ead8" strokeWidth="16" />
        <rect x="22" y="22" width="706" height="1006" fill="none" stroke={accent} strokeWidth="3" />
        <rect x="30" y="30" width="690" height="990" fill="none" stroke="#f3ead8" strokeOpacity="0.3" strokeWidth="1.5" />
      </>
    );
  }

  return (
    <>
      <defs>
        <linearGradient id={`${id}-navy`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0b1d38" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#142d52" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Vintage Topps-style cream outer border */}
      <rect x="10" y="10" width="730" height="1030" fill="none" stroke="#f3ead8" strokeWidth="18" />
      <rect x="22" y="22" width="706" height="1006" fill="none" stroke={accent} strokeWidth="3.5" />

      {/* Classic top pennant banner */}
      <polygon points="22,22 575,22 548,86 22,86" fill={`url(#${id}-navy)`} />
      <polyline points="22,86 548,86 575,22" fill="none" stroke={accent} strokeWidth="3" />

      {/* Jersey number circular medallion */}
      <circle cx="672" cy="54" r="36" fill="#0b1d38" stroke={accent} strokeWidth="3.5" />
      <circle cx="672" cy="54" r="30" fill="none" stroke="#f3ead8" strokeOpacity="0.45" strokeWidth="1.2" />

      {/* Vintage nameplate divider */}
      <rect x="22" y="672" width="706" height="10" fill={accent} />
      <line x1="22" y1="686" x2="728" y2="686" stroke="#f3ead8" strokeOpacity="0.5" strokeWidth="2" />
    </>
  );
}

function ModernChromeFrame({ id, side, accent }) {
  if (side === "back") {
    return (
      <>
        <defs>
          <linearGradient id={`${id}-chrome`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e8e8ee" />
            <stop offset="45%" stopColor="#8d909c" />
            <stop offset="75%" stopColor={accent} />
            <stop offset="100%" stopColor="#d8d8e0" />
          </linearGradient>
        </defs>
        <polygon
          points="32,14 718,14 736,32 736,1018 718,1036 32,1036 14,1018 14,32"
          fill="none"
          stroke={`url(#${id}-chrome)`}
          strokeWidth="6"
        />
        <line x1="28" y1="96" x2="722" y2="96" stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />
      </>
    );
  }

  return (
    <>
      <defs>
        <linearGradient id={`${id}-chrome`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f2f3f7" />
          <stop offset="35%" stopColor="#868a96" />
          <stop offset="65%" stopColor={accent} />
          <stop offset="100%" stopColor="#e4e6ec" />
        </linearGradient>
        <linearGradient id={`${id}-shard`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* Chamfered Prizm / Chrome outer frame */}
      <polygon
        points="34,12 716,12 738,34 738,1016 716,1038 34,1038 12,1016 12,34"
        fill="none"
        stroke={`url(#${id}-chrome)`}
        strokeWidth="8"
      />

      {/* Geometric prism corner shards */}
      <polygon points="12,12 130,12 12,130" fill={`url(#${id}-shard)`} opacity="0.28" />
      <polygon points="738,12 620,12 738,130" fill={`url(#${id}-shard)`} opacity="0.28" />
      <polygon points="12,1038 130,1038 12,920" fill={`url(#${id}-shard)`} opacity="0.22" />
      <polygon points="738,1038 620,1038 738,920" fill={`url(#${id}-shard)`} opacity="0.22" />

      {/* Sleek diagonal divider below photo */}
      <polygon points="16,608 734,608 734,638 16,658" fill="#101015" fillOpacity="0.92" />
      <line x1="16" y1="608" x2="734" y2="608" stroke={`url(#${id}-chrome)`} strokeWidth="4" />
      <line x1="16" y1="658" x2="734" y2="638" stroke={accent} strokeWidth="3" />
    </>
  );
}

function RecruitingFrame({ id, side, accent }) {
  if (side === "back") {
    return (
      <>
        <rect x="14" y="14" width="722" height="1022" rx="8" fill="none" stroke="#18181b" strokeOpacity="0.18" strokeWidth="4" />
        <rect x="24" y="24" width="702" height="1002" rx="4" fill="none" stroke={accent} strokeWidth="2" />
      </>
    );
  }

  return (
    <>
      <rect x="12" y="12" width="726" height="1026" rx="10" fill="none" stroke="#18181b" strokeOpacity="0.14" strokeWidth="6" />
      <rect x="22" y="22" width="706" height="1006" rx="6" fill="none" stroke={accent} strokeWidth="2.5" />
      {/* Clean collector top strip */}
      <rect x="22" y="22" width="706" height="58" fill="#ffffff" fillOpacity="0.88" />
      <line x1="22" y1="80" x2="728" y2="80" stroke={accent} strokeWidth="2" />
      {/* Structured stat-bar top rule */}
      <line x1="22" y1="588" x2="728" y2="588" stroke={accent} strokeWidth="3.5" />
    </>
  );
}

function AllStarFrame({ id, side, accent }) {
  if (side === "back") {
    return (
      <>
        <rect x="14" y="14" width="722" height="1022" rx="14" fill="none" stroke={accent} strokeWidth="6" />
        <rect x="26" y="26" width="698" height="998" rx="8" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="2" />
        <g transform="translate(46,46)" fill={accent}><path d={STAR_PATH} /></g>
        <g transform="translate(704,46)" fill={accent}><path d={STAR_PATH} /></g>
        <g transform="translate(46,1004)" fill={accent}><path d={STAR_PATH} /></g>
        <g transform="translate(704,1004)" fill={accent}><path d={STAR_PATH} /></g>
      </>
    );
  }

  return (
    <>
      <defs>
        <linearGradient id={`${id}-star`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff0b3" />
          <stop offset="50%" stopColor={accent} />
          <stop offset="100%" stopColor="#8c6414" />
        </linearGradient>
      </defs>

      <rect x="12" y="12" width="726" height="1026" rx="14" fill="none" stroke={`url(#${id}-star)`} strokeWidth="8" />
      <rect x="25" y="25" width="700" height="1000" rx="8" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />

      {/* Top star banner */}
      <polygon points="25,25 565,25 540,84 25,84" fill="#081c11" fillOpacity="0.82" />
      <line x1="25" y1="84" x2="540" y2="84" stroke={`url(#${id}-star)`} strokeWidth="3" />

      {/* Star-studded nameplate divider */}
      <rect x="25" y="630" width="700" height="12" fill={`url(#${id}-star)`} />
      <g transform="translate(690,636) scale(0.95)" fill="#06170e"><path d={STAR_PATH} /></g>
      <g transform="translate(650,636) scale(0.75)" fill="#06170e"><path d={STAR_PATH} /></g>
      <g transform="translate(616,636) scale(0.6)" fill="#06170e"><path d={STAR_PATH} /></g>

      {/* Bottom corner stars */}
      <g transform="translate(702,1002) scale(1.1)" fill={accent}><path d={STAR_PATH} /></g>
    </>
  );
}

function RecordHolderFrame({ id, side, accent }) {
  if (side === "back") {
    return (
      <>
        <rect x="14" y="14" width="722" height="1022" rx="12" fill="none" stroke={accent} strokeWidth="6" />
        <rect x="26" y="26" width="698" height="998" rx="6" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
      </>
    );
  }

  return (
    <>
      <defs>
        <linearGradient id={`${id}-banner`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbe39b" />
          <stop offset="50%" stopColor={accent} />
          <stop offset="100%" stopColor="#855b14" />
        </linearGradient>
      </defs>

      {/* Championship double border */}
      <rect x="12" y="12" width="726" height="1026" rx="12" fill="none" stroke={`url(#${id}-banner)`} strokeWidth="8" />
      <rect x="26" y="26" width="698" height="998" rx="6" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="2" />

      {/* Top banner header */}
      <polygon points="26,26 570,26 544,84 26,84" fill="#2a080e" fillOpacity="0.86" />
      <line x1="26" y1="84" x2="544" y2="84" stroke={`url(#${id}-banner)`} strokeWidth="3" />

      {/* Bold championship plaque divider */}
      <polygon points="26,567 724,567 724,585 26,585" fill={`url(#${id}-banner)`} />
      <line x1="26" y1="592" x2="724" y2="592" stroke={accent} strokeOpacity="0.45" strokeWidth="1.5" />

      {/* Corner chevrons */}
      <polyline points="26,950 58,950 26,982" fill={accent} opacity="0.4" />
      <polyline points="724,950 692,950 724,982" fill={accent} opacity="0.4" />
    </>
  );
}

export default function CardFrame({ themeKey = "bw_signature", side = "front", accent = "#b4841d" }) {
  const uid = useId().replace(/:/g, "");

  let content;
  switch (themeKey) {
    case "classic_baseball":
      content = <ClassicFrame id={uid} side={side} accent={accent} />;
      break;
    case "modern_baseball":
      content = <ModernChromeFrame id={uid} side={side} accent={accent} />;
      break;
    case "recruiting_showcase":
      content = <RecruitingFrame id={uid} side={side} accent={accent} />;
      break;
    case "all_star":
      content = <AllStarFrame id={uid} side={side} accent={accent} />;
      break;
    case "record_holder":
      content = <RecordHolderFrame id={uid} side={side} accent={accent} />;
      break;
    case "bw_signature":
    default:
      content = <SignatureFrame id={uid} side={side} accent={accent} />;
      break;
  }

  return (
    <svg
      viewBox="0 0 750 1050"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ zIndex: 3 }}
    >
      {content}
    </svg>
  );
}
