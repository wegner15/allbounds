import type { ContentTag } from './content-tag';

// API response types based on the backend schemas

// Base types
export interface BaseModel {
  id: number;
  created_at: string;
  updated_at: string;
}

export interface PriceChartHotelSummary {
  id: number;
  name: string;
  slug: string;
  stars?: number;
  address?: string;
  city?: string;
  price_category?: string;
  image_url?: string;
  cover_image?: string;
  summary?: string;
}

export interface PriceChartHotelOption {
  id?: number;
  price_chart_id?: number;
  hotel_id: number;
  price_supplement: number;
  room_type?: string;
  is_default: boolean;
  is_active: boolean;
  order_index?: number;
  hotel?: PriceChartHotelSummary;
}

export interface HotelPriceChartNightRate {
  id?: number;
  price_chart_id?: number;
  nights: number;
  price: number;
  price_per_night?: number;
  room_type?: string;
  meal_plan?: string;
  is_default?: boolean;
  order_index?: number;
  is_active?: boolean;
}

export interface PriceChart extends BaseModel {
  package_id?: number;
  group_trip_id?: number;
  hotel_id?: number;
  title: string;
  start_date: string;
  end_date: string;
  price: number;
  booking_price?: number;
  notes?: string;
  is_active: boolean;
  hotel_options?: PriceChartHotelOption[];
  night_rates?: HotelPriceChartNightRate[];
}


export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

// Region types
export interface Region extends BaseModel {
  name: string;
  description: string;
  summary?: string;
  slug: string;
  image_url?: string;
  image_id?: string;
  is_active: boolean;
}

// Country in region type (simplified for embedding in RegionWithCountries)
export interface CountryInRegion {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_id?: string;
  is_active: boolean;
  is_featured?: boolean;
}

// Region with countries type
export interface RegionWithCountries extends BaseModel {
  name: string;
  description: string;
  slug: string;
  image_url?: string;
  image_id?: string;
  is_active: boolean;
  countries: CountryInRegion[];
}

// Why Visit section types
export interface WhyVisitHighlight {
  title: string;
  desc: string;
  image_id?: string | null;
  icon?: string | null;
  link_url?: string | null;
  link_label?: string | null;
}

export interface WhyVisitBottomHighlight {
  icon?: string | null;
  label: string;
}

export interface WhyVisitConfig {
  background_image_id?: string | null;
  eyebrow?: string | null;
  title?: string | null;
  subtitle?: string | null;
  bottom_highlights?: WhyVisitBottomHighlight[] | null;
  cta_label?: string | null;
  cta_url?: string | null;
}

// Country types
export interface Country extends BaseModel {
  name: string;
  description: string;
  summary?: string;
  slug: string;
  region_id: number;
  region: Region;
  image_url?: string;
  image_id?: string;
  is_active: boolean;
  is_favorite: boolean;
  capital?: string;
  currency?: string;
  language?: string;
  population?: number;
  timezone?: string;
  latitude?: number;
  longitude?: number;
  package_count?: number;
  media_assets?: MediaAsset[];
  faqs?: { question: string; answer: string }[];
  highlights?: WhyVisitHighlight[] | null;
  why_visit_config?: WhyVisitConfig | null;
  category_intros?: Record<string, { title?: string; description?: string; hero_image_id?: string }>;
}

export interface CountryCreate {
  name: string;
  description?: string;
  summary?: string;
  region_id: number;
  image_id?: string;
  media_asset_ids?: number[];
  is_favorite?: boolean;
  highlights?: WhyVisitHighlight[] | null;
  why_visit_config?: WhyVisitConfig | null;
  category_intros?: Record<string, { title?: string; description?: string; hero_image_id?: string }>;
}


export interface CountryUpdate extends Partial<CountryCreate> {
  is_active?: boolean;
  is_favorite?: boolean;
}

// Country Visit Info types
export interface MonthlyVisitRating {
  month: string;
  rating: 'excellent' | 'good' | 'fair' | 'poor' | 'discouraged';
  notes?: string;
}

export interface CountryVisitInfo extends BaseModel {
  country_id: number;
  monthly_ratings: MonthlyVisitRating[];
  general_notes?: string;
}

