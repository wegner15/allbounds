import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import DOMPurify from 'dompurify';
import type { CountryVisitInfo, MonthlyVisitRating } from '../../../lib/types/api';
import {
  MONTH_NAMES,
  getConsecutiveMonthPair,
  getNextMonth,
  type CalloutMonthItem,
  type MonthName,
} from './bestTimeToVisitUtils';

export interface BestTimeToVisitSectionProps {
  visitInfo?: CountryVisitInfo;
  countryName?: string;
  countrySlug?: string;
}

type RatingLevel = 'excellent' | 'good' | 'fair' | 'poor' | 'discouraged';

interface InterestOption {
  id: string;
  label: string;
  headingLabel: string;
  ctaLabel: string;
  holidayTypeSlug?: string;
  focusMode: 'peak' | 'shoulder';
  topMonths: MonthName[];
  spotlightMonths: [MonthName, MonthName];
  calloutOverrides?: Partial<Record<MonthName, string>>;
}

interface DestinationSeasonProfile {
  id: string;
  isGeneric?: boolean;
  defaultInterestId: string;
  baselineRatings: Record<MonthName, RatingLevel>;
  monthDescriptions: Record<MonthName, string>;
  interests: InterestOption[];
}

const SWATCH_COLORS: Record<RatingLevel, string> = {
  excellent: 'bg-[#84AEA0]',
  good: 'bg-[#D6D5CB]',
  fair: 'bg-[#EFE0BA]',
  poor: 'bg-[#CCB099]',
  discouraged: 'bg-[#CCB099]',
};

const RATING_LABELS: Record<RatingLevel, string> = {
  excellent: 'Peak season',
  good: 'Good conditions',
  fair: 'Shoulder season',
  poor: 'Low season',
  discouraged: 'Off-peak',
};

const ZANZIBAR_ISLAND_PROFILE: DestinationSeasonProfile = {
  id: 'islands',
  defaultInterestId: 'honeymoon',
  baselineRatings: {
    January: 'excellent',
    February: 'excellent',
    March: 'good',
    April: 'poor',
    May: 'poor',
    June: 'good',
    July: 'good',
    August: 'excellent',
    September: 'excellent',
    October: 'excellent',
    November: 'fair',
    December: 'good',
  },
  monthDescriptions: {
    January: 'brings clear skies and calm seas, a lovely way to unwind after the festive season.',
    February:
      'is one of the best months: consistent sunshine, warm ocean temperatures and minimal rainfall, perfect for luxury beach escapes.',
    March: 'offers warm water and quieter beaches before the main rains arrive late in the month.',
    April: 'marks the peak of the long rains, bringing lush greenery and very quiet coastal resorts.',
    May: 'is peaceful and green, with passing tropical showers easing towards the end of the month.',
    June: 'welcomes the dry season with cooling trade winds, crisp skies and noticeably fewer crowds.',
    July: 'delivers dry, sunny days and comfortable humidity ideal for exploring both coast and culture.',
    August: 'combines dry sunshine with gentle ocean breezes and excellent all-day beach weather.',
    September: 'offers warm, dry days and tranquil turquoise lagoons with fewer visitors than mid-summer.',
    October: 'is a sweet spot of calm seas, high underwater visibility and warm, sunny afternoons.',
    November: 'sees brief, refreshing showers between bright sunny spells, paired with attractive seasonal rates.',
    December: 'turns lively and festive with warm sunshine, ideal for a year-end coastal getaway.',
  },
  interests: [
    {
      id: 'beach',
      label: 'Beach & swimming',
      headingLabel: 'BEACH & SWIMMING',
      ctaLabel: 'See beach holiday packages',
      holidayTypeSlug: 'beach-holidays',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'July', 'August', 'September', 'October'],
      spotlightMonths: ['February', 'August'],
      calloutOverrides: {
        February:
          'delivers warm, bath-like waters and long sun-drenched days with virtually no rain across the coast.',
        August:
          'pairs steady sunshine with refreshing sea breezes and calm lagoons ideal for swimming all day.',
      },
    },
    {
      id: 'honeymoon',
      label: 'Honeymoon',
      headingLabel: 'HONEYMOONS',
      ctaLabel: 'See honeymoon packages',
      holidayTypeSlug: 'honeymoon',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'August', 'September', 'October'],
      spotlightMonths: ['February', 'January'],
    },
    {
      id: 'quiet',
      label: 'Quiet & good value',
      headingLabel: 'QUIET & GOOD VALUE',
      ctaLabel: 'See island holiday packages',
      focusMode: 'shoulder',
      topMonths: ['March', 'June', 'November'],
      spotlightMonths: ['June', 'November'],
      calloutOverrides: {
        June: 'kicks off the dry season with crisp blue skies, quieter beaches and softer shoulder-season rates.',
        November:
          'mixes bright sunny intervals with short tropical showers, rewarding flexible travellers with great value.',
      },
    },
    {
      id: 'snorkelling',
      label: 'Snorkelling',
      headingLabel: 'SNORKELLING',
      ctaLabel: 'See snorkelling & island packages',
      holidayTypeSlug: 'island-escapes',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'August', 'September', 'October'],
      spotlightMonths: ['October', 'February'],
      calloutOverrides: {
        October:
          'brings glass-calm seas and standout reef visibility, making coral gardens and marine life easy to spot.',
        February:
          'offers warm, clear water and gentle currents along the outer reefs for effortless snorkelling.',
      },
    },
  ],
};

