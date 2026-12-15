import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useCountryDetails } from '../../lib/hooks/useCountries';
import SeoHead from '../../components/seo/SeoHead';
import { buildCollectionPageGraph } from '../../lib/schema-builders';
import {
    getActivityUrl,
    getAttractionUrl,
    getDestinationCategoryUrl,
    getDestinationUrl,
    getGroupTripUrl,
    getHotelUrl,
    getPackageUrl,
} from '../../lib/urls';
import { CountryDetailSkeleton } from './components/CountryDetailSkeleton';
import { NotFoundError, NetworkError, DestinationErrorDisplay } from './components/DestinationErrorDisplay';
import DestinationHeroSection from './components/DestinationHeroSection';
import Breadcrumb from './components/Breadcrumb';
import SectionNavigation from '../../components/ui/SectionNavigation';

// Tabs (Full List components)
import PackagesTab from './tabs/PackagesTab';
import GroupTripsTab from './tabs/GroupTripsTab';
import AttractionsTab from './tabs/AttractionsTab';
import HotelsTab from './tabs/HotelsTab';
import ActivitiesTab from './tabs/ActivitiesTab';
import { DestinationExplorer } from './components/DestinationExplorer';

type CategoryType = 'packages' | 'hotel-packages' | 'group-trips' | 'attractions' | 'hotels' | 'activities';