// Country with destinations details
export interface CountryWithDetails extends Country {
  packages: Package[];
  group_trips: GroupTripWithDepartures[];
  attractions: (Attraction & { cover_image?: string | null })[];
  accommodations: Accommodation[];
  hotels: (Hotel & { cover_image?: string | null })[];
  activities: Activity[];
  visit_info?: CountryVisitInfo;
  media_assets: MediaAsset[];
}

// Group trip with departures for country details
export interface GroupTripWithDepartures {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  duration_days: number;
  max_participants: number;
  min_participants: number;
  image_id?: string;
  is_active: boolean;
  itinerary?: string | PackageItineraryDay[] | null;
  departures: GroupTripDeparture[];
  country_id?: number;
  country?: Country;
  countries?: Country[];
  country_ids?: number[];
}

// Activity types
export interface Activity extends BaseModel {
  name: string;
  description: string;
  summary?: string;
  slug: string;
  image_url?: string;
  image_id?: string;
  is_active: boolean;
  is_featured: boolean;
  order_index?: number;
  countries: Country[];
  cover_image?: MediaAsset;
  tags?: ContentTag[];
  tag_ids?: number[];
  highlights?: string[];
  inclusions?: string[];
  exclusions?: string[];
}

export interface ActivityResponse extends Activity {
  media_assets: MediaAsset[];
  cover_image_id?: number;
  cover_image?: MediaAsset;
}

export interface ActivityTripsResponse {
  packages: Package[];
  group_trips: GroupTrip[];
  total_packages: number;
  total_group_trips: number;
}

export interface ActivityCreate {
  name: string;
  description?: string;
  summary?: string;
  is_active?: boolean;
  is_featured?: boolean;
  cover_image_id?: number | null;
  media_asset_ids?: number[];
  country_ids?: number[];
  tag_ids?: number[];
  highlights?: string[];
  inclusions?: string[];
  exclusions?: string[];
}

export type ActivityUpdate = Partial<ActivityCreate>;

// Attraction types
export interface Attraction extends BaseModel {
  name: string;
  description?: string;
  slug: string;
  country_id: number;
  country: Country;
  image_url?: string;
  image_id?: string;
  cover_image?: string;
  is_active: boolean;
  is_featured?: boolean;
  location?: string;
  entry_fee?: number;
  opening_hours?: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  summary?: string;
  tags?: ContentTag[];
  tag_ids?: number[];
}

// Accommodation types
// Hotel Type
export interface HotelType extends BaseModel {
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
}

// Accommodation types (keeping existing)
export interface Accommodation extends BaseModel {
  name: string;
  description: string;
  slug: string;
  country_id: number;
  country: Country;
  hotel_type_id?: number;
  hotel_type?: HotelType;
  image_url?: string;
  image_id?: string;
  is_active: boolean;
  address?: string;
  stars?: number;
  price_per_night?: number;
  amenities?: string[];
  city?: string;
  price_category?: string;
  check_in_time?: string;
  check_out_time?: string;
  latitude?: number;
  longitude?: number;
}

// Hotel alias if needed, or update if it exists.
// Based on previous search, I didn't see distinct `interface Hotel` but it was usage in `CountryWithDetails`.
// Let's assume Accommodation is the main one or aliases exist.
// Actually, `CountryWithDetails` uses `Hotel`.
// Hotel alias removed in favor of explicit interface below


// Gallery image type
export interface GalleryImage {
  id: number;
  filename: string;
  alt_text?: string;
  title?: string;
  caption?: string;
  width?: number;
  height?: number;
  file_path: string;
}

// Amenity types
export interface Amenity extends BaseModel {
  name: string;
  description?: string;
  icon?: string;
  category?: string;
  is_popular?: boolean;
  is_active: boolean;
}

export interface AmenityCreate {
  name: string;
  description?: string;
  icon?: string;
  category?: string;
  is_popular?: boolean;
}

export type AmenityUpdate = Partial<AmenityCreate> & {
  is_active?: boolean;
};

// Hotel Price Chart Night Rate type
export interface HotelPriceChartNightRate {
  id?: number;
  price_chart_id?: number;
  nights: number;
  price: number;
  price_per_night?: number;
  room_type?: string;
  meal_plan?: string;
  is_default?: boolean;
  order_index?: number;
  is_active?: boolean;
}

