import { useState } from 'react';
import type { InterviewerId } from '../types/interview';

interface InterviewerAvatarProps {
  interviewerId: InterviewerId;
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'call';
  isSpeaking?: boolean;
  className?: string;
}

interface IllustratedStyle {
  bgFrom: string;
  bgTo: string;
  skin: string;
  skinShadow: string;
  hair: string;
  shirt: string;
  shirtAccent: string;
  isFemale: boolean;
  glasses?: boolean;
  beard?: boolean;
  bindi?: boolean;
}

const ILLUSTRATED_PROFILES: Record<InterviewerId, IllustratedStyle> = {
  arjun: {
    bgFrom: '#F5F3FF',
    bgTo: '#EDE9FE',
    skin: '#D69F78',
    skinShadow: '#C28962',
    hair: '#1E1B2E',
    shirt: '#4C1D95',
    shirtAccent: '#7C3AED',
    isFemale: false,
  },
  tanya: {
    bgFrom: '#FDF2F8',
    bgTo: '#FCE7F3',
    skin: '#DBA57F',
    skinShadow: '#C68F6A',
    hair: '#1E1626',
    shirt: '#7E1854',
    shirtAccent: '#DB2777',
    isFemale: true,
    bindi: true,
  },
  samarth: {
    bgFrom: '#F5F3FF',
    bgTo: '#E0E7FF',
    skin: '#C88D66',
    skinShadow: '#B37852',
    hair: '#171722',
    shirt: '#1E293B',
    shirtAccent: '#6366F1',
    isFemale: false,
    beard: true,
  },
  riddhi: {
    bgFrom: '#FDF2F8',
    bgTo: '#F5F3FF',
    skin: '#D49A74',
    skinShadow: '#BF845E',
    hair: '#1C1624',
    shirt: '#6B1246',
    shirtAccent: '#A855F7',
    isFemale: true,
    glasses: true,
  },
  vivan: {
    bgFrom: '#F8FAFC',
    bgTo: '#EDE9FE',
    skin: '#C48A64',
    skinShadow: '#AE7450',
    hair: '#22212E',
    shirt: '#312E81',
    shirtAccent: '#4F46E5',
    isFemale: false,
    beard: true,
  },
  shreya: {
    bgFrom: '#FDF2F8',
    bgTo: '#EDE9FE',
    skin: '#CF9570',
    skinShadow: '#BA805B',
    hair: '#1B1624',
    shirt: '#581C87',
    shirtAccent: '#9333EA',
    isFemale: true,
    bindi: true,
  },
};

