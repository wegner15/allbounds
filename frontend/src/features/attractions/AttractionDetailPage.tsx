import React, { useMemo, useEffect } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { MapPin, Clock, DollarSign, ChevronLeft, ChevronRight } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import DOMPurify from 'dompurify';
import SeoHead from '../../components/seo/SeoHead';
import { buildAttractionGraph } from '../../lib/schema-builders';
import {
  getAttractionUrl,
  getDestinationCategoryUrl,
  getDestinationUrl,
  getGroupTripUrl,
  getHotelUrl,
  getPackageUrl,
  resolveCountrySlug,
} from '../../lib/urls';
import { useAttractionTrips } from '../../hooks/useAttractionTrips';
import { RichTextDisplay } from '../../components/ui/RichTextDisplay';
import Button from '../../components/ui/Button';
import GridGallery from '../../components/ui/GridGallery';
import Breadcrumb from '../../components/layout/Breadcrumb';
import { getImageUrlWithFallback, IMAGE_VARIANTS } from '../../utils/imageUtils';
import ActivityCard from '../destinations/components/ActivityCard';
import SimilarAttractions from '../../components/recommendations/SimilarAttractions';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet icon issue - do this once when component mounts
let defaultIconFixed = false;
const fixLeafletDefaultIcon = () => {
  if (!defaultIconFixed && typeof window !== 'undefined') {
    try {
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });
      defaultIconFixed = true;
    } catch (e) {
      console.warn('Failed to fix Leaflet default icon:', e);
    }
  }
};