// Hotel Price Chart type
export interface HotelPriceChart {
  id: number;
  hotel_id?: number;
  title: string;
  start_date: string;
  end_date: string;
  price: number;
  booking_price?: number;
  notes?: string;
  is_active?: boolean;
  night_rates?: HotelPriceChartNightRate[];
}

// Hotel types
export interface Hotel extends BaseModel {
  name: string;
  summary?: string;
  description?: string;
  slug: string;
  country_id?: number;
  country?: Country;
  hotel_type_id?: number;
  hotel_type?: HotelType;
  image_url?: string;
  image_id?: string;
  cover_image?: string;
  is_active: boolean;
  address?: string;
  city?: string;
  stars?: number;
  price_category?: string;
  amenities?: Amenity[];
  amenity_ids?: number[];
  tags?: ContentTag[];
  tag_ids?: number[];
  check_in_time?: string;
  check_out_time?: string;
  latitude?: number;
  longitude?: number;
  price_charts?: HotelPriceChart[];
  lowestPrice?: number | null;
}


// Hotel with gallery
export interface HotelWithGallery extends Hotel {
  cover_image?: string;
  gallery_images: GalleryImage[];
  check_in_time?: string;
  check_out_time?: string;
}

// Holiday Type types
export interface HolidayType extends BaseModel {
  name: string;
  description: string;
  slug: string;
  image_url?: string;
  image_id?: string;
  icon?: string;
  order_index: number;
  is_active: boolean;
  is_featured?: boolean;
}

// Package types
export interface Package extends BaseModel {
  name: string;
  description: string;
  summary?: string;
  slug: string;
  country_id: number;
  country: Country;
  duration_days: number;
  price: number;
  image_url?: string;
  image_id?: string;
  is_active: boolean;
  is_featured: boolean;
  order_index?: number;
  is_deal: boolean;
  package_type?: 'safari' | 'holiday' | string;
  inclusions?: InclusionExclusionItem[];
  exclusions?: InclusionExclusionItem[];
  inclusion_items?: InclusionExclusionItem[];
  itinerary?: PackageItineraryDay[];
  holiday_types: HolidayType[];
  gallery_images?: MediaAsset[];
  blog_post_ids?: number[];
  blog_posts?: BlogPost[];
  rating?: number;
  review_count?: number;
  highlights?: string[];
  faqs?: { question: string; answer: string }[];
  conversion_triggers?: string[];
  countries?: Country[];      // additional destinations (multi-destination)
  country_ids?: number[];     // IDs of additional destinations
}

// Package with gallery
export interface PackageWithGallery extends Omit<Package, 'gallery_images'> {
  cover_image?: string;
  gallery_images: GalleryImage[];
}

