import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import {
  MapPin,
  User,
  Mail,
  Phone,
  Globe,
  Calendar,
  Users,
  Building,
  DollarSign,
  Plane,
  Sparkles,
  Upload,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Send,
  AlertCircle,
} from 'lucide-react';
import { apiClient } from '../../lib/api';
import { useCountries } from '../../lib/hooks/useDestinations';
import type { InquiryCreate } from '../../lib/types/api';

// Options Constants
export const TRAVEL_TYPES = [
  'Holiday / Vacation',
  'Safari',
  'Honeymoon',
  'Family Holiday',
  'Luxury Travel',
  'Adventure',
  'Beach Holiday',
  'City Break',
  'Business Travel',
  'MICE / Group Travel',
  'School Trip',
  'Other',
] as const;

export const CONTACT_METHODS = ['WhatsApp', 'Email', 'Phone'] as const;

export const BEST_TIME_TO_CONTACT = [
  'Morning (08:00 - 12:00)',
  'Afternoon (12:00 - 17:00)',
  'Evening (17:00 - 20:00)',
  'Any Time',
] as const;

export const DATE_FLEXIBILITY_OPTIONS = [
  'Exact Dates Only',
  'Yes, Flexible',
  '± 3 Days',
  '± 1 Week',
] as const;

export const ACCOMMODATION_CATEGORIES = [
  '3★ Standard',
  '4★ Superior',
  '5★ Luxury',
  'Ultra-Luxury',
  'Boutique Hotel',
  'Resort',
  'Lodge / Safari Camp',
  'Flexible / Any',
] as const;

export const ROOM_PREFERENCES = [
  'Single',
  'Double',
  'Twin',
  'Family Room',
  'Suite',
  'Flexible',
] as const;

export const MEAL_PLANS = [
  'Room Only',
  'Bed & Breakfast',
  'Half Board (Breakfast & Dinner)',
  'Full Board (All Meals)',
  'All Inclusive',
  'Flexible',
] as const;

export const BUDGET_RANGES = [
  'Under $1,000 per person',
  '$1,000 - $2,500 per person',
  '$2,500 - $5,000 per person',
  '$5,000 - $10,000 per person',
  '$10,000+ per person',
  'Flexible / Not Sure',
] as const;

export const FLIGHT_OPTIONS = ['Yes', 'No', 'Already Booked'] as const;

export const CABIN_CLASSES = [
  'Economy',
  'Premium Economy',
  'Business Class',
  'First Class',
] as const;

export const TRANSPORT_OPTIONS = ['Private', 'Shared', 'Self-drive', 'None'] as const;

export const EXPERIENCE_ACTIVITIES = [
  'Sightseeing',
  'Wildlife / Safari',
  'Beaches',
  'Water Sports',
  'Shopping',
  'Adventure',
  'Cultural Experiences',
  'Nightlife',
  'Food & Dining',
  'Theme Parks',
  'Cruises',
  'Desert Safari',
  'Luxury Experiences',
  'Wellness / Spa',
  'Photography',
  'Other',
];

export const SPECIAL_OCCASIONS = [
  'None',
  'Honeymoon',
  'Anniversary',
  'Birthday',
  'Wedding',
  'Proposal',
  'Family Celebration',
  'Other',
] as const;

export const LEAD_SOURCES = [
  'Google Search',
  'Facebook',
  'Instagram',
  'TikTok',
  'WhatsApp',
  'Referral',
  'Friend / Family',
  'Travel Agent',
  'Previous Customer',
  'Website',
  'Other',
] as const;

export const TRAVEL_TIMEFRAMES = [
  'Within 1 month',
  '1–3 months',
  '3–6 months',
  '6–12 months',
  'More than 12 months',
  'Just researching',
] as const;

// Zod Form Schema (High-converting: only essential fields marked mandatory)
const destinationBookingSchema = z.object({
  // 1. Destination & Contact
  destination: z.string().min(1, 'Please select or enter your target destination'),
  full_name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(6, 'Phone / WhatsApp number is required'),
  country_of_residence: z.string().optional(),
  preferred_contact_method: z.enum(CONTACT_METHODS),
  best_time_to_contact: z.string().optional(),

  // 2. Travel Type & Dates
  travel_type: z.string().min(1, 'Please select a travel type'),
  start_date: z.string().min(1, 'Preferred start date is required'),
  return_date: z.string().optional(),
  date_flexibility: z.string().optional(),
  number_of_nights: z.string().optional(),

  // 3. Travellers
  adults: z.number().min(1, 'At least 1 adult is required'),
  children: z.number().min(0).optional(),
  children_ages: z.string().optional(),
  infants: z.number().min(0).optional(),
  rooms_required: z.number().min(1).optional(),

  // 4. Accommodation Preferences
  accommodation_category: z.string().optional(),
  room_preference: z.string().optional(),
  meal_plan: z.string().optional(),

  // 5. Budget & Customization
  budget_per_person: z.string().min(1, 'Please select an estimated budget range'),
  has_preferred_package: z.string().optional(),
  preferred_package_name: z.string().optional(),
  interested_in_custom_itinerary: z.string().optional(),

  // 6. Flights & Transportation
  need_flights: z.string().optional(),
  departure_city: z.string().optional(),
  preferred_cabin: z.string().optional(),
  need_transfers: z.string().optional(),
  transportation_during_trip: z.string().optional(),

  // 7. Experiences & Activities
  selected_activities: z.array(z.string()).optional(),

  // 8. Special Requirements
  special_occasion: z.string().optional(),
  dietary_requirements: z.string().optional(),
  special_requests: z.string().optional(),

  // 9. Lead Source & Follow-Up
  lead_source: z.string().optional(),
  travel_timeframe: z.string().optional(),
  message: z.string().min(10, 'Please provide brief details or special notes (min 10 chars)'),

  // 10. Consent
  privacy_consent: z.boolean().refine((val) => val === true, {
    message: 'You must agree to the privacy policy to submit an inquiry',
  }),
  marketing_consent: z.boolean().optional(),
});