const EAST_AFRICA_SAFARI_PROFILE: DestinationSeasonProfile = {
  id: 'safari',
  defaultInterestId: 'migration',
  baselineRatings: {
    January: 'excellent',
    February: 'excellent',
    March: 'good',
    April: 'poor',
    May: 'poor',
    June: 'good',
    July: 'excellent',
    August: 'excellent',
    September: 'excellent',
    October: 'excellent',
    November: 'fair',
    December: 'good',
  },
  monthDescriptions: {
    January: 'is warm and dry with clear mornings, newborn wildlife on the plains and vibrant birdlife.',
    February: 'offers prime dry-season game viewing and dramatic predator action during the calving season.',
    March: 'brings lush landscapes and quieter parks before the heavier seasonal rains set in.',
    April: 'is the peak of the green season, with emerald savannahs and dramatic skies for photographers.',
    May: 'stays wonderfully uncrowded as rains taper off and wildlife begins gathering around waterholes.',
    June: 'ushers in the cool dry season with crisp game drives and thinning vegetation for easy spotting.',
    July: 'marks the start of peak safari season, with dry tracks and big herds moving across the plains.',
    August: 'is one of the finest safari months: dry, sunny days and iconic Great Migration river crossings.',
    September: 'delivers concentrated wildlife around rivers and waterholes under reliably clear skies.',
    October: 'keeps dry-season sightings high while crowds begin to thin ahead of the short rains.',
    November: 'sees short afternoon showers that refresh the bush, paired with softer shoulder-season pricing.',
    December: 'combines green scenery, migratory birds and warm festive weather across both parks and coast.',
  },
  interests: [
    {
      id: 'migration',
      label: 'Great Migration & Safari',
      headingLabel: 'GREAT MIGRATION & SAFARI',
      ctaLabel: 'See safari packages',
      holidayTypeSlug: 'safari',
      focusMode: 'peak',
      topMonths: ['July', 'August', 'September', 'October'],
      spotlightMonths: ['August', 'September'],
      calloutOverrides: {
        August:
          'is peak season for dramatic river crossings, dry savannah tracks and effortless Big Five sightings.',
        September:
          'keeps the herds concentrated along the river corridors with clear skies and warm, dry game drives.',
      },
    },
    {
      id: 'honeymoon',
      label: 'Honeymoon',
      headingLabel: 'HONEYMOONS',
      ctaLabel: 'See honeymoon packages',
      holidayTypeSlug: 'honeymoon',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'July', 'August', 'September', 'October'],
      spotlightMonths: ['September', 'February'],
      calloutOverrides: {
        September:
          'pairs intimate dry-season bush camps with balmy evenings and seamless flights to Indian Ocean beaches.',
        February:
          'offers warm sunshine, abundant wildlife and romantic sundowners with fewer vehicles in the reserves.',
      },
    },
    {
      id: 'quiet',
      label: 'Quiet & good value',
      headingLabel: 'QUIET & GOOD VALUE',
      ctaLabel: 'See value safari packages',
      focusMode: 'shoulder',
      topMonths: ['March', 'June', 'November'],
      spotlightMonths: ['June', 'November'],
      calloutOverrides: {
        June: 'gives you crisp dry-season wildlife viewing just before peak-season lodge rates and crowds arrive.',
        November:
          'brings lush scenery, newborn wildlife and rewarding seasonal savings between brief afternoon showers.',
      },
    },
    {
      id: 'bush-beach',
      label: 'Bush & Beach',
      headingLabel: 'BUSH & BEACH',
      ctaLabel: 'See bush & beach packages',
      holidayTypeSlug: 'bush-and-beach',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'August', 'September', 'October'],
      spotlightMonths: ['February', 'October'],
      calloutOverrides: {
        February:
          'aligns sunny coastal beaches with clear inland plains, ideal for pairing savannah drives with ocean downtime.',
        October:
          'offers warm sea temperatures and dry safari conditions before the short rains arrive in November.',
      },
    },
  ],
};

