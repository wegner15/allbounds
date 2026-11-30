import React from 'react';
import { Camera, Compass, Globe, Mountain, Shield, Sparkles } from 'lucide-react';

export type WhyVisitIconKey =
  | 'palm'
  | 'snorkel'
  | 'heritage'
  | 'hearts'
  | 'wildlife'
  | 'mountain'
  | 'compass'
  | 'sun'
  | 'camera'
  | 'sparkles'
  | 'waves'
  | 'star'
  | 'shield'
  | 'globe';

interface IconProps {
  className?: string;
}

const PalmIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 21c-.5-4.5.2-8.5 1.2-12" />
    <path d="M13 9c-2.8-3-6.5-3.2-9-1" />
    <path d="M13 9c-3.5-.6-6.2 1.2-7.5 3.6" />
    <path d="M13 9c2.8-3 6.5-3.2 9-1" />
    <path d="M13 9c3.5-.6 6.2 1.2 7.5 3.6" />
    <path d="M13 9c-.4-2.8-2.2-4.8-4.5-5.5" />
    <path d="M13 9c1.2-2.8 3.2-4.6 5.5-5.2" />
    <path d="M9.5 21h5.5" />
  </svg>
);

const SnorkelIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 9.5A3.5 3.5 0 0 1 7.5 6h9A3.5 3.5 0 0 1 20 9.5v2.2a3.8 3.8 0 0 1-3.8 3.8h-1.1a2.4 2.4 0 0 1-2.1-1.3l-.3-.6a.8.8 0 0 0-1.4 0l-.3.6a2.4 2.4 0 0 1-2.1 1.3H7.8A3.8 3.8 0 0 1 4 11.7V9.5Z" />
    <path d="M7.5 9.5h2.2" />
    <path d="M14.3 9.5h2.2" />
    <path d="M20 11v4.5a3.5 3.5 0 0 1-3.5 3.5H14" />
  </svg>
);

const HeritageIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3 10h18" />
    <path d="M4 10 12 4l8 6" />
    <path d="M6 10v8" />
    <path d="M10 10v8" />
    <path d="M14 10v8" />
    <path d="M18 10v8" />
    <path d="M4 18h16" />
    <path d="M2.5 21h19" />
  </svg>
);

const HeartsIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M9.5 19.2C5.2 16 2.5 13 2.5 9.4A3.9 3.9 0 0 1 6.4 5.5c1.5 0 2.7.8 3.1 2 .4-1.2 1.6-2 3.1-2a3.9 3.9 0 0 1 3.9 3.9c0 3.6-2.7 6.6-7 9.8Z" />
    <path d="M14.5 19.2c4.3-3.2 7-6.2 7-9.8a3.9 3.9 0 0 0-3.9-3.9c-1.2 0-2.3.6-2.9 1.5" />
  </svg>
);

const SunIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 2.5v2.2" />
    <path d="M12 19.3v2.2" />
    <path d="m4.9 4.9 1.6 1.6" />
    <path d="m17.5 17.5 1.6 1.6" />
    <path d="M2.5 12h2.2" />
    <path d="M19.3 12h2.2" />
    <path d="m4.9 19.1 1.6-1.6" />
    <path d="m17.5 6.5 1.6-1.6" />
  </svg>
);

const WavesIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M2.5 15.5c2.2 0 3.5-1.2 4.5-3.2 1.2-2.4 3.4-4.3 6.2-4.3 2 0 3.5 1.1 3.5 2.7 0 1.4-1.1 2.3-2.4 2.3-1.1 0-1.9-.7-1.9-1.6" />
    <path d="M2.5 15.5c2.5 0 4 1.3 6.5 1.3s4-1.3 6.5-1.3 3.8 1.1 6 1.1" />
    <path d="M2.5 19.2c2.5 0 4 1.1 6.5 1.1s4-1.1 6.5-1.1 3.8 1 6 1" />
  </svg>
);

const StarOutlineIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
  </svg>
);

const WildlifeIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="7" cy="9" r="1.7" />
    <circle cx="11" cy="6.5" r="1.7" />
    <circle cx="15.5" cy="7.5" r="1.7" />
    <circle cx="18" cy="11.5" r="1.6" />
    <path d="M12.2 11.2c-2.6 0-5.2 2.4-5.2 5.2 0 1.8 1.3 2.9 3.1 2.9 1.1 0 1.8-.4 2.5-.4s1.5.4 2.5.4c1.8 0 3.1-1.1 3.1-2.9 0-2.6-2.5-5.2-6-5.2Z" />
  </svg>
);

const FALLBACK_CYCLE: WhyVisitIconKey[] = ['palm', 'snorkel', 'heritage', 'hearts'];

const inferWhyVisitIcon = (
  explicitIcon?: string | null,
  title?: string,
  index: number = 0
): WhyVisitIconKey => {
  const normalized = explicitIcon?.trim().toLowerCase();
  const validKeys: WhyVisitIconKey[] = [
    'palm',
    'snorkel',
    'heritage',
    'hearts',
    'wildlife',
    'mountain',
    'compass',
    'sun',
    'camera',
    'sparkles',
    'waves',
    'star',
    'shield',
    'globe',
  ];

  if (normalized && validKeys.includes(normalized as WhyVisitIconKey)) {
    return normalized as WhyVisitIconKey;
  }

  const text = (title || '').toLowerCase();

  if (/(beach|coast|resort|palm|luxury|retreat|sand|unforgettable)/.test(text)) {
    return 'palm';
  }
  if (/(island|adventure|diving|snorkel|ocean|marine|sailing|reef|rafting|nile|water)/.test(text)) {
    return 'snorkel';
  }
  if (/(cultural|culture|heritage|stone town|historic|history|swahili|maasai|tradition|museum)/.test(text)) {
    return 'heritage';
  }
  if (/(romantic|honeymoon|wedding|couple|escape|love|getaway)/.test(text)) {
    return 'hearts';
  }
  if (/(wildlife|safari|big five|gorilla|migration|serengeti|primate|animal)/.test(text)) {
    return 'wildlife';
  }
  if (/(mountain|kilimanjaro|trek|hike|hills|volcan|crater|peak|forest)/.test(text)) {
    return 'mountain';
  }
  if (/(sun|sunshine|weather|climate)/.test(text)) {
    return 'sun';
  }
  if (/(wave|sea|warm indian)/.test(text)) {
    return 'waves';
  }
  if (/(safe|safety|trust|secure|shield)/.test(text)) {
    return 'shield';
  }
  if (/(world-class|star|clean|green|best|award)/.test(text)) {
    return 'star';
  }
  if (/(global|globe|world|international)/.test(text)) {
    return 'globe';
  }
  if (/(beauty|scenic|landscape|falls|photo|camera)/.test(text)) {
    return 'camera';
  }
  if (/(guide|expert|explore|hospitality|compass)/.test(text)) {
    return 'compass';
  }

  return FALLBACK_CYCLE[index % FALLBACK_CYCLE.length];
};

export const WhyVisitIcon: React.FC<{
  iconKey?: string | null;
  title?: string;
  index?: number;
  className?: string;
}> = ({ iconKey, title, index = 0, className = 'w-6 h-6' }) => {
  const resolved = inferWhyVisitIcon(iconKey, title, index);

  switch (resolved) {
    case 'palm':
      return <PalmIcon className={className} />;
    case 'snorkel':
      return <SnorkelIcon className={className} />;
    case 'heritage':
      return <HeritageIcon className={className} />;
    case 'hearts':
      return <HeartsIcon className={className} />;
    case 'wildlife':
      return <WildlifeIcon className={className} />;
    case 'mountain':
      return <Mountain className={className} strokeWidth={1.65} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} strokeWidth={1.65} aria-hidden="true" />;
    case 'sun':
      return <SunIcon className={className} />;
    case 'camera':
      return <Camera className={className} strokeWidth={1.65} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.65} aria-hidden="true" />;
    case 'waves':
      return <WavesIcon className={className} />;
    case 'star':
      return <StarOutlineIcon className={className} />;
    case 'shield':
      return <Shield className={className} strokeWidth={1.65} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} strokeWidth={1.65} aria-hidden="true" />;
    default:
      return <PalmIcon className={className} />;
  }
};