export type DestinationBookingFormData = z.infer<typeof destinationBookingSchema>;

export interface DestinationBookingSummary {
  destination: string;
  travelType: string;
  startDate: string;
  returnDate: string;
  nights: string;
  adults: number;
  children: number;
  infants: number;
  rooms: number;
  accommodation: string;
  budget: string;
  activitiesCount: number;
  currentStep: number;
}

interface DestinationBookingFormProps {
  defaultDestination?: string;
  countryId?: number;
  onSuccess?: () => void;
  isModal?: boolean;
  hideHeaderBanner?: boolean;
  onSummaryChange?: (summary: DestinationBookingSummary) => void;
}

const STEPS = [
  { num: 1, label: 'Contact & Destination', shortLabel: 'Contact' },
  { num: 2, label: 'Trip & Group', shortLabel: 'Trip' },
  { num: 3, label: 'Stay & Budget', shortLabel: 'Budget' },
  { num: 4, label: 'Experiences & Notes', shortLabel: 'Finish' },
] as const;

const labelClass =
  'block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1A3647] mb-2';

const inputBaseClass =
  'w-full px-4 py-3 bg-[#FAF7F2]/60 border border-stone-200/90 rounded-xl text-sm text-[#0F2937] placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-[#0B4A5A] focus:ring-2 focus:ring-[#0B4A5A]/15 transition-all';

const inputErrorClass = 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15';