const PRIMATE_FOREST_PROFILE: DestinationSeasonProfile = {
  id: 'primate',
  defaultInterestId: 'gorilla',
  baselineRatings: {
    January: 'excellent',
    February: 'excellent',
    March: 'fair',
    April: 'poor',
    May: 'poor',
    June: 'excellent',
    July: 'excellent',
    August: 'excellent',
    September: 'excellent',
    October: 'fair',
    November: 'good',
    December: 'good',
  },
  monthDescriptions: {
    January: 'brings firmer forest trails and sunny skies, making gorilla and chimpanzee treks much easier.',
    February: 'is warm and dry with clear mountain views and excellent hiking conditions in the rainforest.',
    March: 'transitions into the wet season with lush hillsides and quieter trekking permits.',
    April: 'is the wettest month, turning the forests deeply green with misty, atmospheric landscapes.',
    May: 'sees rainfall gradually ease, leaving waterfalls full and parks wonderfully tranquil.',
    June: 'opens the long dry season with drier forest paths and comfortable daytime temperatures.',
    July: 'is one of the best months for trekking: crisp mornings, dry trails and clear wildlife viewing.',
    August: 'combines reliable sunshine with prime savannah game drives and accessible mountain trails.',
    September: 'keeps trails manageable and wildlife active before the short rains return in October.',
    October: 'brings refreshing showers and vibrant emerald forests with fewer travellers on the trails.',
    November: 'is a prime month for migratory birds, green scenery and quieter boutique forest lodges.',
    December: 'turns drier again towards mid-month, offering warm festive weather for primate treks.',
  },
  interests: [
    {
      id: 'gorilla',
      label: 'Gorilla Trekking',
      headingLabel: 'GORILLA TREKKING',
      ctaLabel: 'See gorilla trekking packages',
      holidayTypeSlug: 'gorilla-trekking',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'June', 'July', 'August', 'September'],
      spotlightMonths: ['July', 'January'],
      calloutOverrides: {
        July: 'offers the driest, firmest forest trails and clear skies for unforgettable mountain gorilla encounters.',
        January:
          'delivers a short dry window with warm mornings, easier hikes and clearer forest photography.',
      },
    },
    {
      id: 'wildlife',
      label: 'Wildlife & Safari',
      headingLabel: 'WILDLIFE & SAFARI',
      ctaLabel: 'See wildlife safari packages',
      holidayTypeSlug: 'safari',
      focusMode: 'peak',
      topMonths: ['June', 'July', 'August', 'September', 'December'],
      spotlightMonths: ['August', 'June'],
    },
    {
      id: 'quiet',
      label: 'Quiet & good value',
      headingLabel: 'QUIET & GOOD VALUE',
      ctaLabel: 'See great-value packages',
      focusMode: 'shoulder',
      topMonths: ['March', 'November', 'December'],
      spotlightMonths: ['November', 'March'],
      calloutOverrides: {
        November:
          'offers quieter forest lodges and easier permit availability alongside lush green scenery.',
        March: 'keeps trekking groups smaller and rates gentler just as the first green-season showers begin.',
      },
    },
    {
      id: 'birding',
      label: 'Birding & Nature',
      headingLabel: 'BIRDING & NATURE',
      ctaLabel: 'See nature & birding packages',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'November', 'December'],
      spotlightMonths: ['November', 'February'],
      calloutOverrides: {
        November:
          'welcomes migratory species in full plumage alongside resident Albertine Rift endemics.',
        February:
          'combines easy trail access with active forest canopies and abundant wetland birdlife.',
      },
    },
  ],
};

