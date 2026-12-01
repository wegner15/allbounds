import React, { lazy, Suspense } from 'react';
import type { CountryWithDetails } from '../../../lib/types/api';
import DestinationOverviewSection from '../components/DestinationOverviewSection';
import WhyVisitSection from '../components/WhyVisitSection';
import BestTimeToVisitSection from '../components/BestTimeToVisitSection';

// Lazy loaded components
const InteractiveMapSection = lazy(() => import('../components/InteractiveMapSection'));

interface AboutTabProps {
    country: CountryWithDetails;
    pageDescription?: string;
    pageImage?: string;
}

const SectionLoader: React.FC = () => (
    <div className="bg-white rounded-lg shadow-sm p-6 md:p-8 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
        </div>
    </div>
);

const AboutTab: React.FC<AboutTabProps> = ({ country, pageDescription, pageImage }) => {
    return (
        <div className="space-y-6 md:space-y-8">{/* removed py-6 since sections handle spacing */}
            {/* Overview Section */}
            <DestinationOverviewSection country={country} />

            {/* Why Visit Section */}
            <WhyVisitSection
                countryName={country.name}
                countrySlug={country.slug}
                highlights={country.highlights}
                whyVisitConfig={country.why_visit_config}
                fallbackImageId={country.image_id}
            />

            {/* Best Time to Visit Section */}
            <BestTimeToVisitSection
                visitInfo={country.visit_info}
                countryName={country.name}
                countrySlug={country.slug}
            />

            {/* Interactive Map Section */}
            <Suspense fallback={<SectionLoader />}>
                <InteractiveMapSection country={country} />
            </Suspense>

        </div>
    );
};

export default AboutTab;