const CountryCategoryPage: React.FC = () => {
    const { slug, category } = useParams<{ slug: string; category: CategoryType }>();
    const { data: country, isLoading, error, refetch } = useCountryDetails(slug || '');
    const navigate = useNavigate();

    if (isLoading) {
        return (
            <>
                <SeoHead
                    title="Loading Destination Category"
                    canonicalPath={`/destinations/${slug || ''}/${category || 'overview'}`}
                />
                <CountryDetailSkeleton />
            </>
        );
    }

    if (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        if (errorMessage.includes('404')) {
            return (
                <>
                    <SeoHead
                        title="Destination Category Not Found"
                        canonicalPath={`/destinations/${slug || ''}/${category || 'overview'}`}
                        noIndex={true}
                    />
                    <NotFoundError destinationSlug={slug} onRetry={refetch} />
                </>
            );
        }
        if (errorMessage.includes('network')) {
            return (
                <>
                    <SeoHead
                        title="Destination Category Error"
                        canonicalPath={`/destinations/${slug || ''}/${category || 'overview'}`}
                        noIndex={true}
                    />
                    <NetworkError onRetry={refetch} />
                </>
            );
        }
        return (
            <>
                <SeoHead
                    title="Destination Category Error"
                    canonicalPath={`/destinations/${slug || ''}/${category || 'overview'}`}
                    noIndex={true}
                />
                <DestinationErrorDisplay type="server" onRetry={refetch} />
            </>
        );
    }

    if (!country) {
        return (
            <>
                <SeoHead
                    title="Destination Category Not Found"
                    canonicalPath={`/destinations/${slug || ''}/${category || 'overview'}`}
                    noIndex={true}
                />
                <NotFoundError destinationSlug={slug} />
            </>
        );
    }

    const canonicalCategory = category || 'overview';

    const renderCategory = () => {
        if (category === 'group-trips') {
            return <GroupTripsTab countryId={country.id} preview={false} destinationSlug={country.slug} />;
        }

        return (
            <DestinationExplorer
                countryId={country.id}
                countryName={country.name}
                destinationSlug={country.slug}
                activeTabId={category}
                onTabChange={(tabId) => {
                    if (tabId === 'all') navigate(`/destinations/${country.slug}/`);
                    else navigate(`/destinations/${country.slug}/${tabId}/`);
                }}
                hotels={country.hotels}
                activities={country.activities}
                attractions={country.attractions}
            />
        );
    };

    const getCategoryLabel = () => {
        switch (category) {
            case 'packages': return 'Tour Packages';
            case 'hotel-packages': return 'Hotel Packages';
            case 'group-trips': return 'Group Trips';
            case 'attractions': return 'Attractions';
            case 'hotels': return 'Accommodations';
            case 'activities': return 'Activities';
            default: return 'Category';
        }
    };

    const getCategoryDescription = () => {
        switch (category) {
            case 'packages':
                return `Discover the ultimate handpicked travel packages and custom tours across ${country.name}. From thrilling wildlife safaris in famous national reserves to cultural expeditions, luxury beach retreats, and adventure-filled itineraries, we design journeys that suit your unique style.`;
            case 'hotel-packages':
                return `Discover handpicked hotel packages and luxury safari lodge stays with seasonal rates and night packages in ${country.name}. Enjoy curated accommodations with all-inclusive amenities and tailored stays.`;
            case 'group-trips':
                return `Join a vibrant community of explorers on our scheduled small-group departures to ${country.name}. Perfect for solo travelers, couples, or friends looking to travel together, our group tours offer an affordable, social, and expertly-guided way to discover iconic destinations.`;
            case 'attractions':
                return `Explore the must-see landmarks, historical sites, and breathtaking natural wonders of ${country.name}. Plan your sightseeing checklist with our detailed guides on national parks, volcanic calderas, scenic vistas, and UNESCO World Heritage sites.`;
            case 'hotels':
                return `Find the best boutique lodges, luxury safari camps, eco-resorts, and city hotels in ${country.name}. Whether you are looking for an ultra-luxury tented suite with wilderness views or a cozy budget-friendly guest house, explore our premium options.`;
            case 'activities':
                return `Get active and dive into unique experiences across ${country.name}. Browse cultural walks, chimpanzee and gorilla trekking permits, hiking, white-water rafting, hot air balloon flights, and authentic culinary sessions.`;
            default:
                return `Explore all tourist categories, guides, accommodations, and packages for ${country.name}.`;
        }
    };

    const subNavSections = [
        { id: 'overview', label: 'Overview' },
        { id: 'attractions', label: 'Must-See Attractions' },
        { id: 'activities', label: 'Experiences' },
        { id: 'packages', label: 'Tour Packages' },
        { id: 'hotel-packages', label: 'Hotel Packages' },
        { id: 'hotels', label: 'Where to Stay' },
        { id: 'group-trips', label: 'Group Trips' },
    ];

    const handleSubNavClick = (sectionId: string) => {
        if (sectionId === 'overview') {
            navigate(`/destinations/${country.slug}/`);
        } else {
            navigate(`/destinations/${country.slug}/${sectionId}/`);
        }
    };

    const customIntro = (country as any)?.category_intros?.[canonicalCategory];
    const displayTitle = customIntro?.title?.trim()
        ? customIntro.title
        : `${getCategoryLabel()} in ${country.name}`;

    const displayDescription = customIntro?.description?.trim()
        ? customIntro.description
        : getCategoryDescription();

    const canonicalCategoryPath = getDestinationCategoryUrl(country.slug, canonicalCategory as any);
    const collectionItems =
        category === 'attractions'
            ? (country.attractions || []).slice(0, 20).map((a) => ({
                  name: a.name,
                  url: getAttractionUrl(a, country.slug),
                  description: a.summary || a.description,
              }))
            : category === 'hotels'
              ? (country.hotels || []).slice(0, 20).map((h) => ({
                    name: h.name,
                    url: getHotelUrl(h, country.slug),
                    description: h.summary || h.description,
                }))
              : category === 'activities'
                ? (country.activities || []).slice(0, 20).map((a) => ({
                      name: a.name,
                      url: getActivityUrl(a, country.slug),
                      description: a.summary || a.description,
                  }))
                : category === 'group-trips'
                  ? (country.group_trips || []).slice(0, 20).map((g) => ({
                        name: g.name,
                        url: getGroupTripUrl(g),
                        description: g.description,
                    }))
                  : (country.packages || []).slice(0, 20).map((p) => ({
                        name: p.name,
                        url: getPackageUrl(p, country.slug),
                        description: p.summary || p.description,
                    }));

    const collectionGraph = buildCollectionPageGraph({
        name: displayTitle,
        description: displayDescription,
        canonicalPath: canonicalCategoryPath,
        items: collectionItems,
        dateModified: country.updated_at,
        breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: 'Destinations', url: '/destinations/' },
            { name: country.name, url: getDestinationUrl(country.slug) },
            { name: getCategoryLabel(), url: canonicalCategoryPath },
        ],
    });

    return (
        <div className="bg-gray-50 min-h-screen">
            <SeoHead
                title={displayTitle}
                description={displayDescription}
                canonicalPath={canonicalCategoryPath}
                structuredData={collectionGraph}
            />

            <Breadcrumb
                items={[
                    { label: 'Destinations', href: '/destinations/' },
                    { label: country.name, href: `/destinations/${country.slug}/` }
                ]}
                currentPage={getCategoryLabel()}
            />

            <DestinationHeroSection country={country} headingLevel="h2" />

            {/* Sub-Navigation Menu */}
            <SectionNavigation
                sections={subNavSections}
                activeSectionId={category}
                onSectionClick={handleSubNavClick}
            />

            {/* Full-Width Section Description Banner */}
            <div className="w-full bg-white border-b border-gray-200/60 shadow-sm py-8 md:py-10 mb-8">
                <div className="fluid-container">
                    {/* Back Link */}
                    <div className="mb-4">
                        <Link
                            to={`/destinations/${country.slug}/`}
                            className="text-primary-dark hover:text-primary font-semibold flex items-center gap-1.5 transition-colors duration-200 text-sm md:text-base"
                        >
                            <span>&larr;</span> Back to {country.name} Overview
                        </Link>
                    </div>

                    <h1 className="text-2xl md:text-4xl font-bold text-gray-900 font-playfair mb-3">
                        {displayTitle}
                    </h1>
                    <p className="text-gray-600 leading-relaxed text-base md:text-lg w-full">
                        {displayDescription}
                    </p>
                </div>
            </div>

            <div className="fluid-container pb-12">
                {renderCategory()}
            </div>
        </div>
    );

};

export default CountryCategoryPage;