const DUBAI_UAE_PROFILE: DestinationSeasonProfile = {
  id: 'uae',
  defaultInterestId: 'beach-luxury',
  baselineRatings: {
    January: 'excellent',
    February: 'excellent',
    March: 'excellent',
    April: 'good',
    May: 'fair',
    June: 'poor',
    July: 'poor',
    August: 'poor',
    September: 'fair',
    October: 'good',
    November: 'excellent',
    December: 'excellent',
  },
  monthDescriptions: {
    January: 'brings mild, sunny days around 24°C — ideal for beaches, desert camps and outdoor dining.',
    February: 'is a favourite for luxury escapes with warm sunshine, blue skies and comfortable evenings.',
    March: 'offers warm beach weather and lively outdoor events before temperatures climb in late spring.',
    April: 'heats up into late spring, with warm seas and great resort value ahead of summer.',
    May: 'brings hot afternoons best enjoyed poolside or indoors, with attractive luxury hotel rates.',
    June: 'is peak summer heat, suited to indoor attractions, fine dining and major seasonal hotel deals.',
    July: 'features intense desert heat paired with world-class indoor entertainment and summer shopping.',
    August: 'remains very hot outdoors, offering quiet luxury resorts and deep off-peak savings.',
    September: 'begins to cool slightly in the evenings as the city prepares for its outdoor season.',
    October: 'welcomes back comfortable evening breezes, warm waters and sunset desert safaris.',
    November: 'is one of the best months: balmy sunshine, warm seas and crisp evenings for al fresco dining.',
    December: 'combines festive glamour, cool winter breezes and clear sunny skies across coast and desert.',
  },
  interests: [
    {
      id: 'beach-luxury',
      label: 'Beach & Luxury',
      headingLabel: 'BEACH & LUXURY',
      ctaLabel: 'See luxury beach packages',
      holidayTypeSlug: 'luxury',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'March', 'November', 'December'],
      spotlightMonths: ['November', 'February'],
    },
    {
      id: 'desert',
      label: 'Desert Adventures',
      headingLabel: 'DESERT ADVENTURES',
      ctaLabel: 'See desert adventure packages',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'November', 'December'],
      spotlightMonths: ['January', 'December'],
      calloutOverrides: {
        January:
          'delivers cool, comfortable dune weather and starry desert nights without the summer glare.',
        December:
          'pairs crisp desert mornings with golden sunsets, ideal for private camps and hot-air balloons.',
      },
    },
    {
      id: 'quiet',
      label: 'Quiet & good value',
      headingLabel: 'QUIET & GOOD VALUE',
      ctaLabel: 'See value holiday packages',
      focusMode: 'shoulder',
      topMonths: ['April', 'May', 'October'],
      spotlightMonths: ['October', 'April'],
      calloutOverrides: {
        October:
          'offers warm ocean swimming and returning outdoor dining before peak winter prices kick in.',
        April:
          'gives you guaranteed sunshine and softer five-star resort rates ahead of the summer heat.',
      },
    },
    {
      id: 'city',
      label: 'City & Shopping',
      headingLabel: 'CITY & SHOPPING',
      ctaLabel: 'See city break packages',
      holidayTypeSlug: 'city-breaks',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'November', 'December'],
      spotlightMonths: ['January', 'November'],
      calloutOverrides: {
        January:
          'coincides with flagship shopping festivals, pleasant walking weather and vibrant waterfront events.',
        November:
          'lets you explore souks, rooftop terraces and cultural districts in effortless sunshine.',
      },
    },
  ],
};

