import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type {
  WhyVisitBottomHighlight,
  WhyVisitConfig,
  WhyVisitHighlight,
} from '../../../lib/types/api';
import { getImageUrlWithFallback, IMAGE_VARIANTS } from '../../../utils/imageUtils';
import { WhyVisitIcon } from './WhyVisitIcons';

export interface WhyVisitSectionProps {
  countryName: string;
  countrySlug?: string;
  description?: string;
  highlights?: WhyVisitHighlight[] | null;
  whyVisitConfig?: WhyVisitConfig | null;
  fallbackImageId?: string | null;
}

const CARD_FALLBACK_GRADIENTS = [
  'from-[#CBE9F2] via-[#E5F2EE] to-[#F7E9CF]',
  'from-[#B7E1EC] via-[#D4EFF3] to-[#E8F4F0]',
  'from-[#EFE3CF] via-[#F4ECDC] to-[#D8EAEB]',
  'from-[#F6DEC4] via-[#F7E8D4] to-[#DCECF0]',
];

const COASTAL_DESTINATIONS = [
  'zanzibar',
  'kenya',
  'tanzania',
  'seychelles',
  'mauritius',
  'maldives',
  'mozambique',
  'madagascar',
];

const getDefaultHighlights = (name: string): WhyVisitHighlight[] => {
  const lowerName = name.toLowerCase();
  if (lowerName.includes('zanzibar')) {
    return [
      {
        title: 'Beach Luxury',
        desc: 'Beautiful beaches, luxury resorts & island retreats.',
        icon: 'palm',
      },
      {
        title: 'Island Adventures',
        desc: 'Snorkelling, diving, sailing & ocean experiences.',
        icon: 'snorkel',
      },
      {
        title: 'Cultural Heritage',
        desc: 'Stone Town, Swahili culture & historic wonders.',
        icon: 'heritage',
      },
      {
        title: 'Romantic Escapes',
        desc: "Perfect honeymoons, weddings & couples' getaways.",
        icon: 'hearts',
      },
    ];
  }
  if (lowerName.includes('kenya')) {
    return [
      {
        title: 'The Big Five',
        desc: 'Experience world-class wildlife sightings in the Maasai Mara.',
        icon: 'wildlife',
      },
      {
        title: 'Stunning Coastline',
        desc: 'Pristine white-sand beaches along the Indian Ocean.',
        icon: 'palm',
      },
      {
        title: 'Cultural Heritage',
        desc: 'Interact with the iconic Maasai and Samburu people.',
        icon: 'heritage',
      },
      {
        title: 'Adventure Hub',
        desc: 'From hiking Mt. Kenya to hot air balloon safaris.',
        icon: 'mountain',
      },
    ];
  }
  if (lowerName.includes('tanzania')) {
    return [
      {
        title: 'Serengeti Migration',
        desc: 'Witness the greatest wildlife show on earth.',
        icon: 'wildlife',
      },
      {
        title: 'Mount Kilimanjaro',
        desc: "Trek the roof of Africa, the continent's highest peak.",
        icon: 'mountain',
      },
      {
        title: 'Zanzibar Archipelago',
        desc: 'Exotic spice islands with rich history and turquoise waters.',
        icon: 'palm',
      },
      {
        title: 'Ngorongoro Crater',
        desc: 'A unique volcanic caldera teeming with diverse wildlife.',
        icon: 'camera',
      },
    ];
  }
  if (lowerName.includes('uganda')) {
    return [
      {
        title: 'Gorilla Trekking',
        desc: 'An intimate encounter with mountain gorillas in Bwindi.',
        icon: 'wildlife',
      },
      {
        title: 'Source of the Nile',
        desc: 'Adventure capital at Jinja with world-class rafting.',
        icon: 'snorkel',
      },
      {
        title: 'Primate Capital',
        desc: 'Kibale Forest is home to the highest density of primates.',
        icon: 'sparkles',
      },
      {
        title: 'Murchison Falls',
        desc: 'Where the Nile squeezes through a narrow gorge.',
        icon: 'camera',
      },
    ];
  }
  if (lowerName.includes('rwanda')) {
    return [
      {
        title: 'Land of a Thousand Hills',
        desc: 'Breathtaking landscapes and volcanic vistas.',
        icon: 'mountain',
      },
      {
        title: 'Mountain Gorillas',
        desc: 'Premier destination for luxury gorilla trekking.',
        icon: 'wildlife',
      },
      {
        title: 'Clean & Green',
        desc: 'Experience one of the cleanest and safest countries in Africa.',
        icon: 'star',
      },
      {
        title: 'Nyungwe Forest',
        desc: 'Ancient rainforest with canopy walks and chimpanzees.',
        icon: 'compass',
      },
    ];
  }

  return [
    {
      title: 'Unique Culture',
      desc: 'Immerse yourself in local traditions and authentic experiences.',
      icon: 'heritage',
    },
    {
      title: 'Natural Beauty',
      desc: 'Discover breathtaking landscapes and diverse ecosystems.',
      icon: 'palm',
    },
    {
      title: 'Wildlife Adventures',
      desc: 'Encounter iconic animals in their natural habitats.',
      icon: 'wildlife',
    },
    {
      title: 'Expert Local Guides',
      desc: 'Gain deep insights from our knowledgeable professional team.',
      icon: 'compass',
    },
  ];
};

