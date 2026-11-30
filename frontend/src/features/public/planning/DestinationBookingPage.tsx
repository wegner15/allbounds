import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Award,
  Clock,
  HeartHandshake,
  ChevronRight,
  MapPin,
  Calendar,
  Users,
  Wallet,
  Building,
  Sparkles,
  Phone,
  Mail,
  MessageCircle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import SeoHead from '../../../components/seo/SeoHead';
import DestinationBookingForm, {
  type DestinationBookingSummary,
} from '../../../components/forms/DestinationBookingForm';
import { useCountries } from '../../../lib/hooks/useDestinations';
import { useCountryDetails } from '../../../lib/hooks/useCountries';
import { getImageUrlWithFallback, IMAGE_VARIANTS } from '../../../utils/imageUtils';

const WHY_BOOK_ITEMS = [
  {
    icon: Award,
    title: '100% Tailor-Made Itineraries',
    desc: 'Every safari, lodge, and transfer curated around your pace and style.',
  },
  {
    icon: Clock,
    title: '24-Hour Specialist Response',
    desc: 'Receive a detailed proposal and transparent quote within one business day.',
  },
  {
    icon: HeartHandshake,
    title: 'On-the-Ground Local Experts',
    desc: 'Direct East Africa & global partner network with 24/7 trip support.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent Pricing',
    desc: 'Clear breakdowns with zero hidden fees and flexible booking options.',
  },
] as const;

