/**
 * Canonical URL builders for all public frontend entities.
 *
 * Approved hierarchical URL structure:
 * - Destinations:   /destinations/:country/
 * - Dest. Category: /destinations/:country/:category/
 * - Hotels:         /destinations/:country/hotels/:slug/ (fallback /hotels/:slug/)
 * - Activities:     /destinations/:country/activities/:slug/ (uses countries[0].slug; fallback /activities/:slug/)
 * - Attractions:    /destinations/:country/attractions/:slug/ (fallback /attractions/:slug/)
 * - Tour Packages:  /destinations/:country/packages/:slug/ (fallback /packages/:slug/)
 * - Holiday Types:  /holiday-types/:slug/
 * - Group Trips:    /group-trips/:slug/
 * - Regions:        /regions/:slug/
 * - Blog:           /blog/:slug/
 */

export type DestinationCategory =
  | 'packages'
  | 'hotel-packages'
  | 'group-trips'
  | 'attractions'
  | 'hotels'
  | 'activities';

export type CountrySlugLike =
  | string
  | { slug?: string | null }
  | null
  | undefined;

export interface EntityWithCountry {
  slug: string;
  country?: { slug?: string | null } | null;
  country_slug?: string | null;
}

export interface ActivityWithCountries extends EntityWithCountry {
  countries?: Array<{ slug?: string | null }> | null;
}

const INVALID_SLUGS = new Set(['', 'unknown', 'undefined', 'null']);

function sanitizeSlug(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '');
  if (INVALID_SLUGS.has(trimmed.toLowerCase())) return undefined;
  return trimmed;
}

export function resolveCountrySlug(country?: CountrySlugLike): string | undefined {
  if (!country) return undefined;
  if (typeof country === 'string') return sanitizeSlug(country);
  return sanitizeSlug(country.slug);
}

function extractEntitySlug(entityOrSlug: string | { slug: string }): string {
  const raw = typeof entityOrSlug === 'string' ? entityOrSlug : entityOrSlug.slug;
  return sanitizeSlug(raw) || '';
}

function extractEntityCountrySlug(
  entityOrSlug: EntityWithCountry | string,
  countryFallback?: CountrySlugLike
): string | undefined {
  if (typeof entityOrSlug !== 'string') {
    const fromEntity =
      resolveCountrySlug(entityOrSlug.country) ||
      sanitizeSlug(entityOrSlug.country_slug);
    if (fromEntity) return fromEntity;
  }
  return resolveCountrySlug(countryFallback);
}

export function getDestinationUrl(country?: CountrySlugLike): string {
  const slug = resolveCountrySlug(country);
  return slug ? `/destinations/${slug}/` : '/destinations/';
}

export function getDestinationCategoryUrl(
  country: CountrySlugLike,
  category: DestinationCategory
): string {
  const slug = resolveCountrySlug(country);
  if (slug) {
    return `/destinations/${slug}/${category}/`;
  }
  if (category === 'hotel-packages') return '/packages/';
  return `/${category}/`;
}

export function getHotelUrl(
  hotelOrSlug: EntityWithCountry | string,
  countryOverride?: CountrySlugLike
): string {
  const slug = extractEntitySlug(hotelOrSlug);
  if (!slug) return '/hotels/';
  const countrySlug = extractEntityCountrySlug(hotelOrSlug, countryOverride);
  return countrySlug
    ? `/destinations/${countrySlug}/hotels/${slug}/`
    : `/hotels/${slug}/`;
}

export function getActivityUrl(
  activityOrSlug: ActivityWithCountries | string,
  countryFallback?: CountrySlugLike
): string {
  const slug = extractEntitySlug(activityOrSlug);
  if (!slug) return '/activities/';
  let countrySlug: string | undefined;
  if (typeof activityOrSlug !== 'string') {
    countrySlug =
      resolveCountrySlug(activityOrSlug.country) ||
      sanitizeSlug(activityOrSlug.country_slug) ||
      resolveCountrySlug(
        activityOrSlug.countries?.find((c) => Boolean(sanitizeSlug(c?.slug)))
      );
  }
  if (!countrySlug) {
    countrySlug = resolveCountrySlug(countryFallback);
  }
  return countrySlug
    ? `/destinations/${countrySlug}/activities/${slug}/`
    : `/activities/${slug}/`;
}

export function getAttractionUrl(
  attractionOrSlug: EntityWithCountry | string,
  countryOverride?: CountrySlugLike
): string {
  const slug = extractEntitySlug(attractionOrSlug);
  if (!slug) return '/attractions/';
  const countrySlug = extractEntityCountrySlug(attractionOrSlug, countryOverride);
  return countrySlug
    ? `/destinations/${countrySlug}/attractions/${slug}/`
    : `/attractions/${slug}/`;
}

export function getPackageUrl(
  pkgOrSlug: EntityWithCountry | string,
  countryOverride?: CountrySlugLike
): string {
  const slug = extractEntitySlug(pkgOrSlug);
  if (!slug) return '/packages/';
  const countrySlug = extractEntityCountrySlug(pkgOrSlug, countryOverride);
  return countrySlug
    ? `/destinations/${countrySlug}/packages/${slug}/`
    : `/packages/${slug}/`;
}

export function getHolidayTypeUrl(slugOrObj: string | { slug: string }): string {
  const slug = extractEntitySlug(slugOrObj);
  return slug ? `/holiday-types/${slug}/` : '/holiday-types/';
}

export function getGroupTripUrl(slugOrObj: string | { slug: string }): string {
  const slug = extractEntitySlug(slugOrObj);
  return slug ? `/group-trips/${slug}/` : '/group-trips/';
}

export function getRegionUrl(slugOrObj: string | { slug: string }): string {
  const slug = extractEntitySlug(slugOrObj);
  return slug ? `/regions/${slug}/` : '/regions/';
}

export function getBlogUrl(slugOrObj: string | { slug: string }): string {
  const slug = extractEntitySlug(slugOrObj);
  return slug ? `/blog/${slug}/` : '/blog/';
}