const AttractionDetailPage: React.FC = () => {
  // Fix Leaflet icon on mount
  useEffect(() => {
    fixLeafletDefaultIcon();
  }, []);

  const { slug } = useParams<{ slug: string; destination?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: attractionData, isLoading, error } = useAttractionTrips(slug || '');
  const {
    attraction,
    packages = [],
    group_trips = [],
    activities = [],
    hotels = [],
    total_packages = 0,
    total_group_trips = 0
  } = attractionData || {};

  useEffect(() => {
    if (!attraction?.slug) return;
    const canonical = getAttractionUrl(attraction);
    if (location.pathname !== canonical) {
      navigate(`${canonical}${location.search}${location.hash}`, { replace: true });
    }
  }, [attraction, location.pathname, location.search, location.hash, navigate]);

  // Get all available images for the gallery (memoized to avoid recalculation)
  const getAllImages = useMemo(() => {
    if (!attraction) return [];
    const images: Array<{
      id: number;
      filename: string;
      alt_text?: string;
      title?: string;
      caption?: string;
      width?: number;
      height?: number;
      file_path: string;
    }> = [];

    if (attraction.gallery_images) {
      images.push(...attraction.gallery_images.map(img => ({ ...img, filename: img.file_path })));
    }

    const mainImageSource = attraction.image_id || attraction.cover_image;
    if (mainImageSource) {
      const mainImageUrl = getImageUrlWithFallback(mainImageSource, IMAGE_VARIANTS.LARGE);
      if (!images.some(img => img.file_path === mainImageUrl)) {
        images.unshift({
          id: 0, // Placeholder ID
          file_path: mainImageUrl,
          filename: mainImageUrl,
          alt_text: `${attraction.name} Main Image`,
        });
      }
    }

    return images;
  }, [attraction]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading attraction details...</p>
        </div>
      </div>
    );
  }

  if (error || !attractionData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Attraction Not Found</h1>
          <p className="text-gray-600 mb-6">The attraction you're looking for doesn't exist or has been removed.</p>
          <Link to="/" className="text-teal-600 hover:text-teal-800">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  const countrySlug = resolveCountrySlug(attraction?.country);
  const canonicalAttractionPath = attraction?.slug
    ? getAttractionUrl(attraction)
    : getAttractionUrl(slug || '', countrySlug);

  const rawAttractionDesc = attraction?.summary ||
    attraction?.description?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() ||
    `Explore ${attraction?.name?.trim() || 'this attraction'} with Allbound Vacations.`;
  const attractionDesc = rawAttractionDesc.length > 155
    ? `${rawAttractionDesc.substring(0, 152).trim()}...`
    : rawAttractionDesc;

  const attractionUpdatedAt = (attraction as any)?.updated_at as string | undefined;
  const formattedUpdatedAt = attractionUpdatedAt
    ? new Date(attractionUpdatedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  const attractionGraph = buildAttractionGraph({
    name: attraction?.name?.trim() || 'Attraction',
    slug: slug || attraction?.slug || '',
    description: attractionDesc,
    image: getAllImages[0]?.file_path || undefined,
    canonicalPath: canonicalAttractionPath,
    country: attraction?.country
      ? { name: attraction.country.name, slug: attraction.country.slug }
      : undefined,
    city: attraction?.city,
    address: attraction?.address,
    latitude: attraction?.latitude,
    longitude: attraction?.longitude,
    openingHours: (attraction as any)?.opening_hours,
    price: attraction?.price,
    dateModified: attractionUpdatedAt,
    breadcrumbs:
      countrySlug && attraction?.country?.name
        ? [
            { name: 'Home', url: '/' },
            { name: 'Destinations', url: '/destinations/' },
            { name: attraction.country.name, url: getDestinationUrl(countrySlug) },
            { name: 'Attractions', url: getDestinationCategoryUrl(countrySlug, 'attractions') },
            { name: attraction?.name?.trim() || 'Attraction', url: canonicalAttractionPath },
          ]
        : [
            { name: 'Home', url: '/' },
            { name: 'Attractions', url: '/attractions/' },
            { name: attraction?.name?.trim() || 'Attraction', url: canonicalAttractionPath },
          ],
  });

  return (
    <>
      <SeoHead
        title={attraction?.name?.trim() || 'Attraction'}
        description={attractionDesc}
        canonicalPath={canonicalAttractionPath}
        image={getAllImages[0]?.file_path || undefined}
        type="article"
        keywords={[
          attraction?.name?.trim() || 'attraction',
          attraction?.country?.name,
          'attraction', 'sightseeing', 'travel',
        ].filter(Boolean) as string[]}
        structuredData={attractionGraph}
      />
      <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb Section */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Breadcrumb
            items={
              countrySlug && attraction?.country?.name
                ? [
                    { label: 'Destinations', path: '/destinations/' },
                    { label: attraction.country.name, path: getDestinationUrl(countrySlug) },
                    { label: 'Attractions', path: getDestinationCategoryUrl(countrySlug, 'attractions') },
                    { label: attraction?.name || 'Attraction' },
                  ]
                : [
                    { label: 'Attractions', path: '/attractions/' },
                    { label: attraction?.name || 'Attraction' },
                  ]
            }
          />
        </div>
      </div>

      {/* Hero Section - Header & Gallery */}
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6">
          <div className="mb-5">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-2.5 font-playfair tracking-tight">
              {attraction?.name}
            </h1>

            <div className="flex flex-wrap items-center gap-5 text-gray-600 text-sm">
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-1.5 text-teal-600" />
                <span>{attraction?.city && `${attraction.city}, `}{attraction?.country?.name}</span>
              </div>

              {attraction?.duration_minutes && (
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1.5 text-teal-600" />
                  <span>{Math.floor(attraction.duration_minutes / 60)}h {attraction.duration_minutes % 60}m visit</span>
                </div>
              )}

              {attraction?.price !== undefined && (
                <div className="flex items-center">
                  <DollarSign className="h-4 w-4 mr-1 text-teal-600" />
                  <span className="font-semibold text-gray-900">From ${attraction.price}</span>
                </div>
              )}

              {formattedUpdatedAt && (
                <div className="text-xs text-gray-500">
                  Last updated:{' '}
                  <time dateTime={attractionUpdatedAt}>{formattedUpdatedAt}</time>
                </div>
              )}
            </div>
          </div>

          {/* Grid Gallery */}
          <GridGallery images={getAllImages} className="mb-4" />
        </div>
      </div>

      {/* Content Section (Rest of the page) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Description */}
            {attraction?.description && (
              <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Attraction</h2>
                <RichTextDisplay content={attraction.description} />
              </div>
            )}

            {/* Related Activities Section */}
            {activities?.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Related Activities</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {activities.map((activity) => (
                    <ActivityCard key={activity.id} activity={activity as any} />
                  ))}
                </div>
              </div>
            )}

            {/* Packages Section */}
            {packages?.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Travel Packages ({total_packages})
                  </h2>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        const container = document.getElementById('packages-scroll');
                        if (container) container.scrollLeft -= 300;
                      }}
                      className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => {
                        const container = document.getElementById('packages-scroll');
                        if (container) container.scrollLeft += 300;
                      }}
                      className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div
                  id="packages-scroll"
                  className="flex space-x-4 overflow-x-auto scrollbar-hide pb-4"
                  style={{ scrollBehavior: 'smooth' }}
                >
                  {packages?.map(pkg => (
                    <div key={pkg?.id} className="flex-shrink-0 w-80 bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                      <Link to={getPackageUrl(pkg, attraction?.country)}>
                        <img
                          src={getImageUrlWithFallback(pkg?.cover_image, IMAGE_VARIANTS.MEDIUM)}
                          alt={pkg?.name}
                          className="w-full h-48 object-cover"
                        />
                      </Link>
                      <div className="p-4">
                        {/* Tags */}
                        <div className="flex flex-wrap gap-2 mb-3">
                          {pkg?.country && (
                            <span className="inline-block bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded">
                              {pkg?.country?.name}
                            </span>
                          )}
                          <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                            {pkg?.duration_days} days
                          </span>
                        </div>

                        <Link to={getPackageUrl(pkg, attraction?.country)} className="block">
                          <h3 className="text-lg font-medium text-charcoal hover:text-hover transition-colors mb-2">
                            {pkg?.name}
                          </h3>
                        </Link>
                        {pkg?.summary && (
                          <div
                            className="text-gray-600 text-sm mb-4 line-clamp-2"
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(pkg.summary) }}
                          />
                        )}

                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <span className="font-bold text-lg">From ${pkg?.price}</span>
                            <span className="text-gray-600 text-sm"> / person</span>
                          </div>
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Group Trips Section */}
            {group_trips?.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Group Trips ({total_group_trips})
                  </h2>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        const container = document.getElementById('group-trips-scroll');
                        if (container) container.scrollLeft -= 300;
                      }}
                      className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => {
                        const container = document.getElementById('group-trips-scroll');
                        if (container) container.scrollLeft += 300;
                      }}
                      className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div
                  id="group-trips-scroll"
                  className="flex space-x-4 overflow-x-auto scrollbar-hide pb-4"
                  style={{ scrollBehavior: 'smooth' }}
                >
                  {group_trips?.map((trip) => {
                    return (
                      <div key={trip.id} className="flex-shrink-0 w-80 bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                        <Link to={getGroupTripUrl(trip)}>
                          <img
                            src={getImageUrlWithFallback(trip.cover_image, IMAGE_VARIANTS.MEDIUM, '/group_trips.jpeg')}
                            alt={trip.name}
                            className="w-full h-48 object-cover"
                          />
                        </Link>
                        <div className="p-4">
                          {/* Tags */}
                          <div className="flex flex-wrap gap-2 mb-3">
                            {trip?.country && (
                              <span className="inline-block bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded-full">
                                📍 {trip?.country?.name}
                              </span>
                            )}
                            {trip?.duration_days && (
                              <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                                ⏱️ {trip.duration_days} days
                              </span>
                            )}
                          </div>

                          <Link to={getGroupTripUrl(trip)} className="block">
                            <h3 className="text-lg font-semibold text-charcoal hover:text-hover transition-colors mb-2">
                              {trip?.name}
                            </h3>
                          </Link>
                          {trip?.summary && (
                            <div
                              className="text-gray-600 text-sm mb-3 line-clamp-2"
                              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(trip.summary) }}
                            />
                          )}

                          {/* Trip Details */}
                          <div className="space-y-2 mb-4">
                            {/* Group Size */}
                            {trip?.max_participants && (
                              <div className="flex items-center text-sm text-gray-600">
                                <svg className="w-4 h-4 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <span>
                                  Group size: {`Max ${trip?.max_participants}`} people
                                </span>
                              </div>
                            )}

                          </div>


                          {/* Price */}
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-baseline">
                                <span className="text-sm text-gray-500">From</span>
                                <span className="font-bold text-xl text-primary ml-1">${trip.price}</span>
                              </div>
                              <span className="text-gray-600 text-xs">per person</span>
                            </div>
                          </div>

                          {/* Action Button */}
                          <div className="mt-4 pt-3 border-t border-gray-100">
                            <Link to={getGroupTripUrl(trip)}>
                              <Button variant="primary" size="sm" className="w-full">
                                View Details & Book
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Nearby Hotels */}
            {hotels && hotels.length > 0 && (
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                  <span className="bg-teal-100 text-teal-800 p-2 rounded-lg mr-3">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </span>
                  Nearby Hotels
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {hotels.map((hotel) => (
                    <Link
                      key={hotel.id}
                      to={getHotelUrl(hotel, attraction?.country)}
                      className="group block bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-all duration-300"
                    >
                      {/* Hotel image */}
                      <div className="h-48 overflow-hidden relative">
                        <img
                          src={getImageUrlWithFallback(hotel.cover_image || hotel.image_url, IMAGE_VARIANTS.MEDIUM)}
                          alt={hotel.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {hotel.stars && (
                          <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md shadow-sm">
                            <span className="text-yellow-500 font-bold">★ {hotel.stars}</span>
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-lg text-gray-900 group-hover:text-teal-600 transition-colors mb-2 line-clamp-1">
                          {hotel.name}
                        </h3>
                        <div className="flex items-center justify-between text-sm text-gray-600">
                          {hotel.city && (
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                              {hotel.city}
                            </span>
                          )}
                          {hotel.price_category && (
                            <span className="bg-gray-100 px-2 py-1 rounded text-xs font-medium uppercase tracking-wide">
                              {hotel.price_category}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* No trips message */}
            {packages?.length === 0 && group_trips?.length === 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6 text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">No Trips Available</h2>
                <p className="text-gray-600 mb-6">
                  Currently, there are no travel packages or group trips that include this attraction.
                </p>
                <Link to="/packages/">
                  <Button>Browse All Packages</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Interactive Map */}
            {attraction?.latitude && attraction?.longitude && (
              <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Location Map</h3>
                <div className="h-64 rounded-lg overflow-hidden">
                  <MapContainer
                    center={[attraction?.latitude, attraction?.longitude]}
                    zoom={13}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />
                    <Marker position={[attraction?.latitude, attraction?.longitude]}>
                      <Popup>
                        <div className="text-center">
                          <h4 className="font-semibold">{attraction?.name}</h4>
                          {attraction?.city && (
                            <p className="text-sm text-gray-600">{attraction?.city}, {attraction?.country?.name}</p>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  </MapContainer>
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Location Details</h3>

              <div className="space-y-3">
                <div className="flex items-start">
                  <MapPin className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900">Address</p>
                    <p className="text-gray-600">
                      {attraction?.address || 'Address not available'}
                      {attraction?.city && (
                        <>
                          <br />
                          {attraction?.city}, {attraction?.country?.name}
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {attraction?.latitude && attraction?.longitude && (
                  <div className="flex items-start">
                    <MapPin className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">Coordinates</p>
                      <p className="text-gray-600">
                        {attraction?.latitude?.toFixed(6)}, {attraction?.longitude?.toFixed(6)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <h4 className="font-medium text-gray-900 mb-3">Quick Stats</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Travel Packages:</span>
                    <span className="font-medium">{total_packages}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Group Trips:</span>
                    <span className="font-medium">{total_group_trips}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Attractions Section */}
        {attraction && (
          <SimilarAttractions
            currentAttractionId={attraction.id}
            countryId={attraction.country?.id}
          />
        )}
      </div>
      </div>
    </>
  );
};

export default AttractionDetailPage;