function IllustratedIndianPortrait({
  interviewerId,
  name,
}: {
  interviewerId: InterviewerId;
  name: string;
}) {
  const p = ILLUSTRATED_PROFILES[interviewerId];
  const gradId = `portrait-bg-${interviewerId}`;

  return (
    <svg
      viewBox="0 0 160 160"
      className="h-full w-full"
      role="img"
      aria-label={`${name} portrait`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.bgFrom} />
          <stop offset="100%" stopColor={p.bgTo} />
        </linearGradient>
      </defs>

      <rect width="160" height="160" fill={`url(#${gradId})`} />
      <circle cx="132" cy="28" r="34" fill="#FFFFFF" opacity="0.35" />
      <circle cx="24" cy="138" r="28" fill="#FFFFFF" opacity="0.3" />

      {/* Back hair for female personas */}
      {p.isFemale && (
        <path
          d="M44 74 C42 40, 62 24, 80 24 C98 24, 118 40, 116 74 L120 124 C112 132, 48 132, 40 124 Z"
          fill={p.hair}
        />
      )}

      {/* Shoulders & Shirt */}
      <path
        d="M24 160 C28 124, 50 112, 80 112 C110 112, 132 124, 136 160 Z"
        fill={p.shirt}
      />
      {/* Collar / neckline detail */}
      <path
        d={
          p.isFemale
            ? 'M64 113 Q80 128 96 113 L91 128 Q80 135 69 128 Z'
            : 'M65 113 L80 132 L95 113 L89 111 L80 122 L71 111 Z'
        }
        fill={p.shirtAccent}
        opacity="0.85"
      />

      {/* Neck */}
      <rect x="69" y="96" width="22" height="22" rx="9" fill={p.skinShadow} />

      {/* Ears */}
      <circle cx="49" cy="74" r="6.5" fill={p.skin} />
      <circle cx="111" cy="74" r="6.5" fill={p.skin} />

      {/* Head */}
      <rect x="51" y="36" width="58" height="69" rx="28" fill={p.skin} />

      {/* Front Hair */}
      {p.isFemale ? (
        <path
          d="M49 67 C48 40, 64 26, 80 26 C96 26, 112 40, 111 67 C106 52, 95 45, 81 45 C68 45, 56 52, 49 67 Z"
          fill={p.hair}
        />
      ) : (
        <path
          d="M50 64 C49 38, 63 28, 80 28 C98 28, 111 39, 110 64 C105 51, 95 45, 80 45 C65 45, 55 51, 50 64 Z"
          fill={p.hair}
        />
      )}

      {/* Subtle Bindi for warmth */}
      {p.bindi && <circle cx="80" cy="61" r="1.9" fill="#7E1854" />}

      {/* Eyebrows */}
      <path
        d="M62 63 Q67 60 73 62"
        stroke={p.hair}
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M87 62 Q93 60 98 63"
        stroke={p.hair}
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />

      {/* Eyes */}
      <circle cx="68" cy="70" r="2.7" fill="#1E1B2E" />
      <circle cx="92" cy="70" r="2.7" fill="#1E1B2E" />
      <circle cx="68.9" cy="69.1" r="0.8" fill="#FFFFFF" />
      <circle cx="92.9" cy="69.1" r="0.8" fill="#FFFFFF" />

      {/* Optional Glasses */}
      {p.glasses && (
        <g stroke="#3B0764" strokeWidth="1.9" fill="rgba(255,255,255,0.18)">
          <rect x="59" y="64.5" width="17" height="11" rx="4" />
          <rect x="84" y="64.5" width="17" height="11" rx="4" />
          <line x1="76" y1="70" x2="84" y2="70" />
        </g>
      )}

      {/* Soft Nose */}
      <path
        d="M80 71 L78.5 80 Q80 82 82 80"
        stroke={p.skinShadow}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Optional Neat Beard */}
      {p.beard && (
        <path
          d="M55 82 C57 99, 68 106, 80 106 C92 106, 103 99, 105 82 C100 91, 91 95, 80 95 C69 95, 60 91, 55 82 Z"
          fill={p.hair}
          opacity="0.72"
        />
      )}

      {/* Warm friendly smile */}
      <path
        d="M71 87 Q80 94 89 87"
        stroke={p.beard ? '#FCE7F3' : '#7C2D12'}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

const SIZE_CLASSES: Record<NonNullable<InterviewerAvatarProps['size']>, string> = {
  xs: 'h-9 w-9 rounded-full',
  sm: 'h-11 w-11 rounded-full',
  md: 'h-14 w-14 rounded-2xl',
  lg: 'h-20 w-20 rounded-2xl',
  call: 'h-full w-full rounded-2xl',
};

export default function InterviewerAvatar({
  interviewerId,
  name,
  src,
  size = 'md',
  isSpeaking = false,
  className = '',
}: InterviewerAvatarProps) {
  const defaultPath =
    src ??
    (size === 'call'
      ? `/avatars/call-${interviewerId}.jpg`
      : `/avatars/${interviewerId}.jpg`);
  const fallbackProfilePath = `/avatars/${interviewerId}.jpg`;
  const [stage, setStage] = useState<'primary' | 'profile' | 'svg'>('primary');

  const haloClasses = isSpeaking
    ? 'ring-2 ring-[#7C3AED]/60 shadow-lg shadow-[#7E1854]/20'
    : 'ring-1 ring-slate-200/90';

  const activeSrc = stage === 'primary' ? defaultPath : fallbackProfilePath;
  const imgPositionClass =
    size === 'call' ? 'object-cover object-[50%_20%]' : 'object-cover object-top';

  return (
    <div
      className={`relative overflow-hidden bg-[#FDF2F8] transition-all duration-500 ${SIZE_CLASSES[size]} ${haloClasses} ${className}`}
    >
      <div
        className={`h-full w-full transition-transform duration-700 ${
          isSpeaking ? 'animate-call-breathe' : 'scale-100'
        }`}
      >
        {stage !== 'svg' ? (
          <img
            src={activeSrc}
            alt={`${name} — AI Interviewer`}
            onError={() => {
              if (stage === 'primary' && defaultPath !== fallbackProfilePath) {
                setStage('profile');
              } else {
                setStage('svg');
              }
            }}
            className={`h-full w-full ${imgPositionClass}`}
            loading="eager"
          />
        ) : (
          <IllustratedIndianPortrait interviewerId={interviewerId} name={name} />
        )}
      </div>
    </div>
  );
}