const getDefaultBottomHighlights = (countryName: string): WhyVisitBottomHighlight[] => {
  const lower = countryName.toLowerCase();
  const isCoastal = COASTAL_DESTINATIONS.some((key) => lower.includes(key));

  return [
    { icon: 'sun', label: 'Year-Round Sunshine' },
    isCoastal
      ? { icon: 'waves', label: 'Warm Indian Ocean' }
      : { icon: 'compass', label: 'Warm Hospitality' },
    { icon: 'star', label: 'World-Class Resorts' },
    { icon: 'palm', label: 'Unforgettable Memories' },
  ];
};

const isInternalRoute = (url: string): boolean => url.startsWith('/') && !url.startsWith('//');

const SmartActionLink: React.FC<{
  href: string;
  className: string;
  children: React.ReactNode;
}> = ({ href, className, children }) => {
  if (isInternalRoute(href)) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }

  const isExternal = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      className={className}
      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
};

const WhyVisitSection: React.FC<WhyVisitSectionProps> = ({
  countryName,
  countrySlug,
  highlights,
  whyVisitConfig,
  fallbackImageId,
}) => {
  const [backdropStage, setBackdropStage] = useState<'large' | 'medium' | 'public' | 'failed'>('large');
  const [cardImageStage, setCardImageStage] = useState<Record<string, 'medium' | 'public' | 'failed'>>({});

  const displayHighlights =
    highlights && highlights.length > 0 ? highlights : getDefaultHighlights(countryName);

  const bottomHighlights =
    whyVisitConfig?.bottom_highlights && whyVisitConfig.bottom_highlights.length > 0
      ? whyVisitConfig.bottom_highlights.filter((item) => item.label?.trim())
      : getDefaultBottomHighlights(countryName);

  const eyebrow = (whyVisitConfig?.eyebrow?.trim() || countryName).toUpperCase();
  const heading = whyVisitConfig?.title?.trim() || `Why Visit ${countryName}?`;
  const subtitle =
    whyVisitConfig?.subtitle?.trim() || 'A dream destination for every traveller';
  const ctaLabel =
    whyVisitConfig?.cta_label?.trim() || `Plan Your ${countryName} Holiday`;
  const ctaUrl =
    whyVisitConfig?.cta_url?.trim() ||
    (countrySlug ? `/destinations/${countrySlug}/book/` : '/contact');

  const backdropImageId =
    whyVisitConfig?.background_image_id?.trim() || fallbackImageId?.trim() || null;

  useEffect(() => {
    setBackdropStage('large');
  }, [backdropImageId]);

  const showBackdropImage = Boolean(backdropImageId) && backdropStage !== 'failed';
  const backdropVariant =
    backdropStage === 'large'
      ? IMAGE_VARIANTS.LARGE
      : backdropStage === 'medium'
        ? IMAGE_VARIANTS.MEDIUM
        : IMAGE_VARIANTS.PUBLIC;

  return (
    <section
      className="relative overflow-hidden rounded-3xl bg-[#FAF7F2] shadow-[0_16px_48px_-16px_rgba(15,41,55,0.12)] border border-stone-200/70"
      aria-labelledby="why-visit-heading"
    >
      {/* Scenic Top Backdrop */}
      <div
        className="absolute inset-x-0 top-0 h-[340px] sm:h-[380px] lg:h-[430px] pointer-events-none select-none overflow-hidden"
        aria-hidden="true"
      >
        {showBackdropImage ? (
          <>
            <img
              src={getImageUrlWithFallback(backdropImageId, backdropVariant)}
              alt=""
              loading="lazy"
              onError={() =>
                setBackdropStage((prev) =>
                  prev === 'large' ? 'medium' : prev === 'medium' ? 'public' : 'failed'
                )
              }
              className="w-full h-full object-cover object-center"
            />
            {/* Multi-stop wash for crisp typography and seamless cream transition */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(250,247,242,0.52) 0%, rgba(250,247,242,0.32) 38%, rgba(250,247,242,0.72) 74%, #FAF7F2 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 68% 55% at 50% 24%, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.22) 55%, rgba(255,255,255,0) 80%)',
              }}
            />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#D7ECF4] via-[#ECF5F3] to-[#FAF7F2]" />
        )}
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-11 sm:pt-14 lg:pt-16 pb-10 sm:pb-12">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 lg:mb-12">
          {/* Flanked Eyebrow */}
          <div className="inline-flex items-center justify-center gap-3 sm:gap-4 mb-2.5">
            <span className="w-12 sm:w-20 h-px bg-[#0F2937]/30" aria-hidden="true" />
            <span className="text-[11px] sm:text-xs font-semibold tracking-[0.26em] text-[#1A3647] uppercase">
              {eyebrow}
            </span>
            <span className="w-12 sm:w-20 h-px bg-[#0F2937]/30" aria-hidden="true" />
          </div>

          {/* Main Heading */}
          <h2
            id="why-visit-heading"
            className="font-playfair font-bold text-3xl sm:text-5xl lg:text-[3.35rem] leading-[1.12] tracking-tight text-[#0D2535]"
          >
            {heading}
          </h2>

          {/* Italic Gold Subtitle */}
          <p className="font-playfair italic text-lg sm:text-xl md:text-[1.35rem] text-[#9A7427] mt-2.5">
            {subtitle}
          </p>

          {/* Decorative Gold Flourish */}
          <div className="flex justify-center mt-2.5" aria-hidden="true">
            <svg
              viewBox="0 0 120 16"
              fill="none"
              className="w-24 sm:w-28 h-4 text-[#B78B32]"
            >
              <path
                d="M4 10.5C22 3.5 41 2.5 60 8C79 13.5 98 12.5 116 5.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M28 11.5C41 7.5 52 7.5 63 10.5C74 13.5 84 12.8 94 9.2"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>
          </div>
        </div>

        {/* 4-Column Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
          {displayHighlights.map((item, index) => {
            const trimmedImageId = item.image_id?.trim() || '';
            const cardImageKey = `${index}:${trimmedImageId}`;
            const stage = cardImageStage[cardImageKey] || 'medium';
            const cardHasImage = Boolean(trimmedImageId) && stage !== 'failed';
            const cardVariant =
              stage === 'medium' ? IMAGE_VARIANTS.MEDIUM : IMAGE_VARIANTS.PUBLIC;
            const cardLinkUrl =
              item.link_url?.trim() ||
              (countrySlug ? `/packages/?country=${countrySlug}` : '#packages');
            const cardLinkLabel = item.link_label?.trim() || 'Learn More';
            const fallbackGradient =
              CARD_FALLBACK_GRADIENTS[index % CARD_FALLBACK_GRADIENTS.length];

            return (
              <article
                key={`${item.title}-${index}`}
                className="group rounded-2xl bg-white shadow-[0_12px_32px_-8px_rgba(15,41,55,0.12)] border border-white/80 overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_-10px_rgba(15,41,55,0.16)]"
              >
                {/* Top Photo with White Frame & Convex Bottom Arch */}
                <div className="p-1.5 pb-0 bg-white">
                  <div className="relative h-44 sm:h-48 w-full overflow-hidden rounded-t-[12px]">
                    {cardHasImage ? (
                      <img
                        src={getImageUrlWithFallback(trimmedImageId, cardVariant)}
                        alt={item.title}
                        loading="lazy"
                        onError={() =>
                          setCardImageStage((prev) => ({
                            ...prev,
                            [cardImageKey]: prev[cardImageKey] === 'public' ? 'failed' : 'public',
                          }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className={`w-full h-full bg-gradient-to-br ${fallbackGradient} relative`}
                      >
                        <div
                          className="absolute inset-0 opacity-60"
                          style={{
                            background:
                              'radial-gradient(circle at 75% 25%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 58%)',
                          }}
                        />
                      </div>
                    )}

                    {/* Gentle Upward Convex White Arch */}
                    <svg
                      viewBox="0 0 360 36"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="absolute -bottom-px left-0 w-full h-7 sm:h-8 pointer-events-none"
                    >
                      <path d="M0,30 Q180,-4 360,30 L360,36 L0,36 Z" fill="#FFFFFF" />
                    </svg>
                  </div>
                </div>

                {/* Overlapping Circular Icon Badge */}
                <div className="w-14 h-14 rounded-full bg-[#FDF5E2] ring-4 ring-white shadow-sm -mt-7 relative z-10 mx-auto flex items-center justify-center text-[#0D4A5A]">
                  <WhyVisitIcon
                    iconKey={item.icon}
                    title={item.title}
                    index={index}
                    className="w-7 h-7"
                  />
                </div>

                {/* Card Body */}
                <div className="px-5 pt-3 pb-6 flex flex-col items-center text-center flex-grow">
                  <h3 className="font-playfair font-bold text-lg sm:text-[1.22rem] text-[#0F2937] leading-snug mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#4A5568] leading-relaxed mb-5 flex-grow">
                    {item.desc}
                  </p>
                  <SmartActionLink
                    href={cardLinkUrl}
                    className="mt-auto inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[#0D4A5A] hover:text-[#083542] transition-colors group/link"
                  >
                    <span className="border-b border-[#0D4A5A]/50 group-hover/link:border-[#083542] pb-0.5">
                      {cardLinkLabel}
                    </span>
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </SmartActionLink>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Highlight Strip + CTA Pill */}
        <div className="mt-8 lg:mt-10 flex flex-col xl:flex-row items-center justify-between gap-4">
          {bottomHighlights.length > 0 && (
            <div className="w-full xl:flex-1 bg-white/95 backdrop-blur-sm rounded-2xl xl:rounded-full shadow-[0_8px_24px_-6px_rgba(15,41,55,0.08)] border border-stone-200/70 px-5 sm:px-7 py-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-row md:items-center md:justify-between gap-3 md:gap-0">
                {bottomHighlights.map((highlight, idx) => (
                  <React.Fragment key={`${highlight.label}-${idx}`}>
                    <div className="flex items-center justify-start md:justify-center gap-2.5 min-w-0">
                      <WhyVisitIcon
                        iconKey={highlight.icon}
                        title={highlight.label}
                        index={idx}
                        className="w-5 h-5 text-[#0D4A5A] shrink-0"
                      />
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#1F3442] truncate">
                        {highlight.label}
                      </span>
                    </div>
                    {idx < bottomHighlights.length - 1 && (
                      <span
                        className="hidden md:block h-5 w-px bg-stone-300/80 shrink-0 mx-3"
                        aria-hidden="true"
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          <SmartActionLink
            href={ctaUrl}
            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2.5 bg-[#0B4A5A] hover:bg-[#083A47] text-white text-sm sm:text-[15px] font-medium rounded-full px-7 py-3.5 shadow-[0_8px_20px_-4px_rgba(11,74,90,0.35)] hover:shadow-[0_12px_24px_-4px_rgba(11,74,90,0.45)] transition-all duration-200 whitespace-nowrap group/cta"
          >
            <span>{ctaLabel}</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
              aria-hidden="true"
            />
          </SmartActionLink>
        </div>
      </div>
    </section>
  );
};

export default WhyVisitSection;