const FieldError: React.FC<{ message?: string }> = ({ message }) => {
  if (!message) return null;
  return (
    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-red-600" role="alert">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
};

export const DestinationBookingForm: React.FC<DestinationBookingFormProps> = ({
  defaultDestination = '',
  countryId,
  onSuccess,
  isModal = false,
  hideHeaderBanner = false,
  onSummaryChange,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Fetch available countries for destination dropdown
  const { data: countries = [] } = useCountries();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<DestinationBookingFormData>({
    resolver: zodResolver(destinationBookingSchema),
    defaultValues: {
      destination: defaultDestination,
      full_name: '',
      email: '',
      phone: '',
      country_of_residence: '',
      preferred_contact_method: 'WhatsApp',
      best_time_to_contact: 'Any Time',
      travel_type: 'Holiday / Vacation',
      start_date: '',
      return_date: '',
      date_flexibility: '± 3 Days',
      number_of_nights: '',
      adults: 2,
      children: 0,
      children_ages: '',
      infants: 0,
      rooms_required: 1,
      accommodation_category: '4★ Superior',
      room_preference: 'Double',
      meal_plan: 'Bed & Breakfast',
      budget_per_person: '$1,000 - $2,500 per person',
      has_preferred_package: 'No',
      preferred_package_name: '',
      interested_in_custom_itinerary: 'Yes',
      need_flights: 'No',
      departure_city: '',
      preferred_cabin: 'Economy',
      need_transfers: 'Yes',
      transportation_during_trip: 'Private',
      selected_activities: ['Sightseeing', 'Wildlife / Safari', 'Cultural Experiences'],
      special_occasion: 'None',
      dietary_requirements: '',
      special_requests: '',
      lead_source: 'Website',
      travel_timeframe: '1–3 months',
      message: '',
      privacy_consent: true,
      marketing_consent: true,
    },
  });

  // Sync defaultDestination if resolved asynchronously or once country options load
  useEffect(() => {
    if (defaultDestination && !dirtyFields.destination) {
      setValue('destination', defaultDestination);
    }
  }, [defaultDestination, dirtyFields.destination, countries.length, setValue]);

  const watchDestination = watch('destination');
  const watchTravelType = watch('travel_type');
  const watchStartDate = watch('start_date');
  const watchReturnDate = watch('return_date');
  const watchNights = watch('number_of_nights');
  const watchAdults = watch('adults');
  const watchChildren = watch('children') || 0;
  const watchInfants = watch('infants') || 0;
  const watchRooms = watch('rooms_required') || 1;
  const watchAccommodation = watch('accommodation_category');
  const watchBudget = watch('budget_per_person');
  const watchHasPackage = watch('has_preferred_package');
  const watchNeedFlights = watch('need_flights');
  const watchSelectedActivities = watch('selected_activities') || [];

  const activitiesCount = watchSelectedActivities.length;

  // Report live summary to parent sidebar if requested
  useEffect(() => {
    if (!onSummaryChange) return;
    onSummaryChange({
      destination: watchDestination || defaultDestination,
      travelType: watchTravelType || 'Holiday / Vacation',
      startDate: watchStartDate || '',
      returnDate: watchReturnDate || '',
      nights: watchNights || '',
      adults: Number.isFinite(watchAdults) ? watchAdults : 2,
      children: Number.isFinite(watchChildren) ? watchChildren : 0,
      infants: Number.isFinite(watchInfants) ? watchInfants : 0,
      rooms: Number.isFinite(watchRooms) ? watchRooms : 1,
      accommodation: watchAccommodation || '4★ Superior',
      budget: watchBudget || '$1,000 - $2,500 per person',
      activitiesCount,
      currentStep,
    });
  }, [
    onSummaryChange,
    watchDestination,
    defaultDestination,
    watchTravelType,
    watchStartDate,
    watchReturnDate,
    watchNights,
    watchAdults,
    watchChildren,
    watchInfants,
    watchRooms,
    watchAccommodation,
    watchBudget,
    activitiesCount,
    currentStep,
  ]);

  // Inquiry Mutation
  const inquiryMutation = useMutation({
    mutationFn: async (data: DestinationBookingFormData) => {
      const inquiryData: InquiryCreate = {
        name: data.full_name,
        email: data.email,
        phone: data.phone,
        country_of_origin: data.country_of_residence || undefined,
        subject: `Destination Booking Inquiry: ${data.destination}`,
        message: data.message,
        source: `Destination Booking Form (${data.lead_source || 'Website'})`,
        details: {
          form_type: 'destination_booking',
          destination: data.destination,
          country_id: countryId,
          preferred_contact_method: data.preferred_contact_method,
          best_time_to_contact: data.best_time_to_contact,
          travel_type: data.travel_type,
          start_date: data.start_date,
          return_date: data.return_date,
          date_flexibility: data.date_flexibility,
          number_of_nights: data.number_of_nights,
          adults: data.adults,
          children: data.children,
          children_ages: data.children_ages,
          infants: data.infants,
          rooms_required: data.rooms_required,
          accommodation_category: data.accommodation_category,
          room_preference: data.room_preference,
          meal_plan: data.meal_plan,
          budget_per_person: data.budget_per_person,
          has_preferred_package: data.has_preferred_package,
          preferred_package_name: data.preferred_package_name,
          interested_in_custom_itinerary: data.interested_in_custom_itinerary,
          need_flights: data.need_flights,
          departure_city: data.departure_city,
          preferred_cabin: data.preferred_cabin,
          need_transfers: data.need_transfers,
          transportation_during_trip: data.transportation_during_trip,
          selected_activities: data.selected_activities,
          special_occasion: data.special_occasion,
          dietary_requirements: data.dietary_requirements,
          special_requests: data.special_requests,
          lead_source: data.lead_source,
          travel_timeframe: data.travel_timeframe,
          uploaded_filename: uploadedFile ? uploadedFile.name : undefined,
          marketing_consent: data.marketing_consent,
        },
      };

      return apiClient.post('/api/v1/bookings/inquiries/', inquiryData);
    },
    onSuccess: () => {
      toast.success(
        'Thank you! Your destination booking inquiry has been submitted. Our destination specialists will contact you shortly.',
        { autoClose: 6000 }
      );
      if (onSuccess) onSuccess();
    },
    onError: (err: unknown) => {
      toast.error('Failed to submit inquiry. Please check your details and try again.');
      console.error('Submission error:', err);
    },
  });

  const onSubmit = async (data: DestinationBookingFormData) => {
    await inquiryMutation.mutateAsync(data);
  };

  // Step Validation Helper
  const validateStep = async (step: number) => {
    let fieldsToValidate: (keyof DestinationBookingFormData)[] = [];
    if (step === 1) {
      fieldsToValidate = ['destination', 'full_name', 'email', 'phone', 'preferred_contact_method'];
    } else if (step === 2) {
      fieldsToValidate = ['travel_type', 'start_date', 'adults'];
    } else if (step === 3) {
      fieldsToValidate = ['budget_per_person'];
    } else if (step === 4) {
      fieldsToValidate = ['message', 'privacy_consent'];
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, 4));
    }
  };

  const toggleActivity = (act: string) => {
    const current = watchSelectedActivities;
    if (current.includes(act)) {
      setValue(
        'selected_activities',
        current.filter((item) => item !== act)
      );
    } else {
      setValue('selected_activities', [...current, act]);
    }
  };

  const activeStepMeta = STEPS[currentStep - 1];

  return (
    <div
      className={`bg-white rounded-3xl ${
        isModal
          ? 'p-4 sm:p-6'
          : 'p-6 sm:p-8 lg:p-10 shadow-[0_16px_48px_-16px_rgba(15,41,55,0.12)] border border-stone-200/70'
      }`}
    >
      {/* Header & Stepper */}
      <div className="mb-8 border-b border-stone-200/80 pb-6">
        {!hideHeaderBanner && (
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center gap-3 mb-2">
              <span className="w-8 h-px bg-[#0F2937]/25" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-[0.24em] text-[#9A7427] uppercase">
                Tailor-Made Inquiry
              </span>
              <span className="w-8 h-px bg-[#0F2937]/25" aria-hidden="true" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-playfair text-[#0D2535] leading-tight">
              Book Your Dream Destination
            </h2>
            <p className="text-sm text-[#4A5568] mt-1.5 max-w-xl mx-auto">
              Share your preferences below and our travel consultants will craft a personalized itinerary within 24 hours.
            </p>
          </div>
        )}

        {/* Mobile step indicator */}
        <div className="flex items-center justify-between mb-4 sm:hidden">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7427]">
            Step {currentStep} of 4
          </span>
          <span className="text-xs font-semibold text-[#0D2535]">
            {activeStepMeta.label}
          </span>
        </div>

        {/* Stepper Progress Bar */}
        <nav aria-label="Booking inquiry progress" className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-[18px] left-5 right-5 h-0.5 bg-stone-200 z-0" />
            <div
              className="absolute top-[18px] left-5 h-0.5 bg-[#0B4A5A] z-0 transition-all duration-300"
              style={{ width: `calc((100% - 2.5rem) * ${(currentStep - 1) / 3})` }}
            />

            {STEPS.map((step) => {
              const isDone = currentStep > step.num;
              const isCurrent = currentStep === step.num;

              return (
                <button
                  type="button"
                  key={step.num}
                  onClick={async () => {
                    if (step.num < currentStep) setCurrentStep(step.num);
                    else if (step.num > currentStep) await validateStep(currentStep);
                  }}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-xs transition-all duration-300 ${
                      isDone
                        ? 'bg-[#0B4A5A] text-white shadow-sm'
                        : isCurrent
                        ? 'bg-[#0B4A5A] text-white ring-4 ring-[#FDF5E2] shadow-md'
                        : 'bg-white text-stone-400 border-2 border-stone-200 group-hover:border-[#0B4A5A]/40 group-hover:text-[#0B4A5A]'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-4 h-4 text-white" /> : step.num}
                  </div>
                  <span
                    className={`text-[11px] font-semibold mt-2 hidden sm:block transition-colors ${
                      isCurrent
                        ? 'text-[#0D2535]'
                        : isDone
                        ? 'text-[#0B4A5A]'
                        : 'text-stone-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* STEP 1: DESTINATION & CONTACT INFORMATION */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center gap-3 pb-3 border-b border-stone-200/70">
              <div className="w-10 h-10 rounded-full bg-[#FDF5E2] text-[#0D4A5A] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7427]">
                  Step 1 of 4
                </p>
                <h3 className="text-xl font-bold text-[#0D2535] font-playfair leading-snug">
                  Destination &amp; Contact Information
                </h3>
              </div>
            </div>

            {/* Destination Selection */}
            <div>
              <label htmlFor="booking-destination" className={labelClass}>
                Target Destination <span className="text-red-500">*</span>
              </label>
              <select
                id="booking-destination"
                {...register('destination')}
                className={`${inputBaseClass} ${errors.destination ? inputErrorClass : ''}`}
              >
                <option value="">-- Select a Destination --</option>
                {defaultDestination &&
                  !countries.some((c) => c.name === defaultDestination) && (
                    <option value={defaultDestination}>{defaultDestination}</option>
                  )}
                {countries.map((country) => (
                  <option key={country.id} value={country.name}>
                    {country.name} {country.region?.name ? `(${country.region.name})` : ''}
                  </option>
                ))}
                <option value="Dubai, UAE">Dubai, UAE</option>
                <option value="Kenya Safaris">Kenya Safaris</option>
                <option value="Tanzania & Zanzibar">Tanzania &amp; Zanzibar</option>
                <option value="Uganda Gorilla Trekking">Uganda Gorilla Trekking</option>
                <option value="Maldives Luxury">Maldives Luxury</option>
                <option value="Egypt & Nile Cruise">Egypt &amp; Nile Cruise</option>
                <option value="South Africa">South Africa</option>
                <option value="Europe Tour">Europe Tour</option>
                <option value="Multiple Destinations / Custom">Multiple Destinations / Custom</option>
              </select>
              <FieldError message={errors.destination?.message} />
            </div>

            {/* Traveller Personal Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Full Name */}
              <div>
                <label htmlFor="booking-full-name" className={labelClass}>
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-full-name"
                    type="text"
                    autoComplete="name"
                    {...register('full_name')}
                    placeholder="e.g. Sarah Johnson"
                    className={`${inputBaseClass} pl-10 ${errors.full_name ? inputErrorClass : ''}`}
                  />
                </div>
                <FieldError message={errors.full_name?.message} />
              </div>

              {/* Email Address */}
              <div>
                <label htmlFor="booking-email" className={labelClass}>
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-email"
                    type="email"
                    autoComplete="email"
                    {...register('email')}
                    placeholder="sarah@example.com"
                    className={`${inputBaseClass} pl-10 ${errors.email ? inputErrorClass : ''}`}
                  />
                </div>
                <FieldError message={errors.email?.message} />
              </div>

              {/* Phone / WhatsApp */}
              <div>
                <label htmlFor="booking-phone" className={labelClass}>
                  Phone / WhatsApp Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone
                    className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-phone"
                    type="tel"
                    autoComplete="tel"
                    {...register('phone')}
                    placeholder="+1 (555) 000-0000"
                    className={`${inputBaseClass} pl-10 ${errors.phone ? inputErrorClass : ''}`}
                  />
                </div>
                <FieldError message={errors.phone?.message} />
              </div>

              {/* Country of Residence */}
              <div>
                <label htmlFor="booking-residence" className={labelClass}>
                  Country of Residence
                </label>
                <div className="relative">
                  <Globe
                    className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-residence"
                    type="text"
                    autoComplete="country-name"
                    {...register('country_of_residence')}
                    placeholder="e.g. United States, United Kingdom, Kenya"
                    className={`${inputBaseClass} pl-10`}
                  />
                </div>
              </div>
            </div>

            {/* Preferred Contact Method & Best Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <fieldset>
                <legend className={labelClass}>
                  Preferred Contact Method <span className="text-red-500">*</span>
                </legend>
                <div className="grid grid-cols-3 gap-2.5">
                  {CONTACT_METHODS.map((method) => {
                    const isSelected = watch('preferred_contact_method') === method;
                    return (
                      <label
                        key={method}
                        className={`flex items-center justify-center py-3 px-2 rounded-xl border cursor-pointer transition-all text-xs font-semibold ${
                          isSelected
                            ? 'bg-[#0B4A5A] border-[#0B4A5A] text-white shadow-sm'
                            : 'bg-[#FAF7F2]/70 border-stone-200 text-[#1F3442] hover:border-[#0B4A5A]/40 hover:bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          value={method}
                          {...register('preferred_contact_method')}
                          className="sr-only"
                        />
                        <span>{method}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="booking-best-time" className={labelClass}>
                  Best Time to Contact
                </label>
                <select
                  id="booking-best-time"
                  {...register('best_time_to_contact')}
                  className={inputBaseClass}
                >
                  {BEST_TIME_TO_CONTACT.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: TRAVEL DETAILS & GROUP */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center gap-3 pb-3 border-b border-stone-200/70">
              <div className="w-10 h-10 rounded-full bg-[#FDF5E2] text-[#0D4A5A] flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7427]">
                  Step 2 of 4
                </p>
                <h3 className="text-xl font-bold text-[#0D2535] font-playfair leading-snug">
                  Travel Dates &amp; Group Composition
                </h3>
              </div>
            </div>

            {/* Travel Type / Interest */}
            <fieldset>
              <legend className={labelClass}>
                Travel Type / Primary Interest <span className="text-red-500">*</span>
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {TRAVEL_TYPES.map((type) => {
                  const isSelected = watchTravelType === type;
                  return (
                    <button
                      type="button"
                      key={type}
                      onClick={() => setValue('travel_type', type, { shouldValidate: true })}
                      aria-pressed={isSelected}
                      className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#0B4A5A] text-white border-[#0B4A5A] shadow-sm'
                          : 'bg-[#FAF7F2]/70 border-stone-200 text-[#1F3442] hover:border-[#0B4A5A]/40 hover:bg-white'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
              <FieldError message={errors.travel_type?.message} />
            </fieldset>

            {/* Dates & Flexibility Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label htmlFor="booking-start-date" className={labelClass}>
                  Preferred Start Date <span className="text-red-500">*</span>
                </label>
                <input
                  id="booking-start-date"
                  type="date"
                  {...register('start_date')}
                  className={`${inputBaseClass} ${errors.start_date ? inputErrorClass : ''}`}
                />
                <FieldError message={errors.start_date?.message} />
              </div>

              <div>
                <label htmlFor="booking-return-date" className={labelClass}>
                  Preferred Return Date
                </label>
                <input
                  id="booking-return-date"
                  type="date"
                  {...register('return_date')}
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label htmlFor="booking-date-flexibility" className={labelClass}>
                  Date Flexibility
                </label>
                <select
                  id="booking-date-flexibility"
                  {...register('date_flexibility')}
                  className={inputBaseClass}
                >
                  {DATE_FLEXIBILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Duration / Nights */}
            <div className="w-full md:w-1/2">
              <label htmlFor="booking-nights" className={labelClass}>
                Preferred Duration (e.g., 7 Nights)
              </label>
              <input
                id="booking-nights"
                type="text"
                {...register('number_of_nights')}
                placeholder="e.g. 7 Nights"
                className={inputBaseClass}
              />
            </div>

            {/* Group Composition Section */}
            <div className="bg-[#FAF7F2] p-5 sm:p-6 rounded-2xl border border-stone-200/80 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#0D2535] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0D4A5A]" aria-hidden="true" />
                <span>Group Members &amp; Room Requirements</span>
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="booking-adults" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Adults (18+) <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="booking-adults"
                    type="number"
                    min="1"
                    max="50"
                    {...register('adults', { valueAsNumber: true })}
                    className={`w-full px-3 py-2.5 bg-white border rounded-xl text-sm font-semibold text-[#0D2535] text-center focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A] ${
                      errors.adults ? 'border-red-400' : 'border-stone-200'
                    }`}
                  />
                  <FieldError message={errors.adults?.message} />
                </div>

                <div>
                  <label htmlFor="booking-children" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Children (2–12)
                  </label>
                  <input
                    id="booking-children"
                    type="number"
                    min="0"
                    max="20"
                    {...register('children', { valueAsNumber: true })}
                    className="w-full px-3 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-semibold text-[#0D2535] text-center focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                  />
                </div>

                <div>
                  <label htmlFor="booking-infants" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Infants (0–2)
                  </label>
                  <input
                    id="booking-infants"
                    type="number"
                    min="0"
                    max="10"
                    {...register('infants', { valueAsNumber: true })}
                    className="w-full px-3 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-semibold text-[#0D2535] text-center focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                  />
                </div>

                <div>
                  <label htmlFor="booking-rooms" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Rooms Needed
                  </label>
                  <input
                    id="booking-rooms"
                    type="number"
                    min="1"
                    max="20"
                    {...register('rooms_required', { valueAsNumber: true })}
                    className="w-full px-3 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-semibold text-[#0D2535] text-center focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                  />
                </div>
              </div>

              {watchChildren > 0 && (
                <div className="pt-2">
                  <label htmlFor="booking-children-ages" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Children&apos;s Ages (Comma separated)
                  </label>
                  <input
                    id="booking-children-ages"
                    type="text"
                    {...register('children_ages')}
                    placeholder="e.g. 5, 8, 11"
                    className="w-full px-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-[#0F2937] focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: PREFERENCES & BUDGET */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center gap-3 pb-3 border-b border-stone-200/70">
              <div className="w-10 h-10 rounded-full bg-[#FDF5E2] text-[#0D4A5A] flex items-center justify-center shrink-0">
                <Building className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7427]">
                  Step 3 of 4
                </p>
                <h3 className="text-xl font-bold text-[#0D2535] font-playfair leading-snug">
                  Accommodation, Flights &amp; Budget Preferences
                </h3>
              </div>
            </div>

            {/* Accommodation Category & Room Preference */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label htmlFor="booking-accommodation" className={labelClass}>
                  Accommodation Style
                </label>
                <select
                  id="booking-accommodation"
                  {...register('accommodation_category')}
                  className={inputBaseClass}
                >
                  {ACCOMMODATION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="booking-room-preference" className={labelClass}>
                  Room Preference
                </label>
                <select
                  id="booking-room-preference"
                  {...register('room_preference')}
                  className={inputBaseClass}
                >
                  {ROOM_PREFERENCES.map((room) => (
                    <option key={room} value={room}>
                      {room}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="booking-meal-plan" className={labelClass}>
                  Meal Plan
                </label>
                <select
                  id="booking-meal-plan"
                  {...register('meal_plan')}
                  className={inputBaseClass}
                >
                  {MEAL_PLANS.map((plan) => (
                    <option key={plan} value={plan}>
                      {plan}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Budget Range Section */}
            <fieldset className="bg-[#FAF7F2] p-5 sm:p-6 rounded-2xl border border-[#B78B32]/25">
              <legend className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7427] mb-3 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-[#B78B32]" aria-hidden="true" />
                <span>
                  Estimated Budget Per Person <span className="text-red-500">*</span>
                </span>
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {BUDGET_RANGES.map((bRange) => {
                  const isSelected = watchBudget === bRange;
                  return (
                    <button
                      type="button"
                      key={bRange}
                      onClick={() => setValue('budget_per_person', bRange, { shouldValidate: true })}
                      aria-pressed={isSelected}
                      className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#0B4A5A] text-white border-[#0B4A5A] shadow-sm'
                          : 'bg-white border-stone-200 text-[#1F3442] hover:border-[#0B4A5A]/40'
                      }`}
                    >
                      {bRange}
                    </button>
                  );
                })}
              </div>
              <FieldError message={errors.budget_per_person?.message} />
            </fieldset>

            {/* Custom Itinerary & Preferred Package */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <fieldset>
                <legend className={labelClass}>Interested in a Customized Itinerary?</legend>
                <div className="flex items-center gap-3">
                  {['Yes', 'No'].map((opt) => (
                    <label
                      key={opt}
                      className={`flex-1 py-2.5 px-4 rounded-xl border text-xs font-semibold text-center cursor-pointer transition-all ${
                        watch('interested_in_custom_itinerary') === opt
                          ? 'bg-[#0B4A5A] border-[#0B4A5A] text-white shadow-sm'
                          : 'bg-[#FAF7F2]/70 border-stone-200 text-[#1F3442] hover:border-[#0B4A5A]/40'
                      }`}
                    >
                      <input
                        type="radio"
                        value={opt}
                        {...register('interested_in_custom_itinerary')}
                        className="sr-only"
                      />
                      <span>{opt === 'Yes' ? 'Yes, Custom Itinerary' : 'Standard Package'}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={labelClass}>Already Have a Preferred Package?</legend>
                <div className="flex items-center gap-3">
                  {['Yes', 'No'].map((opt) => (
                    <label
                      key={opt}
                      className={`flex-1 py-2.5 px-4 rounded-xl border text-xs font-semibold text-center cursor-pointer transition-all ${
                        watchHasPackage === opt
                          ? 'bg-[#0B4A5A] border-[#0B4A5A] text-white shadow-sm'
                          : 'bg-[#FAF7F2]/70 border-stone-200 text-[#1F3442] hover:border-[#0B4A5A]/40'
                      }`}
                    >
                      <input
                        type="radio"
                        value={opt}
                        {...register('has_preferred_package')}
                        className="sr-only"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            {watchHasPackage === 'Yes' && (
              <div>
                <label htmlFor="booking-preferred-package" className={labelClass}>
                  Preferred Package Name or Link
                </label>
                <input
                  id="booking-preferred-package"
                  type="text"
                  {...register('preferred_package_name')}
                  placeholder="e.g. 5-Day Rwanda Gorilla & Golden Monkey Trek"
                  className={inputBaseClass}
                />
              </div>
            )}

            {/* Flights & Transportation */}
            <div className="bg-[#FAF7F2] p-5 sm:p-6 rounded-2xl border border-stone-200/80 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#0D2535] flex items-center gap-2">
                <Plane className="w-4 h-4 text-[#0D4A5A]" aria-hidden="true" />
                <span>Flights &amp; Local Transportation</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="booking-need-flights" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Do you need flights?
                  </label>
                  <select
                    id="booking-need-flights"
                    {...register('need_flights')}
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-[#0F2937] focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                  >
                    {FLIGHT_OPTIONS.map((fOpt) => (
                      <option key={fOpt} value={fOpt}>
                        {fOpt}
                      </option>
                    ))}
                  </select>
                </div>

                {watchNeedFlights === 'Yes' && (
                  <>
                    <div>
                      <label htmlFor="booking-departure-city" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                        Departure Airport / City
                      </label>
                      <input
                        id="booking-departure-city"
                        type="text"
                        {...register('departure_city')}
                        placeholder="e.g. London LHR, New York JFK"
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-[#0F2937] focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                      />
                    </div>

                    <div>
                      <label htmlFor="booking-cabin" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                        Preferred Cabin
                      </label>
                      <select
                        id="booking-cabin"
                        {...register('preferred_cabin')}
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-[#0F2937] focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                      >
                        {CABIN_CLASSES.map((cab) => (
                          <option key={cab} value={cab}>
                            {cab}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div>
                  <label htmlFor="booking-transfers" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Airport Transfers Required?
                  </label>
                  <select
                    id="booking-transfers"
                    {...register('need_transfers')}
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-[#0F2937] focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                  >
                    <option value="Yes">Yes, Both Arrival &amp; Departure</option>
                    <option value="Arrival Only">Arrival Only</option>
                    <option value="Departure Only">Departure Only</option>
                    <option value="No">No, I will manage</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="booking-ground-transport" className="block text-xs font-semibold text-[#1F3442] mb-1.5">
                    Trip Ground Transport
                  </label>
                  <select
                    id="booking-ground-transport"
                    {...register('transportation_during_trip')}
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-[#0F2937] focus:outline-none focus:ring-2 focus:ring-[#0B4A5A]/20 focus:border-[#0B4A5A]"
                  >
                    {TRANSPORT_OPTIONS.map((tOpt) => (
                      <option key={tOpt} value={tOpt}>
                        {tOpt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: EXPERIENCES, SPECIAL REQUIREMENTS & FINAL SUBMIT */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center gap-3 pb-3 border-b border-stone-200/70">
              <div className="w-10 h-10 rounded-full bg-[#FDF5E2] text-[#0D4A5A] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7427]">
                  Step 4 of 4
                </p>
                <h3 className="text-xl font-bold text-[#0D2535] font-playfair leading-snug">
                  Experiences, Special Requests &amp; Submission
                </h3>
              </div>
            </div>

            {/* Experiences & Activities Checkboxes */}
            <fieldset>
              <legend className={labelClass}>
                Experiences &amp; Activities to Include (Select multiple)
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {EXPERIENCE_ACTIVITIES.map((act) => {
                  const isChecked = watchSelectedActivities.includes(act);
                  return (
                    <button
                      type="button"
                      key={act}
                      onClick={() => toggleActivity(act)}
                      aria-pressed={isChecked}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 transition-all cursor-pointer text-left ${
                        isChecked
                          ? 'bg-[#0B4A5A]/10 border-[#0B4A5A] text-[#0D2535]'
                          : 'bg-[#FAF7F2]/70 border-stone-200 text-[#4A5568] hover:border-[#0B4A5A]/40 hover:bg-white'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-[#0B4A5A] border-[#0B4A5A] text-white'
                            : 'border-stone-300 bg-white'
                        }`}
                      >
                        {isChecked && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
                      </span>
                      <span className="truncate">{act}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Special Occasion & Dietary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="booking-special-occasion" className={labelClass}>
                  Special Occasion
                </label>
                <select
                  id="booking-special-occasion"
                  {...register('special_occasion')}
                  className={inputBaseClass}
                >
                  {SPECIAL_OCCASIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="booking-dietary" className={labelClass}>
                  Dietary Requirements / Allergies
                </label>
                <input
                  id="booking-dietary"
                  type="text"
                  {...register('dietary_requirements')}
                  placeholder="e.g. Vegetarian, Halal, Gluten-Free"
                  className={inputBaseClass}
                />
              </div>
            </div>

            {/* Lead Source & Timeframe */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="booking-lead-source" className={labelClass}>
                  How Did You Hear About Us?
                </label>
                <select
                  id="booking-lead-source"
                  {...register('lead_source')}
                  className={inputBaseClass}
                >
                  {LEAD_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="booking-timeframe" className={labelClass}>
                  How Soon Are You Planning to Travel?
                </label>
                <select
                  id="booking-timeframe"
                  {...register('travel_timeframe')}
                  className={inputBaseClass}
                >
                  {TRAVEL_TIMEFRAMES.map((tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Message / Additional Information */}
            <div>
              <label htmlFor="booking-message" className={labelClass}>
                Additional Information / Specific Notes <span className="text-red-500">*</span>
              </label>
              <textarea
                id="booking-message"
                rows={4}
                {...register('message')}
                placeholder="Tell us about your ideal trip, preferred pace, must-see parks or lodges, or any special requests..."
                className={`${inputBaseClass} p-4 ${errors.message ? inputErrorClass : ''}`}
              />
              <FieldError message={errors.message?.message} />
            </div>

            {/* File Upload (Optional) */}
            <div className="bg-[#FAF7F2] p-4 sm:p-5 rounded-2xl border border-dashed border-stone-300">
              <label
                htmlFor="booking-file-upload"
                className="text-xs font-semibold text-[#0D2535] mb-2 flex items-center gap-2"
              >
                <Upload className="w-4 h-4 text-[#0D4A5A]" aria-hidden="true" />
                <span>Upload Documents / Itinerary Draft (Optional)</span>
              </label>
              <input
                id="booking-file-upload"
                type="file"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setUploadedFile(e.target.files[0]);
                  }
                }}
                className="text-xs text-[#4A5568] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#FDF5E2] file:text-[#0D4A5A] hover:file:bg-[#f7e9c7] cursor-pointer"
              />
              {uploadedFile && (
                <p className="text-xs text-[#0B4A5A] font-semibold mt-2">
                  Selected file: {uploadedFile.name}
                </p>
              )}
            </div>

            {/* Privacy & Marketing Consents */}
            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('privacy_consent')}
                  className="mt-0.5 rounded border-stone-300 text-[#0B4A5A] focus:ring-[#0B4A5A] h-4 w-4 accent-[#0B4A5A]"
                />
                <span className="text-xs text-[#4A5568] leading-relaxed">
                  I agree to the{' '}
                  <a
                    href="/privacy-policy"
                    className="text-[#0B4A5A] font-semibold underline underline-offset-2 hover:text-[#083A47]"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Privacy Policy
                  </a>{' '}
                  and consent to Allbound Vacations processing my details to plan and manage my trip inquiry.{' '}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <FieldError message={errors.privacy_consent?.message} />

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('marketing_consent')}
                  className="mt-0.5 rounded border-stone-300 text-[#0B4A5A] focus:ring-[#0B4A5A] h-4 w-4 accent-[#0B4A5A]"
                />
                <span className="text-xs text-[#4A5568] leading-relaxed">
                  Send me exclusive destination travel deals, seasonal discounts, and newsletter inspiration. (Optional)
                </span>
              </label>
            </div>
          </div>
        )}

        {/* STEP NAVIGATION BUTTONS */}
        <div className="flex items-center justify-between pt-6 border-t border-stone-200/80 gap-4">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => Math.max(prev - 1, 1))}
              className="inline-flex items-center gap-1.5 px-5 py-3 bg-[#FAF7F2] border border-stone-200 text-[#1F3442] font-semibold text-xs sm:text-sm rounded-full hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={() => validateStep(currentStep)}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0B4A5A] hover:bg-[#083A47] text-white font-semibold text-sm rounded-full shadow-[0_8px_20px_-4px_rgba(11,74,90,0.35)] hover:shadow-[0_12px_24px_-4px_rgba(11,74,90,0.45)] transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              <span>Continue</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting || inquiryMutation.isPending}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-[#0B4A5A] hover:bg-[#083A47] text-white font-semibold text-sm sm:text-base rounded-full shadow-[0_8px_20px_-4px_rgba(11,74,90,0.35)] hover:shadow-[0_12px_24px_-4px_rgba(11,74,90,0.45)] transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>
                {inquiryMutation.isPending ? 'Submitting Inquiry...' : 'Submit Destination Inquiry'}
              </span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default DestinationBookingForm;