export const DestinationBookingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { slug } = useParams<{ slug?: string }>();

  // Fetch countries list and (when slug is present) full country details
  const { data: countries = [] } = useCountries();
  const { data: countryDetails } = useCountryDetails(slug || '');

  const queryDestination = searchParams.get('destination') || searchParams.get('country') || '';

  const matchedFromList = slug
    ? countries.find((c) => c.slug === slug)
    : queryDestination
      ? countries.find((c) => c.name.toLowerCase() === queryDestination.toLowerCase())
      : undefined;

  const activeCountry = countryDetails || matchedFromList;

  let targetDestination = queryDestination;
  if (!targetDestination && activeCountry?.name) {
    targetDestination = activeCountry.name;
  } else if (!targetDestination && slug) {
    targetDestination = slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  const heroImageId =
    activeCountry?.why_visit_config?.background_image_id?.trim() ||
    activeCountry?.image_id?.trim() ||
    null;

  const [heroStage, setHeroStage] = useState<'large' | 'medium' | 'public' | 'failed'>('large');
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    setHeroStage('large');
    setThumbFailed(false);
  }, [heroImageId]);

  const [tripSummary, setTripSummary] = useState<DestinationBookingSummary>({
    destination: targetDestination,
    travelType: 'Holiday / Vacation',
    startDate: '',
    returnDate: '',
    nights: '',
    adults: 2,
    children: 0,
    infants: 0,
    rooms: 1,
    accommodation: '4★ Superior',
    budget: '$1,000 - $2,500 per person',
    activitiesCount: 3,
    currentStep: 1,
  });

  const handleSummaryChange = useCallback((summary: DestinationBookingSummary) => {
    setTripSummary(summary);
  }, []);

  const showHeroImage = Boolean(heroImageId) && heroStage !== 'failed';
  const heroVariant =
    heroStage === 'large'
      ? IMAGE_VARIANTS.LARGE
      : heroStage === 'medium'
        ? IMAGE_VARIANTS.MEDIUM
        : IMAGE_VARIANTS.PUBLIC;

  const displayDestination = tripSummary.destination || targetDestination;
  const heroTitle = targetDestination
    ? `Plan Your ${targetDestination} Journey`
    : 'Plan Your Dream Journey';
  const heroSubtitle = targetDestination
    ? `Bespoke itineraries crafted by our ${targetDestination} specialists`
    : 'Bespoke safaris, luxury retreats & unforgettable journeys';

  const whatsappText = encodeURIComponent(
    displayDestination
      ? `Hello Allbound Vacations! I would like to inquire about planning a trip to ${displayDestination}.`
      : 'Hello Allbound Vacations! I would like to inquire about planning a custom trip.'
  );
  const whatsappUrl = `https://wa.me/256782594008?text=${whatsappText}`;

  const countryHighlights = (activeCountry?.highlights || []).slice(0, 3);
  const travellerParts = [
    `${tripSummary.adults} ${tripSummary.adults === 1 ? 'Adult' : 'Adults'}`,
    ...(tripSummary.children > 0
      ? [`${tripSummary.children} ${tripSummary.children === 1 ? 'Child' : 'Children'}`]
      : []),
    ...(tripSummary.infants > 0
      ? [`${tripSummary.infants} ${tripSummary.infants === 1 ? 'Infant' : 'Infants'}`]
      : []),
  ];

  const dateDisplay = tripSummary.startDate
    ? tripSummary.returnDate
      ? `${tripSummary.startDate} → ${tripSummary.returnDate}`
      : tripSummary.nights
        ? `${tripSummary.startDate} (${tripSummary.nights})`
        : tripSummary.startDate
    : tripSummary.nights || 'Flexible dates';

  return (
    <>
      <SeoHead
        title={
          targetDestination
            ? `Book ${targetDestination} Travel & Vacations | AllBound Vacations`
            : 'Book Your Dream Destination | AllBound Vacations'
        }
        description={`Submit a customized destination booking inquiry for ${
          targetDestination || 'your next vacation'
        }. Get tailor-made safaris, luxury packages, and travel itineraries.`}
        canonicalPath={slug ? `/destinations/${slug}/book` : '/book-destination'}
        image={
          heroImageId ? getImageUrlWithFallback(heroImageId, IMAGE_VARIANTS.LARGE) : undefined
        }
      />

      <div className="min-h-screen bg-[#FAF7F2]">
        {/* Scenic Editorial Hero */}
        <section
          className="relative overflow-hidden bg-[#0D2535] pt-8 pb-20 sm:pt-10 sm:pb-24 lg:pt-12 lg:pb-28"
          aria-labelledby="booking-hero-heading"
        >
          {/* Background Image or Graceful Gradient Fallback */}
          <div className="absolute inset-0 pointer-events-none select-none" aria-hidden="true">
            {showHeroImage ? (
              <>
                <img
                  src={getImageUrlWithFallback(heroImageId, heroVariant)}
                  alt=""
                  loading="eager"
                  onError={() =>
                    setHeroStage((prev) =>
                      prev === 'large' ? 'medium' : prev === 'medium' ? 'public' : 'failed'
                    )
                  }
                  className="w-full h-full object-cover object-center"
                />
                {/* Deep editorial scrim for crisp typography */}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(13,37,53,0.72) 0%, rgba(13,37,53,0.62) 45%, rgba(11,74,90,0.82) 100%)',
                  }}
                />
              </>
            ) : (
              <div
                className="w-full h-full"
                style={{
                  background:
                    'linear-gradient(135deg, #0D2535 0%, #0B4A5A 55%, #165B6C 100%)',
                }}
              />
            )}
            {/* Subtle warm-gold radial glow */}
            <div
              className="absolute inset-0 opacity-40"
              style={{
                background:
                  'radial-gradient(ellipse 65% 55% at 50% 25%, rgba(183,139,50,0.28) 0%, rgba(183,139,50,0) 70%)',
              }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Breadcrumb & Back Link */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
              <nav aria-label="Breadcrumb">
                <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-white/80">
                  <li>
                    <Link to="/" className="hover:text-[#FDF5E2] transition-colors">
                      Home
                    </Link>
                  </li>
                  <li aria-hidden="true">
                    <ChevronRight className="w-3.5 h-3.5 text-white/50" />
                  </li>
                  <li>
                    <Link to="/destinations/" className="hover:text-[#FDF5E2] transition-colors">
                      Destinations
                    </Link>
                  </li>
                  {slug && targetDestination && (
                    <>
                      <li aria-hidden="true">
                        <ChevronRight className="w-3.5 h-3.5 text-white/50" />
                      </li>
                      <li>
                        <Link
                          to={`/destinations/${slug}/`}
                          className="hover:text-[#FDF5E2] transition-colors"
                        >
                          {targetDestination}
                        </Link>
                      </li>
                    </>
                  )}
                  <li aria-hidden="true">
                    <ChevronRight className="w-3.5 h-3.5 text-white/50" />
                  </li>
                  <li className="text-[#FDF5E2] font-semibold" aria-current="page">
                    Book Trip
                  </li>
                </ol>
              </nav>

              <Link
                to={slug ? `/destinations/${slug}/` : '/destinations/'}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-[#FDF5E2] bg-white/10 hover:bg-white/15 backdrop-blur-sm border border-white/15 rounded-full px-3.5 py-1.5 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to {targetDestination || 'Destinations'}</span>
              </Link>
            </div>

            {/* Centered Editorial Header */}
            <div className="text-center max-w-3xl mx-auto">
              {/* Flanked Eyebrow */}
              <div className="inline-flex items-center justify-center gap-3 sm:gap-4 mb-3">
                <span className="w-10 sm:w-16 h-px bg-[#E5C67E]/60" aria-hidden="true" />
                <span className="text-[11px] sm:text-xs font-semibold tracking-[0.26em] text-[#FDF5E2] uppercase">
                  {targetDestination
                    ? `${targetDestination.toUpperCase()} · TAILOR-MADE BOOKING`
                    : 'TAILOR-MADE DESTINATION BOOKING'}
                </span>
                <span className="w-10 sm:w-16 h-px bg-[#E5C67E]/60" aria-hidden="true" />
              </div>

              {/* Display Heading */}
              <h1
                id="booking-hero-heading"
                className="font-playfair font-bold text-3xl sm:text-5xl lg:text-[3.35rem] leading-[1.12] tracking-tight text-white drop-shadow-sm"
              >
                {heroTitle}
              </h1>

              {/* Italic Gold Subtitle */}
              <p className="font-playfair italic text-lg sm:text-xl text-[#F5DEB0] mt-3">
                {heroSubtitle}
              </p>

              {/* Decorative Gold Flourish */}
              <div className="flex justify-center mt-3" aria-hidden="true">
                <svg viewBox="0 0 120 16" fill="none" className="w-24 sm:w-28 h-4 text-[#E5C67E]">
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

              {/* Compact Trust Pills */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                {[
                  '100% Custom Itineraries',
                  '24-Hour Response',
                  'No Hidden Fees',
                  'Local Specialists',
                ].map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-sm border border-white/15 text-xs font-medium text-white/95"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C67E]" aria-hidden="true" />
                    <span>{badge}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Content Area */}
        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 sm:-mt-14 pb-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Multi-Step Booking Form */}
            <div className="lg:col-span-8">
              <DestinationBookingForm
                defaultDestination={targetDestination}
                countryId={activeCountry?.id}
                hideHeaderBanner={true}
                onSummaryChange={handleSummaryChange}
              />
            </div>

            {/* Right Column: Sticky Sidebar */}
            <aside
              className="lg:col-span-4 lg:sticky lg:top-24 space-y-6"
              aria-label="Trip summary and booking assistance"
            >
              {/* Card 1: Live Trip Summary */}
              <div className="bg-white rounded-2xl shadow-[0_12px_32px_-8px_rgba(15,41,55,0.12)] border border-stone-200/70 overflow-hidden">
                {/* Optional Destination Thumbnail Strip */}
                {heroImageId && !thumbFailed && (
                  <div className="relative h-36 w-full overflow-hidden">
                    <img
                      src={getImageUrlWithFallback(heroImageId, IMAGE_VARIANTS.MEDIUM)}
                      alt={targetDestination || 'Destination preview'}
                      loading="lazy"
                      onError={() => setThumbFailed(true)}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(13,37,53,0.1) 0%, rgba(13,37,53,0.72) 100%)',
                      }}
                    />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F5DEB0]">
                          {activeCountry?.region?.name || 'Curated Destination'}
                        </p>
                        <p className="font-playfair font-bold text-lg text-white leading-tight">
                          {displayDestination || 'Your Destination'}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[11px] font-semibold text-white">
                        Step {tripSummary.currentStep}/4
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-6">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-200/70">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7427]">
                        Live Summary
                      </p>
                      <h2 className="font-playfair font-bold text-lg text-[#0D2535]">
                        Your Trip Snapshot
                      </h2>
                    </div>
                    {(!heroImageId || thumbFailed) && (
                      <span className="px-2.5 py-1 rounded-full bg-[#FDF5E2] text-[#0D4A5A] text-[11px] font-semibold">
                        Step {tripSummary.currentStep}/4
                      </span>
                    )}
                  </div>

                  <dl className="space-y-3.5 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-[#0D4A5A] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                          Destination
                        </dt>
                        <dd className="font-semibold text-[#0D2535] truncate">
                          {displayDestination || 'Not selected yet'}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Sparkles className="w-4 h-4 text-[#0D4A5A] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                          Travel Style
                        </dt>
                        <dd className="font-medium text-[#1F3442]">{tripSummary.travelType}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-[#0D4A5A] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                          Preferred Dates
                        </dt>
                        <dd className="font-medium text-[#1F3442]">{dateDisplay}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Users className="w-4 h-4 text-[#0D4A5A] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                          Travellers &amp; Rooms
                        </dt>
                        <dd className="font-medium text-[#1F3442]">
                          {travellerParts.join(', ')} · {tripSummary.rooms}{' '}
                          {tripSummary.rooms === 1 ? 'Room' : 'Rooms'}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Building className="w-4 h-4 text-[#0D4A5A] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                          Accommodation
                        </dt>
                        <dd className="font-medium text-[#1F3442]">{tripSummary.accommodation}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Wallet className="w-4 h-4 text-[#0D4A5A] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                          Estimated Budget
                        </dt>
                        <dd className="font-medium text-[#1F3442]">{tripSummary.budget}</dd>
                      </div>
                    </div>
                  </dl>

                  {countryHighlights.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-stone-200/70">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7427] mb-2.5">
                        Signature {activeCountry?.name} Highlights
                      </p>
                      <ul className="space-y-2">
                        {countryHighlights.map((item, idx) => (
                          <li
                            key={`${item.title}-${idx}`}
                            className="flex items-start gap-2 text-xs text-[#4A5568]"
                          >
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#B78B32] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#1F3442]">{item.title}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Card 2: Why Book With Us */}
              <div className="bg-white rounded-2xl shadow-[0_12px_32px_-8px_rgba(15,41,55,0.1)] border border-stone-200/70 p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7427] mb-1">
                  The Allbound Promise
                </p>
                <h2 className="font-playfair font-bold text-lg text-[#0D2535] mb-4">
                  Why Book With Us
                </h2>
                <ul className="space-y-4">
                  {WHY_BOOK_ITEMS.map(({ icon: Icon, title, desc }) => (
                    <li key={title} className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#FDF5E2] text-[#0D4A5A] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[#0D2535] leading-snug">
                          {title}
                        </h3>
                        <p className="text-xs text-[#4A5568] leading-relaxed mt-0.5">{desc}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Card 3: Direct Contact & WhatsApp */}
              <div className="rounded-2xl bg-[#0B4A5A] text-white p-6 shadow-[0_14px_34px_-10px_rgba(11,74,90,0.45)] relative overflow-hidden">
                <div
                  className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#E5C67E]/15 pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative z-10">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F5DEB0] mb-1">
                    Prefer to Talk?
                  </p>
                  <h2 className="font-playfair font-bold text-xl text-white mb-2">
                    Speak With a Travel Specialist
                  </h2>
                  <p className="text-xs text-white/80 leading-relaxed mb-5">
                    Have questions about permits, best travel months, or combining destinations? Chat directly with our reservations desk.
                  </p>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#FDF5E2] hover:bg-white text-[#0D2535] font-semibold text-sm rounded-full px-5 py-3 shadow-sm transition-all duration-200 mb-4"
                  >
                    <MessageCircle className="w-4 h-4 text-[#0B4A5A]" aria-hidden="true" />
                    <span>Chat on WhatsApp</span>
                  </a>

                  <div className="space-y-2.5 pt-3 border-t border-white/15 text-xs text-white/90">
                    <a
                      href="tel:+256782594008"
                      className="flex items-center gap-2.5 hover:text-[#FDF5E2] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#E5C67E] shrink-0" aria-hidden="true" />
                      <span>UG: +(256) 782 594 008</span>
                    </a>
                    <a
                      href="tel:+254723927458"
                      className="flex items-center gap-2.5 hover:text-[#FDF5E2] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#E5C67E] shrink-0" aria-hidden="true" />
                      <span>KE: +(254) 723 927 458</span>
                    </a>
                    <a
                      href="mailto:bookings@allboundvacations.com"
                      className="flex items-center gap-2.5 hover:text-[#FDF5E2] transition-colors break-all"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#E5C67E] shrink-0" aria-hidden="true" />
                      <span>bookings@allboundvacations.com</span>
                    </a>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </>
  );
};

export default DestinationBookingPage;