const GENERIC_PROFILE: DestinationSeasonProfile = {
  id: 'generic',
  isGeneric: true,
  defaultInterestId: 'peak',
  baselineRatings: {
    January: 'excellent',
    February: 'excellent',
    March: 'good',
    April: 'fair',
    May: 'good',
    June: 'excellent',
    July: 'excellent',
    August: 'excellent',
    September: 'excellent',
    October: 'good',
    November: 'fair',
    December: 'good',
  },
  monthDescriptions: {
    January: 'brings bright, settled weather and a relaxed pace after the festive holiday period.',
    February: 'offers dependable sunshine and comfortable conditions for exploring at your own rhythm.',
    March: 'delivers pleasant shoulder-season weather with fewer crowds and good availability.',
    April: 'is quieter and greener, rewarding unhurried travellers with peaceful scenery.',
    May: 'combines mild temperatures with softer seasonal rates ahead of the busiest months.',
    June: 'opens the peak season with clear skies and crisp conditions for outdoor excursions.',
    July: 'is one of the most reliable months for sunshine, sightseeing and full seasonal experiences.',
    August: 'offers peak-season weather and long, vibrant days ideal for classic itineraries.',
    September: 'keeps the great weather going while peak summer crowds begin to ease.',
    October: 'pairs comfortable temperatures with golden landscapes and a calmer travel pace.',
    November: 'offers attractive shoulder-season value and quieter stays for flexible itineraries.',
    December: 'brings a festive atmosphere and welcoming conditions for an end-of-year escape.',
  },
  interests: [
    {
      id: 'peak',
      label: 'Best weather & sightseeing',
      headingLabel: 'BEST WEATHER & SIGHTSEEING',
      ctaLabel: 'See holiday packages',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'June', 'July', 'August', 'September'],
      spotlightMonths: ['July', 'August'],
    },
    {
      id: 'honeymoon',
      label: 'Honeymoon',
      headingLabel: 'HONEYMOONS',
      ctaLabel: 'See honeymoon packages',
      holidayTypeSlug: 'honeymoon',
      focusMode: 'peak',
      topMonths: ['January', 'February', 'August', 'September', 'October'],
      spotlightMonths: ['September', 'February'],
    },
    {
      id: 'quiet',
      label: 'Quiet & good value',
      headingLabel: 'QUIET & GOOD VALUE',
      ctaLabel: 'See great-value packages',
      focusMode: 'shoulder',
      topMonths: ['March', 'May', 'October', 'November'],
      spotlightMonths: ['May', 'November'],
    },
    {
      id: 'adventure',
      label: 'Outdoor adventures',
      headingLabel: 'OUTDOOR ADVENTURES',
      ctaLabel: 'See adventure packages',
      holidayTypeSlug: 'adventure',
      focusMode: 'peak',
      topMonths: ['June', 'July', 'August', 'September', 'October'],
      spotlightMonths: ['August', 'October'],
    },
  ],
};

const getDestinationProfile = (countryName?: string, countrySlug?: string): DestinationSeasonProfile => {
  const key = `${countryName || ''} ${countrySlug || ''}`.toLowerCase();

  if (
    key.includes('zanzibar') ||
    key.includes('seychelles') ||
    key.includes('mauritius') ||
    key.includes('maldives') ||
    key.includes('pemba') ||
    key.includes('mafia')
  ) {
    return ZANZIBAR_ISLAND_PROFILE;
  }

  if (key.includes('kenya') || key.includes('tanzania')) {
    return EAST_AFRICA_SAFARI_PROFILE;
  }

  if (key.includes('uganda') || key.includes('rwanda')) {
    return PRIMATE_FOREST_PROFILE;
  }

  if (
    key.includes('dubai') ||
    key.includes('uae') ||
    key.includes('united arab emirates') ||
    key.includes('abu dhabi')
  ) {
    return DUBAI_UAE_PROFILE;
  }

  return GENERIC_PROFILE;
};

const normalizeRating = (rating?: string): RatingLevel | undefined => {
  if (!rating) return undefined;
  const lower = rating.toLowerCase();
  if (
    lower === 'excellent' ||
    lower === 'good' ||
    lower === 'fair' ||
    lower === 'poor' ||
    lower === 'discouraged'
  ) {
    return lower;
  }
  return undefined;
};