export interface PaginatedPackageResponse {
  items: Package[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

// Comprehensive Package Detail types for tour page redesign
export interface CountrySummary {
  id: number;
  name: string;
  slug: string;
  image_id?: string;
}

export interface HolidayTypeSummary {
  id: number;
  name: string;
  slug: string;
  icon?: string;
}

export interface MediaAssetSummary {
  id: number;
  image_id?: string;
  storage_key?: string;
  file_path?: string;
  filename?: string;
  title?: string;
  caption?: string;
  alt_text?: string;
  width?: number;
  height?: number;
  order_index?: number;
}

export interface AmenitySummary {
  id: number;
  name: string;
  icon?: string;
  category?: string;
}

export interface HotelSummary {
  id: number;
  name: string;
  slug: string;
  summary?: string;
  city?: string;
  stars?: number;
  image_id?: string;
  image_url?: string;
  latitude?: number;
  longitude?: number;
  country?: { id?: number; name?: string; slug?: string | null } | null;
  country_slug?: string | null;
  amenities: AmenitySummary[];
}

export interface AttractionSummary {
  id: number;
  name: string;
  slug: string;
  summary?: string;
  description?: string;
  city?: string;
  image_id?: string;
  image_url?: string;
  latitude?: number;
  longitude?: number;
  country?: { id?: number; name?: string; slug?: string | null } | null;
  country_slug?: string | null;
}

export interface ItineraryActivityDetail {
  id: number;
  time?: string;
  activity_title: string;
  activity_description?: string;
  location?: string;
  duration_hours?: number;
  is_meal: boolean;
  meal_type?: string;
  order_index: number;
}

export interface ActivitySummary {
  id: number;
  name: string;
  slug?: string;
  summary?: string;
  description?: string;
  duration_minutes?: number;
}

export interface ItineraryItemDetail {
  id: number;
  day_number: number;
  date?: string;
  title: string;
  description?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  accommodation_notes?: string;
  hotels: HotelSummary[];
  attractions: AttractionSummary[];
  custom_activities: ItineraryActivityDetail[];
  linked_activities: ActivitySummary[];
}

export interface InclusionDetail {
  id: number;
  name: string;
  description?: string;
  icon?: string;
  category?: string;
}

export interface ExclusionDetail {
  id: number;
  name: string;
  description?: string;
  icon?: string;
  category?: string;
}

export interface ReviewDetail {
  id: number;
  title?: string;
  content: string;
  rating: number;
  reviewer_name: string;
  is_approved: boolean;
  is_featured: boolean;
  order_index?: number;
  created_at: string;
}

export interface PriceChartDetail {
  id: number;
  title: string;
  start_date: string;
  end_date: string;
  price: number;
  booking_price?: number;
  notes?: string;
  is_active: boolean;
  hotel_options?: PriceChartHotelOption[];
}

export interface PackageDetailResponse {
  id: number;
  name: string;
  slug: string;
  summary?: string;
  description?: string;
  duration_days?: number;
  price?: number;
  image_id?: string;
  is_active: boolean;
  is_featured: boolean;
  order_index?: number;
  is_deal: boolean;
  package_type?: 'safari' | 'holiday' | string;
  highlights?: string[];
  created_at: string;
  updated_at: string;
  country: CountrySummary;
  holiday_types: HolidayTypeSummary[];
  media_assets: MediaAssetSummary[];
  itinerary_items: ItineraryItemDetail[];
  inclusion_items: InclusionDetail[];
  exclusion_items: ExclusionDetail[];
  hotels: HotelSummary[];
  attractions: AttractionSummary[];
  reviews: ReviewDetail[];
  price_charts: PriceChartDetail[];
  blog_posts: BlogPost[];
}

export interface InclusionExclusionItem {
  id: string;
  name: string;
  description?: string;
  icon?: string;
}

export interface PackageItineraryDay {
  day?: number;
  title?: string;
  description?: string;
  activities?: {
    time?: string;
    title: string;
    description?: string;
    duration?: string;
    image?: string;
  }[];
  accommodation?: {
    id: string;
    name: string;
    description?: string;
    stars?: number;
    image?: string;
    link?: string;
  };
}

// Group Trip types
export interface GroupTrip extends BaseModel {
  name: string;
  summary?: string;
  description: string;
  slug: string;
  country_id: number;
  country: Country;
  duration_days: number;
  price: number;
  image_url?: string;
  image_id?: string;
  package_id?: number;
  is_active: boolean;
  inclusions?: string[];
  exclusions?: string[];
  itinerary?: string | PackageItineraryDay[] | null;
  holiday_types: HolidayType[];
  gallery_images?: MediaAsset[];
  rating?: number;
  review_count?: number;
  max_participants?: number;
  min_participants?: number;
  departures: GroupTripDeparture[];
  price_charts?: PriceChart[];
  conversion_triggers?: string[];

  countries?: Country[];      // additional destinations (multi-destination)
  country_ids?: number[];     // IDs of additional destinations
}

// Group Trip with gallery
export interface GroupTripWithGallery extends Omit<GroupTrip, 'gallery_images'> {
  cover_image?: string;
  gallery_images: GalleryImage[];
}

export interface GroupTripDeparture {
  id: number;
  group_trip_id: number;
  start_date: string;
  end_date: string;
  price: number;
  available_spots: number;
  is_active: boolean;
}

// Blog types
export interface BlogPost extends BaseModel {
  title: string;
  content: string;
  summary?: string;
  slug: string;
  cover_image_id?: string;
  cover_image_url?: string;
  is_published?: boolean;
  is_active: boolean;
  is_featured: boolean;
  order_index?: number;
  author_id?: number;
  author?: User;
  published_at?: string;
  tags: Tag[];
  package_ids?: number[];
  packages?: Package[];
}

export interface Tag extends BaseModel {
  name: string;
  slug: string;
}

// Media types
export interface Media {
  id: string;
  filename: string;
  size: number;
  mime_type: string;
  url: string;
  alt_text?: string;
  width?: number;
  height?: number;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset extends BaseModel {
  filename: string;
  original_filename?: string;
  file_path: string;
  storage_key?: string;
  file_size: number;
  content_type: string;
  width?: number;
  height?: number;
  alt_text?: string;
  title?: string;
  caption?: string;
  is_public?: boolean;
  is_active: boolean;
  entity_type?: string;
  entity_id?: number;
  created_by_id: number;
  url?: string;
}

// User types
export interface Role {
  id: number;
  name: string;
  description?: string;
}

export interface User extends BaseModel {
  email: string;
  first_name?: string;
  last_name?: string;
  is_active: boolean;
  is_superuser: boolean;
  last_login?: string;
  roles?: Role[];
}

// Review types
export interface Review extends BaseModel {
  content: string;
  rating: number;
  author_name: string;
  author_email: string;
  is_approved: boolean;
  entity_type: 'package' | 'group_trip' | 'accommodation';
  entity_id: number;
}

// Search types
export interface SearchResult {
  id: number;
  type: 'country' | 'region' | 'package' | 'group_trip' | 'accommodation' | 'attraction' | 'activity' | 'blog_post' | 'holiday_type';
  title: string;
  description: string;
  slug: string;
  image_url?: string;
  url: string;
  highlights?: string[];
  score: number;
}

// Authentication types
export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
}

// Error response
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

// Booking types
export interface Traveler {
  id?: number;
  full_name: string;
  traveler_type: 'adult' | 'child';
  age?: number;
}

export interface Booking extends BaseModel {
  booking_type: 'package' | 'group_trip';
  entity_slug: string;
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  country_of_origin?: string;
  number_of_adults: number;
  number_of_children: number;
  travelers: Traveler[];
  special_requests?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  source: string;
  partner_id?: number;
  partner_code?: string;
  partner?: Partner;
  price_chart_id?: number;
  selected_hotel_id?: number;
  selected_hotel_name?: string;
  selected_hotel_supplement?: number;
  selected_room_type?: string;
  calculated_total_price?: number;
}

export interface BookingCreate {
  booking_type: 'package' | 'group_trip' | 'hotel';
  entity_id: number;
  entity_slug: string;
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  country_of_origin?: string;
  number_of_adults: number;
  number_of_children: number;
  travelers: Traveler[];
  special_requests?: string;
  source: string;
  departure_id?: number;
  partner_code?: string;
  price_chart_id?: number;
  selected_hotel_id?: number;
  selected_hotel_name?: string;
  selected_hotel_supplement?: number;
  selected_room_type?: string;
  selected_meal_plan?: string;
  number_of_nights?: number;
  calculated_total_price?: number;
}

// Inquiry types
export interface Inquiry extends BaseModel {
  name: string;
  email: string;
  phone?: string;
  country_of_origin?: string;
  subject: string;
  message: string;
  source: string;
  status: 'new' | 'in_progress' | 'resolved' | 'closed';
  is_read: boolean;
  details?: Record<string, any>;
}

export interface InquiryCreate {
  name: string;
  email: string;
  phone?: string;
  country_of_origin?: string;
  subject: string;
  message: string;
  source: string;
  details?: Record<string, any>;
}

// Stats types
export interface RecentActivityItem {
  id: number;
  action: string;
  entity_type: string;
  entity_id: number;
  user_name: string;
  created_at: string;
}

export interface RecentBookingItem {
  id: number;
  booking_type: string;
  contact_name: string;
  contact_email: string;
  status: string;
  created_at: string;
}

export interface Stats {
  destinations: number;
  holiday_types: number;
  packages: number;
  group_trips: number;
  activities: number;
  hotels: number;
  attractions: number;
  package_bookings: number;
  group_trip_bookings: number;
  inquiries: number;
  recent_activity: RecentActivityItem[];
  recent_bookings: RecentBookingItem[];
}

export interface Partner extends BaseModel {
  name: string;
  slug: string;
  partner_code: string;
  category: string;
  logo_image_id?: string;
  website_url?: string;
  discount_percent: number;
  commission_percent: number;
  order_index: number;
  is_active: boolean;
}