const stripHtmlToText = (html?: string): string => {
  if (!html) return '';
  const sanitized = DOMPurify.sanitize(html, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  return sanitized.replace(/\s+/g, ' ').trim();
};

const formatInlineMonthCopy = (month: MonthName, rawText: string): string => {
  const cleaned = rawText.trim();
  if (!cleaned) return '';

  // Avoid repeating the month name if the DB note already opens with it
  const leadingMonthRegex = new RegExp(`^${month}\\b[\\s:,-]*`, 'i');
  const withoutMonth = cleaned.replace(leadingMonthRegex, '').trim();

  if (!withoutMonth) return cleaned;

  // Lowercase the first character only when it flows naturally after "Month "
  // unless it looks like an acronym or proper noun (e.g., "Great Migration")
  const startsWithVerbOrArticle = /^(is|are|was|brings|offers|delivers|marks|opens|sees|turns|stays|keeps|pairs|combines|welcomes|features|begins|coincides|kicks|ushers|gives|aligns|mixes|heats|transitions|remains|lets|has|can|a|an|the|in)\b/i.test(
    withoutMonth
  );

  if (startsWithVerbOrArticle) {
    return withoutMonth.charAt(0).toLowerCase() + withoutMonth.slice(1);
  }

  return `— ${withoutMonth}`;
};

const BestTimeToVisitSection: React.FC<BestTimeToVisitSectionProps> = React.memo(
  ({ visitInfo, countryName, countrySlug }) => {
    const profile = useMemo(
      () => getDestinationProfile(countryName, countrySlug),
      [countryName, countrySlug]
    );

    const [selectedInterestByProfile, setSelectedInterestByProfile] = useState<
      Record<string, string>
    >({});
    const [inspectedMonth, setInspectedMonth] = useState<MonthName | null>(null);

    const activeInterestId =
      selectedInterestByProfile[profile.id] || profile.defaultInterestId;

    const activeInterest =
      profile.interests.find((item) => item.id === activeInterestId) ||
      profile.interests[0];

    // Index real DB monthly ratings by month name
    const dbRatingsByMonth = useMemo(() => {
      const map: Partial<Record<MonthName, MonthlyVisitRating>> = {};
      if (visitInfo?.monthly_ratings) {
        for (const entry of visitInfo.monthly_ratings) {
          const matchedMonth = MONTH_NAMES.find(
            (m) => m.toLowerCase() === entry.month.toLowerCase()
          );
          if (matchedMonth) {
            map[matchedMonth] = entry;
          }
        }
      }
      return map;
    }, [visitInfo]);

    const hasDbRatings = Object.keys(dbRatingsByMonth).length > 0;

    // Resolve each month's visual rating (DB first, then curated baseline)
    const resolvedRatings = useMemo(() => {
      const result = {} as Record<MonthName, RatingLevel>;
      for (const month of MONTH_NAMES) {
        const dbRating = normalizeRating(dbRatingsByMonth[month]?.rating);
        result[month] = dbRating || profile.baselineRatings[month];
      }
      return result;
    }, [dbRatingsByMonth, profile]);

    // Determine which months get the crisp dark double-frame border for the selected interest
    const topRatedMonths = useMemo<MonthName[]>(() => {
      if (!hasDbRatings) {
        return activeInterest.topMonths;
      }

      if (activeInterest.focusMode === 'shoulder') {
        const dbShoulder = MONTH_NAMES.filter(
          (m) => resolvedRatings[m] === 'good' || resolvedRatings[m] === 'fair'
        );
        const preferredShoulder = activeInterest.topMonths.filter((m) =>
          dbShoulder.includes(m)
        );
        if (preferredShoulder.length >= 2) return preferredShoulder;
        if (dbShoulder.length > 0) return dbShoulder.slice(0, 5);
        return activeInterest.topMonths;
      }

      // Peak / experience interests
      const dbExcellent = MONTH_NAMES.filter((m) => resolvedRatings[m] === 'excellent');

      if (profile.isGeneric) {
        if (dbExcellent.length > 0) return dbExcellent;
        const dbGood = MONTH_NAMES.filter((m) => resolvedRatings[m] === 'good');
        if (dbGood.length > 0) return dbGood.slice(0, 5);
        return activeInterest.topMonths;
      }

      // Destination-specific profile blended with DB ratings:
      // keep curated interest months that aren't rated poor/discouraged in DB
      const viableCurated = activeInterest.topMonths.filter(
        (m) => resolvedRatings[m] !== 'poor' && resolvedRatings[m] !== 'discouraged'
      );
      if (viableCurated.length >= 2) return viableCurated;
      if (dbExcellent.length > 0) return dbExcellent;
      return activeInterest.topMonths;
    }, [hasDbRatings, activeInterest, resolvedRatings, profile.isGeneric]);

    const topRatedSet = useMemo(() => new Set<MonthName>(topRatedMonths), [topRatedMonths]);

    // Pick a default starting month that prefers a consecutive top-rated pair
    const defaultStartMonth = useMemo<MonthName>(() => {
      const hasConsecutiveTopPair = (month: MonthName) =>
        topRatedSet.has(month) && topRatedSet.has(getNextMonth(month));

      const spotlightPairStart = activeInterest.spotlightMonths.find(hasConsecutiveTopPair);
      if (spotlightPairStart) {
        return spotlightPairStart;
      }

      const topRatedPairStart = topRatedMonths.find(hasConsecutiveTopPair);
      if (topRatedPairStart) {
        return topRatedPairStart;
      }

      if (topRatedSet.has(activeInterest.spotlightMonths[0])) {
        return activeInterest.spotlightMonths[0];
      }

      return topRatedMonths[0] || activeInterest.spotlightMonths[0];
    }, [activeInterest, topRatedMonths, topRatedSet]);

    // Always display two consecutive months in chronological order: [selectedMonth, nextMonth]
    const calloutMonths = useMemo<[CalloutMonthItem, CalloutMonthItem]>(() => {
      return getConsecutiveMonthPair(inspectedMonth ?? defaultStartMonth);
    }, [inspectedMonth, defaultStartMonth]);

    const getMonthCalloutText = (month: MonthName): string => {
      const dbNotesText = stripHtmlToText(dbRatingsByMonth[month]?.notes);
      if (dbNotesText) {
        return formatInlineMonthCopy(month, dbNotesText);
      }

      const override = activeInterest.calloutOverrides?.[month];
      if (override) {
        return override;
      }

      return profile.monthDescriptions[month];
    };

    // Build dynamic CTA destination URL
    const ctaHref = useMemo(() => {
      const params = new URLSearchParams();
      const countryParam = countrySlug || countryName;
      if (countryParam) {
        params.set('country', countryParam);
      }
      if (activeInterest.holidayTypeSlug) {
        params.set('holidayType', activeInterest.holidayTypeSlug);
      }
      const query = params.toString();
      return query ? `/packages/?${query}` : '/packages/';
    }, [countrySlug, countryName, activeInterest.holidayTypeSlug]);

    const sanitizedGeneralNotes = useMemo(() => {
      if (!visitInfo?.general_notes) return '';
      const plain = stripHtmlToText(visitInfo.general_notes);
      if (!plain) return '';
      return DOMPurify.sanitize(visitInfo.general_notes);
    }, [visitInfo?.general_notes]);

    const handleSelectInterest = (interestId: string) => {
      setSelectedInterestByProfile((prev) => ({
        ...prev,
        [profile.id]: interestId,
      }));
      setInspectedMonth(null);
    };

    const handleMonthClick = (month: MonthName) => {
      setInspectedMonth((prev) => (prev === month ? null : month));
    };

    return (
      <section
        className="bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-stone-200/70"
        aria-labelledby="when-to-go-heading"
      >
        {/* Header */}
        <div className="mb-7 sm:mb-8">
          <h2
            id="when-to-go-heading"
            className="font-playfair font-bold text-3xl sm:text-4xl lg:text-[2.6rem] leading-[1.15] tracking-tight text-[#1C2724] mb-3"
          >
            When should you go?
          </h2>
          <p className="text-base sm:text-[17px] text-[#5C6360] leading-relaxed max-w-2xl">
            Tell us what matters most and we will point you to the right months.
          </p>
        </div>

        {/* Interest Pills */}
        <div className="mb-7">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6360] mb-3.5">
            I WANT TO ENJOY
          </p>
          <div
            className="flex flex-wrap gap-2.5 sm:gap-3"
            role="tablist"
            aria-label="Travel interests"
          >
            {profile.interests.map((interest) => {
              const isActive = interest.id === activeInterest.id;
              return (
                <button
                  key={interest.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectInterest(interest.id)}
                  className={`rounded-full px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-[15px] font-medium transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2724] focus-visible:ring-offset-2 ${
                    isActive
                      ? 'bg-[#1C2724] text-white border border-[#1C2724]'
                      : 'bg-white text-[#1C2724] border border-[#D4D2C8] hover:border-[#9CA39E] hover:bg-[#FAF9F5]'
                  }`}
                >
                  {interest.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Warm Neutral Calendar Card */}
        <div className="bg-[#F5F4EF] rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[#5C6360]">
              TOP-RATED MONTHS FOR {activeInterest.headingLabel}
            </p>
            {inspectedMonth && (
              <button
                type="button"
                onClick={() => setInspectedMonth(null)}
                className="text-xs font-medium text-[#5C6360] hover:text-[#1C2724] underline underline-offset-2 cursor-pointer"
              >
                Reset to top picks
              </button>
            )}
          </div>

          {/* 12-Month Strip */}
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2.5">
            {MONTH_NAMES.map((month) => {
              const rating = resolvedRatings[month];
              const isTopRated = topRatedSet.has(month);
              const isPrimarySelected = inspectedMonth === month;
              const isCompanionSelected =
                inspectedMonth !== null && calloutMonths[1].month === month;
              const isSelectedPair = isPrimarySelected || isCompanionSelected;
              const swatchBg = SWATCH_COLORS[rating];

              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => handleMonthClick(month)}
                  aria-pressed={isPrimarySelected}
                  aria-label={`${month}: ${RATING_LABELS[rating]}${isTopRated ? ', top-rated for ' + activeInterest.label : ''}`}
                  className="group flex flex-col items-center text-center focus:outline-none cursor-pointer"
                >
                  <span
                    className={`w-full p-[3px] rounded-[13px] transition-all duration-150 ${
                      isTopRated
                        ? 'border-2 border-[#1C2724] bg-[#F5F4EF]'
                        : 'border-2 border-transparent group-hover:border-[#1C2724]/25'
                    } ${
                      isPrimarySelected
                        ? 'ring-2 ring-[#1C2724]/45 ring-offset-2 ring-offset-[#F5F4EF]'
                        : isCompanionSelected
                          ? 'ring-2 ring-[#1C2724]/20 ring-offset-2 ring-offset-[#F5F4EF]'
                          : ''
                    }`}
                  >
                    <span
                      className={`block w-full h-11 sm:h-12 rounded-[8px] ${swatchBg} transition-transform duration-150 group-hover:brightness-[0.97]`}
                    />
                  </span>
                  <span
                    className={`mt-2 text-xs leading-none transition-colors ${
                      isTopRated || isSelectedPair
                        ? 'font-bold text-[#1C2724]'
                        : 'font-normal text-[#5C6360] group-hover:text-[#1C2724]'
                    }`}
                  >
                    {month.slice(0, 3)}
                  </span>
                  {isSelectedPair && (
                    <span
                      className={`mt-1 w-1.5 h-1.5 rounded-full ${
                        isPrimarySelected ? 'bg-[#1C2724]' : 'bg-[#1C2724]/40'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* 2-Column Editorial Callouts */}
          <div
            className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-10"
            data-testid="month-callouts"
          >
            {calloutMonths.map(({ month, isNextYear }) => (
              <p
                key={`${month}-${isNextYear ? 'next-year' : 'current'}`}
                className="text-[15px] leading-[1.65] text-[#2F3734]"
              >
                <strong className="font-semibold text-[#1C2724]">
                  {month}
                  {isNextYear && (
                    <span className="font-normal text-[#5C6360]"> (next year)</span>
                  )}
                </strong>{' '}
                {getMonthCalloutText(month)}
              </p>
            ))}
          </div>
        </div>

        {/* Bottom CTA & Optional Collapsible Travel Tips */}
        <div className="mt-7 flex flex-col gap-5">
          <div>
            <Link
              to={ctaHref}
              className="inline-flex items-center justify-center bg-[#1C2724] hover:bg-[#131C19] text-white rounded-full px-7 py-3.5 text-sm sm:text-[15px] font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2724] focus-visible:ring-offset-2"
            >
              {activeInterest.ctaLabel}
            </Link>
          </div>

          {sanitizedGeneralNotes && (
            <details className="group border-t border-stone-200/80 pt-4">
              <summary className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C6360] hover:text-[#1C2724] cursor-pointer list-none select-none">
                <span>More travel tips</span>
                <ChevronDown className="w-4 h-4 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div
                className="mt-3 text-sm text-[#4A524F] leading-relaxed prose prose-sm max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5"
                dangerouslySetInnerHTML={{ __html: sanitizedGeneralNotes }}
              />
            </details>
          )}
        </div>
      </section>
    );
  }
);

BestTimeToVisitSection.displayName = 'BestTimeToVisitSection';

export default BestTimeToVisitSection;
