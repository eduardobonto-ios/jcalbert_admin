/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
/// <reference types="vite/client" />
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Plus, Trash2, Download, FileText, History, Save, RefreshCw, MapPin, Phone, Calendar, User, Package, Info, Printer, Copy, Check, GripVertical, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { toPng, toBlob } from 'html-to-image';
import { jsPDF } from 'jspdf';
import logoImageSrc from './assets/images/JC ALBERT 2.png';
import { format } from 'date-fns';
import { toast, Toaster } from 'sonner';
import { cn, formatCurrency } from './lib/utils';
import { createClient } from '@supabase/supabase-js';
import { Tour, VoucherData, Agency } from './types';

const SUPABASE_URL = 'https://zconfkioytjohfanpwte.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpjb25ma2lveXRqb2hmYW5wd3RlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxOTA5NjQsImV4cCI6MjA5MDc2Njk2NH0.PwDG_l9cIOf7h6V6aP6xHNzyOoEx-OZFSau9qSZy4_s';

const localSupabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

type LocationRow = {
  location_name: string;
};

type DynamicTextRow = {
  id?: string | number;
  [key: string]: any;
};

type TourPhotoRow = {
  file: File | null;
  label: string;
  sort_order: number | string;
  preview: string;
  existingImage: string;
};

const createEmptyPhotoRow = (sortOrder = 1): TourPhotoRow => ({
  file: null,
  label: '',
  sort_order: sortOrder,
  preview: '',
  existingImage: '',
});

type ReviewPhotoRow = {
  file: File | null;
  preview: string;
  existingImage: string;
  sort_order: number | string;
};

const createEmptyReviewPhoto = (sortOrder = 1): ReviewPhotoRow => ({
  file: null,
  preview: '',
  existingImage: '',
  sort_order: sortOrder,
});

const INITIAL_TOUR: Tour = {
  id: Math.random().toString(36).substr(2, 9),
  date: '',
  description: '',
  pricePerPax: 0,
  noOfPax: 1,
};

const INITIAL_DATA: VoucherData = {
  id: Math.random().toString(36).substr(2, 9),
  agency: 'JC Albert Travel & Tours',
  bookingDate: format(new Date(), 'yyyy-MM-dd'),
  contactNo: '',
  packageName: '',
  leadGuestName: '',
  noOfGuests: 1,
  arrivalDate: '',
  arrivalTime: '',
  departureDate: '',
  departureTime: '',
  tours: [{ ...INITIAL_TOUR }],
  reservationFee: 0,
  pickupLocation: '',
  remarks: '',
  createdAt: Date.now(),
  additionalGuests: [],
};

const TOUR_ABBREVIATIONS: Record<string, string> = {
  'HB': 'Honda Bay tour w/ Lunch',
  'UR': 'Underground River tour w/ Lunch',
  'CT': 'City Tour w/ Light Snacks',
  'FF': 'Firefly Watching w/ Dinner',
  'TA': 'El Nido Tour A w/ Lunch',
  'TB': 'El Nido Tour B w/ Lunch',
  'TC': 'El Nido Tour C w/ Lunch',
  'TD': 'El Nido Tour D w/ Lunch',
  'CA': 'Coron Tour A w/ Lunch',
  'CB': 'Coron Tour B w/ Lunch',
  'CE': 'Coron Escapade Tour C w/ Lunch',
  'Safari': 'Coron Safari Tour w/ Black Island',
  'CU': 'Coron Ultimate w/ Lunch',
  'PI': 'Pass Island w/ Reef and Wrecks w/ Lunch',
  'Super': 'Coron Super Ultimate w/ Lunch',
  'Town': 'Coron Town Tour',
  'BA': 'Port Barton Tour A w/ Lunch',
  'LT': 'San Vicente Land Tour',
  'Van': 'Van Transfer Service',
};

const LOCATION_ORDER = ['El Nido', 'Coron', 'Puerto Princesa', 'Port Barton'];

export default function App() {
  const [data, setData] = useState<VoucherData>(INITIAL_DATA);
  const [history, setHistory] = useState<VoucherData[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const voucherRef = useRef<HTMLDivElement>(null);
  const tourFormRef = useRef<HTMLDivElement>(null);

  const [currentPage, setCurrentPage] = useState<'voucher' | 'sales' | 'tours' | 'reviews'>('voucher');
  const [salesRows, setSalesRows] = useState<any[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState<string | null>(null);
  const [salesSearch, setSalesSearch] = useState('');
  const [salesMonth, setSalesMonth] = useState('all');

  const [tourLabel, setTourLabel] = useState('');
  const [tourLocation, setTourLocation] = useState('');
  const [tourDescription, setTourDescription] = useState('');
  const [tourPrice, setTourPrice] = useState<number | string>(0);
  const [tourOriginalPrice, setTourOriginalPrice] = useState<number | string>(0);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [tourActivities, setTourActivities] = useState<string[]>(['']);
  const [tourHighlights, setTourHighlights] = useState<string[]>(['']);
  const [tourPhotos, setTourPhotos] = useState<TourPhotoRow[]>([createEmptyPhotoRow()]);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [locationLoadError, setLocationLoadError] = useState<string | null>(null);
  const [tourStatus, setTourStatus] = useState<string | null>(null);
  const [toursRows, setToursRows] = useState<any[]>([]);
  const [toursError, setToursError] = useState<string | null>(null);
  const [tourLoading, setTourLoading] = useState(false);
  const [editingTourKey, setEditingTourKey] = useState<{ field: 'id' | 'tour_id'; value: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [reviewerName, setReviewerName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState<number | string>(5);
  const [reviewPhotos, setReviewPhotos] = useState<ReviewPhotoRow[]>([createEmptyReviewPhoto()]);
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);
  const [reviewsRows, setReviewsRows] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [tourLocationFilter, setTourLocationFilter] = useState<string>('all');

  const [showOtpModal, setShowOtpModal] = useState(true);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const tourGroups = useMemo(() => {
    if (tourLocationFilter !== 'all') {
      return [{ location: tourLocationFilter, tours: toursRows.filter((t: any) => t.location === tourLocationFilter) }];
    }
    const groups: { location: string; tours: any[] }[] = [];
    for (const loc of LOCATION_ORDER) {
      const tours = toursRows
        .filter((t: any) => t.location === loc)
        .sort((a: any, b: any) => (a.name || '').localeCompare(b.name || ''));
      if (tours.length > 0) groups.push({ location: loc, tours });
    }
    const otherTours = toursRows.filter((t: any) => !LOCATION_ORDER.includes(t.location));
    const otherLocMap = new Map<string, any[]>();
    for (const t of otherTours) {
      const loc = t.location || 'Unknown';
      if (!otherLocMap.has(loc)) otherLocMap.set(loc, []);
      otherLocMap.get(loc)!.push(t);
    }
    for (const [loc, tours] of otherLocMap) groups.push({ location: loc, tours });
    return groups;
  }, [toursRows, tourLocationFilter]);

  const fetchSalesReport = async () => {
    setSalesLoading(true);
    setSalesError(null);
    try {
      const { data, error } = await localSupabase
        .schema('jcalbert')
        .from('sales_report')
        .select('*');
      if (error) {
        throw error;
      }
      setSalesRows(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('fetchSalesReport error', err);
      setSalesError((err as Error).message || 'Unable to load sales report');
      setSalesRows([]);
    } finally {
      setSalesLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('voucher_history');
    if (saved) {
      setHistory(JSON.parse(saved));
    }
  }, []);

  // loadTours: reusable function to fetch tours from jcalbert schema
  const loadTours = async () => {
    setTourLoading(true);
    setToursError(null);
    try {
      const { data: rows, error } = await localSupabase
        .schema('jcalbert')
        .from('tours')
        .select('id,name,location,description,price,original_price,is_best_seller,created_at')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }
      setToursRows(Array.isArray(rows) ? rows : []);
    } catch (err) {
      console.error('loadTours error', err);
      setToursError((err as Error).message || 'Unable to load tours');
      setToursRows([]);
    } finally {
      setTourLoading(false);
    }
  };

  useEffect(() => {
    if (currentPage === 'sales') {
      fetchSalesReport();
    }
    if (currentPage === 'tours') {
      loadTours();
      loadLocations().catch(err => console.error('loadLocations failed', err));
    }
    if (currentPage === 'reviews') {
      loadReviews();
    }
  }, [currentPage]);

  const loadLocations = async () => {
    try {
      setLocationLoadError(null);
      const { data, error } = await localSupabase
        .schema('jcalbert')
        .from('location')
        .select('location_name')
        .order('location_name', { ascending: true });

      if (error) {
        throw new Error(`Location fetch failed: ${error.message}`);
      }

      setLocations(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = (err as Error).message || 'Unable to load locations';
      setLocationLoadError(message);
      setLocations([]);
    }
  };

  const getRowMonth = (row: any) => {
    const dateString = row.created_at;
    const date = dateString ? new Date(dateString) : null;
    if (!date || Number.isNaN(date.getTime())) return 'unknown';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  const getDisplayMonth = (monthKey: string) => {
    const [year, month] = monthKey.split('-');
    if (!year || !month) return monthKey;
    return new Date(Number(year), Number(month) - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  // Computed helpers for Sales Report
  const salesMonthKeys = Array.from(new Set<string>(salesRows.map(getRowMonth))).filter((k): k is string => k !== 'unknown').sort((a, b) => b.localeCompare(a));

  const filteredSalesRows = salesRows.filter(row => {
    if (salesMonth !== 'all' && getRowMonth(row) !== salesMonth) return false;
    if (salesSearch && salesSearch.trim() !== '') {
      const q = salesSearch.trim().toLowerCase();
      const idVal = String(row.booking_id || row.bookingId || row.id || '').toLowerCase();
      return idVal.includes(q);
    }
    return true;
  });

  const salesTotal = filteredSalesRows.reduce((acc, r) => {
    const amount = parseFloat(String(r.total_amount ?? 0)) || 0;
    return acc + amount;
  }, 0);

  const addActivity = () => setTourActivities(prev => [...prev, '']);
  const updateActivity = (index: number, value: string) => {
    setTourActivities(prev => prev.map((item, itemIndex) => (itemIndex === index ? value : item)));
  };
  const removeActivity = (index: number) => {
    setTourActivities(prev => {
      const next = prev.filter((_, itemIndex) => itemIndex !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const addHighlight = () => setTourHighlights(prev => [...prev, '']);
  const updateHighlight = (index: number, value: string) => {
    setTourHighlights(prev => prev.map((item, itemIndex) => (itemIndex === index ? value : item)));
  };
  const removeHighlight = (index: number) => {
    setTourHighlights(prev => {
      const next = prev.filter((_, itemIndex) => itemIndex !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const addPhoto = () => {
    setTourPhotos(prev => [...prev, createEmptyPhotoRow(prev.length + 1)]);
  };

  const updatePhoto = (index: number, patch: Partial<TourPhotoRow>) => {
    setTourPhotos(prev => prev.map((photo, photoIndex) => (
      photoIndex === index ? { ...photo, ...patch } : photo
    )));
  };

  const updatePhotoFile = (index: number, file: File | null) => {
    if (!file) {
      updatePhoto(index, { file: null, preview: '' });
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    updatePhoto(index, { file, preview: objectUrl });
  };

  const removePhoto = (index: number) => {
    setTourPhotos(prev => {
      const next = prev.filter((_, photoIndex) => photoIndex !== index);
      return next.length > 0 ? next : [createEmptyPhotoRow()];
    });
  };

  const replaceTourTextRows = async (
    table: 'tour_activities' | 'tour_highlights',
    field: 'activity' | 'highlight',
    currentTourId: string,
    values: string[],
  ) => {
    const { error: deleteError } = await localSupabase
      .schema('jcalbert')
      .from(table)
      .delete()
      .eq('tour_id', currentTourId);

    if (deleteError) {
      throw new Error(`${table} delete failed: ${deleteError.message}`);
    }

    const rows = values
      .map(value => value.trim())
      .filter(Boolean)
      .map((value, index) => ({
        tour_id: currentTourId,
        [field]: value,
        sort_order: index + 1,
      }));

    if (rows.length === 0) return;

    const { error: insertError } = await localSupabase
      .schema('jcalbert')
      .from(table)
      .insert(rows);

    if (insertError) {
      throw new Error(`${table} insert failed: ${insertError.message}`);
    }
  };

  const fileToBase64 = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('Unable to read photo file'));
    reader.readAsDataURL(file);
  });

  const uploadToStorage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const randomPart = Math.random().toString(36).substring(2, 8);
    const fileName = `${Date.now()}_${randomPart}.${fileExt}`;
    const filePath = `tours/${fileName}`;

    const { error: uploadError } = await localSupabase.storage
      .from('jcalbert')
      .upload(filePath, file, { upsert: false });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    const { data: urlData } = localSupabase.storage
      .from('jcalbert')
      .getPublicUrl(filePath);

    if (!urlData?.publicUrl) {
      throw new Error('Storage upload succeeded but public URL could not be generated');
    }

    return urlData.publicUrl;
  };

  const replaceTourImages = async (currentTourId: string, photos: TourPhotoRow[]) => {
    // Step 1: Upload new files to Supabase Storage; reuse existing URLs/base64 for unchanged images
    const rows = await Promise.all(
      photos.map(async (photo, index) => {
        let imageValue: string;

        if (photo.file) {
          imageValue = await uploadToStorage(photo.file);
        } else {
          // Existing value may be a storage URL or legacy base64 — store as-is
          imageValue = photo.preview || photo.existingImage;
        }

        if (!imageValue) return null;

        return {
          tour_id: currentTourId,
          tours_images_2: imageValue,
          label: photo.label.trim(),
          sort_order: index + 1,
        };
      })
    );

    const insertRows = rows.filter((row): row is NonNullable<typeof row> => Boolean(row));

    // Step 2: Delete existing rows first to avoid (tour_id, sort_order) unique constraint conflicts
    const { error: deleteError } = await localSupabase
      .schema('jcalbert')
      .from('tour_images')
      .delete()
      .eq('tour_id', currentTourId);

    if (deleteError) {
      throw new Error(`tour_images delete failed: ${deleteError.message}`);
    }

    // Step 3: Insert new rows one-by-one to avoid large payload timeouts
    for (const row of insertRows) {
      const { error: insertError } = await localSupabase
        .schema('jcalbert')
        .from('tour_images')
        .insert(row);

      if (insertError) {
        throw new Error(`tour_images insert failed: ${insertError.message}`);
      }
    }
  };

  const uploadTourImage = async () => {
    if (!tourLabel.trim()) {
      setTourStatus('Tour Name is required.');
      return;
    }

    setTourLoading(true);
    setTourStatus(null);

    try {
      // Save or update the tour record, then replace related rows in the jcalbert schema.
      let resultingTourId = '';

      const toursPayload: Record<string, any> = {
        name: tourLabel,
        location: tourLocation,
        description: tourDescription,
        price: Number(tourPrice) || 0,
        original_price: Number(tourOriginalPrice) || null,
        is_best_seller: Boolean(isBestSeller),
      };

      if (editingTourKey) {
        // Update existing tour by id
        try {
          const updateId = editingTourKey.value;
          const { data: updated, error: updateError } = await localSupabase
            .schema('jcalbert')
            .from('tours')
            .update(toursPayload)
            .eq('id', updateId)
            .select();

          if (updateError) {
            console.error('tours update error', updateError);
            throw new Error(`Tours update failed: ${updateError.message}`);
          }
          resultingTourId = updateId;
          console.log('Updated tour:', updated);
        } catch (err) {
          console.error('Error updating tour', err);
          throw err;
        }
      } else {
        // Insert new tour (id is auto-generated by the database)
        try {
          const { data: insertedTours, error: insertTourError } = await localSupabase
            .schema('jcalbert')
            .from('tours')
            .insert(toursPayload)
            .select();

          if (insertTourError) {
            console.error('tours insert error', insertTourError);
            throw new Error(`Tours insert failed: ${insertTourError.message}`);
          }

          resultingTourId = (insertedTours && insertedTours[0] && insertedTours[0].id) || resultingTourId;
          console.log('Inserted tour:', insertedTours);
        } catch (err) {
          console.error('Error inserting tour', err);
          throw err;
        }
      }

      await replaceTourTextRows('tour_activities', 'activity', resultingTourId, tourActivities);
      await replaceTourTextRows('tour_highlights', 'highlight', resultingTourId, tourHighlights);
      await replaceTourImages(resultingTourId, tourPhotos);

      // Refresh tours list after changes
      await loadTours();
      setTourStatus(editingTourKey ? 'Tour updated successfully.' : 'Tour created successfully.');
      setTourPhotos([createEmptyPhotoRow()]);
      setEditingTourKey(null);
      setTourLabel('');
      setTourLocation('');
      setTourDescription('');
      setTourPrice(0);
      setTourOriginalPrice(0);
      setIsBestSeller(false);
      setTourActivities(['']);
      setTourHighlights(['']);
    } catch (error) {
      setTourStatus((error as Error).message || 'Operation failed');
    } finally {
      setTourLoading(false);
    }
  };

  const deleteTour = async () => {
    if (!editingTourKey) return;
    const tourIdToDelete = editingTourKey.value;
    setTourLoading(true);
    setTourStatus(null);
    try {
      const schema = localSupabase.schema('jcalbert');

      const { error: actErr } = await schema.from('tour_activities').delete().eq('tour_id', tourIdToDelete);
      if (actErr) throw new Error(`tour_activities delete failed: ${actErr.message}`);

      const { error: hlErr } = await schema.from('tour_highlights').delete().eq('tour_id', tourIdToDelete);
      if (hlErr) throw new Error(`tour_highlights delete failed: ${hlErr.message}`);

      const { error: imgErr } = await schema.from('tour_images').delete().eq('tour_id', tourIdToDelete);
      if (imgErr) throw new Error(`tour_images delete failed: ${imgErr.message}`);

      const { error: tourErr } = await schema.from('tours').delete().eq('id', tourIdToDelete);
      if (tourErr) throw new Error(`tours delete failed: ${tourErr.message}`);

      clearTourForm();
      setDeleteConfirm(false);
      await loadTours();
      setTourStatus('Tour deleted successfully.');
    } catch (error) {
      setTourStatus((error as Error).message || 'Delete failed');
    } finally {
      setTourLoading(false);
    }
  };

  const loadTourForEdit = async (tour: any) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTourLabel(String(tour.name || ''));
    const savedLocation = String(tour.location || '');
    setTourLocation(savedLocation);
    if (savedLocation) {
      setLocations(prev => (
        prev.some(loc => loc.location_name === savedLocation)
          ? prev
          : [{ location_name: savedLocation }, ...prev]
      ));
    }
    setTourDescription(String(tour.description || ''));
    setTourPrice(tour.price ?? 0);
    setTourOriginalPrice(tour.original_price ?? 0);
    setIsBestSeller(Boolean(tour.is_best_seller));
    setEditingTourKey({ field: 'id', value: String(tour.id || '') });
    setTourStatus('Editing existing tour. Update name, location, and price then click Update Tour.');

    // Load related rows for this tour.
    try {
      const { data: imgs, error: imgsError } = await localSupabase
        .schema('jcalbert')
        .from('tour_images')
        .select('*')
        .eq('tour_id', tour.id)
        .order('sort_order', { ascending: true });
      if (imgsError) {
        console.error('Error loading existing images', imgsError);
        setTourPhotos([createEmptyPhotoRow()]);
      } else {
        setTourPhotos(
          Array.isArray(imgs) && imgs.length > 0
            ? imgs.map((img, index) => {
                const imageValue = String(img.tours_images_2 || '');
                return {
                  file: null,
                  label: String(img.label || ''),
                  sort_order: img.sort_order ?? index + 1,
                  preview: imageValue,
                  existingImage: imageValue,
                };
              })
            : [createEmptyPhotoRow()]
        );
      }

      const { data: activityRows, error: activitiesError } = await localSupabase
        .schema('jcalbert')
        .from('tour_activities')
        .select('activity,sort_order')
        .eq('tour_id', tour.id)
        .order('sort_order', { ascending: true });

      if (activitiesError) {
        throw new Error(`tour_activities load failed: ${activitiesError.message}`);
      }
      setTourActivities(
        Array.isArray(activityRows) && activityRows.length > 0
          ? activityRows.map((row: DynamicTextRow) => String(row.activity || ''))
          : ['']
      );

      const { data: highlightRows, error: highlightsError } = await localSupabase
        .schema('jcalbert')
        .from('tour_highlights')
        .select('highlight,sort_order')
        .eq('tour_id', tour.id)
        .order('sort_order', { ascending: true });

      if (highlightsError) {
        throw new Error(`tour_highlights load failed: ${highlightsError.message}`);
      }
      setTourHighlights(
        Array.isArray(highlightRows) && highlightRows.length > 0
          ? highlightRows.map((row: DynamicTextRow) => String(row.highlight || ''))
          : ['']
      );
    } catch (err) {
      console.error('Failed to load tour related rows', err);
      setTourPhotos([createEmptyPhotoRow()]);
      setTourActivities(['']);
      setTourHighlights(['']);
    }
  };

  const clearTourForm = () => {
    setTourLabel('');
    setTourLocation('');
    setTourDescription('');
    setTourPrice(0);
    setTourOriginalPrice(0);
    setIsBestSeller(false);
    setTourActivities(['']);
    setTourHighlights(['']);
    setTourPhotos([createEmptyPhotoRow()]);
    setEditingTourKey(null);
    setDeleteConfirm(false);
    setTourStatus(null);
  };

  const loadReviews = async () => {
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const { data: rows, error } = await localSupabase
        .schema('jcalbert')
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setReviewsRows(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setReviewsError((err as Error).message || 'Unable to load reviews');
      setReviewsRows([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const addReviewPhoto = () => {
    setReviewPhotos(prev => [...prev, createEmptyReviewPhoto(prev.length + 1)]);
  };

  const updateReviewPhoto = (index: number, patch: Partial<ReviewPhotoRow>) => {
    setReviewPhotos(prev => prev.map((p, i) => i === index ? { ...p, ...patch } : p));
  };

  const updateReviewPhotoFile = (index: number, file: File | null) => {
    if (!file) { updateReviewPhoto(index, { file: null }); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = typeof reader.result === 'string' ? reader.result : '';
      updateReviewPhoto(index, { file, preview: base64 });
    };
    reader.readAsDataURL(file);
  };

  const removeReviewPhoto = (index: number) => {
    setReviewPhotos(prev => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [createEmptyReviewPhoto()];
    });
  };

  const clearReviewForm = () => {
    setReviewerName('');
    setReviewText('');
    setReviewRating(5);
    setReviewPhotos([createEmptyReviewPhoto()]);
    setReviewStatus(null);
    setEditingReviewId(null);
  };

  const saveReview = async () => {
    setReviewsLoading(true);
    setReviewStatus(null);
    try {
      const photoRows = await Promise.all(
        reviewPhotos.map(async photo => {
          const imageValue = photo.file
            ? await fileToBase64(photo.file)
            : photo.preview || photo.existingImage;
          return { reviews_photo: imageValue || null };
        })
      );

      const rowsToInsert = photoRows.filter(r => r.reviews_photo);
      if (rowsToInsert.length === 0) {
        setReviewStatus('Please upload at least one photo.');
        setReviewsLoading(false);
        return;
      }

      if (editingReviewId) {
        const { error } = await localSupabase
          .schema('jcalbert')
          .from('reviews')
          .update({ reviews_photo: rowsToInsert[0].reviews_photo })
          .eq('id', editingReviewId);
        if (error) throw error;
      } else {
        const { error } = await localSupabase
          .schema('jcalbert')
          .from('reviews')
          .insert(rowsToInsert);
        if (error) throw error;
      }

      await loadReviews();
      setReviewStatus(editingReviewId ? 'Review updated successfully.' : 'Review saved successfully.');
      clearReviewForm();
    } catch (err) {
      setReviewStatus((err as Error).message || 'Save failed');
    } finally {
      setReviewsLoading(false);
    }
  };

  const deleteReview = async (id: string) => {
    try {
      const { error } = await localSupabase
        .schema('jcalbert')
        .from('reviews')
        .delete()
        .eq('id', id);
      if (error) throw error;
      await loadReviews();
    } catch (err) {
      console.error('deleteReview error', err);
    }
  };

  const loadReviewForEdit = (review: any) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setReviewerName(String(review.reviewer_name || ''));
    setReviewText(String(review.review_text || ''));
    setReviewRating(review.rating ?? 5);
    setEditingReviewId(String(review.id || ''));
    const imageValue = String(review.reviews_photo || '');
    setReviewPhotos([{
      file: null,
      preview: imageValue,
      existingImage: imageValue,
      sort_order: review.sort_order ?? 1,
    }]);
    setReviewStatus('Editing review. Make changes then click Update Review.');
  };

  const saveToHistory = () => {
    const updatedHistory = [data, ...history.filter(h => h.id !== data.id)].slice(0, 20);
    setHistory(updatedHistory);
    localStorage.setItem('voucher_history', JSON.stringify(updatedHistory));
  };

  const autoPopulate = (value: string) => {
    if (!value) return value;
    
    // Split by slash (not preceded by 'w') or plus sign
    const parts = value.split(/(?<![wW])\/|\+/);
    
    const expandedParts = parts.map(part => {
      const trimmedPart = part.trim();
      const upperPart = trimmedPart.toUpperCase();
      
      for (const [abbr, full] of Object.entries(TOUR_ABBREVIATIONS)) {
        if (upperPart === abbr.toUpperCase()) {
          return full;
        }
      }
      return trimmedPart;
    });

    // If there's more than one part, or it ends with a separator slash
    const endsWithSeparator = value.match(/(?<![wW])\/$/) || value.endsWith('+');
    if (parts.length > 1 || endsWithSeparator) {
      const lastPartEmpty = parts[parts.length - 1].trim() === '';
      const joined = expandedParts.filter(p => p !== '').join(' + ');
      return lastPartEmpty ? joined + ' + ' : joined;
    }
    
    // Single part expansion
    const trimmedValue = value.trim();
    const upperValue = trimmedValue.toUpperCase();
    for (const [abbr, full] of Object.entries(TOUR_ABBREVIATIONS)) {
      if (upperValue === abbr.toUpperCase()) {
        return full;
      }
    }
    
    return value;
  };

  const handleTourChange = (id: string, field: keyof Tour, value: any) => {
    let finalValue = value;
    if (field === 'description') {
      finalValue = autoPopulate(value);
    }
    setData(prev => ({
      ...prev,
      tours: prev.tours.map(t => t.id === id ? { ...t, [field]: finalValue } : t)
    }));
  };

  const addTour = (index?: number) => {
    setData(prev => {
      const newTour = { ...INITIAL_TOUR, id: Math.random().toString(36).substr(2, 9), date: prev.tours.length > 0 ? prev.tours[prev.tours.length - 1].date : '' };
      if (typeof index === 'number') {
        const newTours = [...prev.tours];
        newTours.splice(index + 1, 0, newTour);
        return { ...prev, tours: newTours };
      }
      return {
        ...prev,
        tours: [...prev.tours, newTour]
      };
    });
  };

  const removeTour = (id: string) => {
    if (data.tours.length === 1) {
      setData(prev => ({
        ...prev,
        tours: [{ ...INITIAL_TOUR, id: Math.random().toString(36).substr(2, 9) }]
      }));
      return;
    }
    setData(prev => ({
      ...prev,
      tours: prev.tours.filter(t => t.id !== id)
    }));
  };

  const handleReorder = (newTours: Tour[]) => {
    setData(prev => ({ ...prev, tours: newTours }));
  };

  const addAdditionalGuest = () => {
    setData(prev => {
      const currentGuests = prev.additionalGuests || [];
      const newGuest = {
        id: Math.random().toString(36).substr(2, 9),
        name: '',
        age: ''
      };
      const updatedGuests = [...currentGuests, newGuest];
      return {
        ...prev,
        additionalGuests: updatedGuests,
        noOfGuests: 1 + updatedGuests.length
      };
    });
  };

  const removeAdditionalGuest = (id: string) => {
    setData(prev => {
      const currentGuests = prev.additionalGuests || [];
      const updatedGuests = currentGuests.filter(g => g.id !== id);
      return {
        ...prev,
        additionalGuests: updatedGuests,
        noOfGuests: Math.max(1, 1 + updatedGuests.length)
      };
    });
  };

  const updateAdditionalGuest = (id: string, field: 'name' | 'age', value: string) => {
    setData(prev => {
      const currentGuests = prev.additionalGuests || [];
      const updatedGuests = currentGuests.map(g => g.id === id ? { ...g, [field]: value } : g);
      return {
        ...prev,
        additionalGuests: updatedGuests
      };
    });
  };

  const grandTotal = data.tours.reduce((acc, t) => acc + (t.pricePerPax * t.noOfPax), 0);
  const balance = grandTotal - data.reservationFee;

  useEffect(() => {
    if (data.remarks === '' || data.remarks.includes('The remaining balance of')) {
      setData(prev => ({
        ...prev,
        remarks: `The remaining balance of ${formatCurrency(balance)} is to be collected upon pick up/arrival by tour guide`
      }));
    }
  }, [balance]);

  const getFileName = (extension: string) => {
    const guestName = data.leadGuestName || 'Guest';
    const pax = data.noOfGuests || 1;
    const date = data.bookingDate || format(new Date(), 'yyyy-MM-dd');

    const shortcuts: Record<string, string> = {
      'honda bay': 'HB',
      'underground river': 'UR',
      'city tour': 'CT',
      'firefly watching': 'FF',
      'el nido tour a': 'TA',
      'el nido tour b': 'TB',
      'el nido tour c': 'TC',
      'el nido tour d': 'TD',
      'coron tour a': 'CA',
      'coron tour b': 'CB',
      'coron escapade': 'CE',
      'coron safari': 'Safari',
      'coron ultimate': 'CU',
      'pass island': 'PI',
      'coron super ultimate': 'Super',
      'coron town tour': 'Town',
      'port barton tour a': 'BA',
      'san vicente land tour': 'LT',
    };

    const codes = new Set<string>();
    let hasVan = false;

    data.tours.forEach(t => {
      const desc = t.description.toLowerCase();
      if (!desc) return;

      // Check for van transfers
      if (desc.includes('van') || desc.includes('transfer') || desc.includes('pickup') || desc.includes('drop')) {
        hasVan = true;
      }

      // Check for tour shortcuts
      for (const [key, value] of Object.entries(shortcuts)) {
        if (desc.includes(key)) {
          codes.add(value);
        }
      }
    });

    if (hasVan) {
      codes.add('Van');
    }

    const tourCode = codes.size > 0 ? Array.from(codes).join('-') : 'Tour';
    
    // Clean up guest name - remove spaces and special characters for filename
    const cleanName = guestName.replace(/[^a-z0-9]/gi, '').trim();
    
    return `${cleanName}_${tourCode}_${pax}PAX_${date}.${extension}`;
  };

  const captureVoucher = async (pixelRatio = 2) => {
    if (!voucherRef.current) throw new Error('Voucher not found');
    const el = voucherRef.current;
    return toPng(el, {
      quality: 1.0,
      pixelRatio,
      cacheBust: true,
      width: el.scrollWidth,
      height: el.scrollHeight,
    });
  };

  const downloadImage = async () => {
    if (!voucherRef.current) return;
    setIsGenerating(true);
    const toastId = toast.loading('Generating PNG...');
    try {
      const dataUrl = await captureVoucher(2);
      const link = document.createElement('a');
      link.download = getFileName('png');
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      saveToHistory();
      toast.success('PNG downloaded!', { id: toastId });
    } catch (err) {
      console.error('PNG export failed:', err);
      toast.error('Failed to generate PNG. Try again.', { id: toastId });
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadPDF = async () => {
    if (!voucherRef.current) return;
    setIsGenerating(true);
    const toastId = toast.loading('Generating PDF...');
    try {
      const dataUrl = await captureVoucher(2);
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(getFileName('pdf'));
      saveToHistory();
      toast.success('PDF downloaded!', { id: toastId });
    } catch (err) {
      console.error('PDF export failed:', err);
      toast.error('Failed to generate PDF. Try again.', { id: toastId });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = async () => {
    if (!voucherRef.current) return;
    const toastId = toast.loading('Copying to clipboard...');
    try {
      const blob = await toBlob(voucherRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        width: voucherRef.current.scrollWidth,
        height: voucherRef.current.scrollHeight,
      });
      if (!blob) throw new Error('Failed to create image blob');
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast.success('Voucher copied to clipboard!', { id: toastId });
      } else {
        // Fallback: trigger download instead
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = getFileName('png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success('Clipboard not supported — image downloaded instead.', { id: toastId });
      }
    } catch (err) {
      console.error('Copy failed:', err);
      toast.error('Failed to copy image. Try Download PNG instead.', { id: toastId });
    }
  };

  const printVoucher = () => {
    window.print();
  };

  const resetForm = () => {
    setData({ ...INITIAL_DATA, id: Math.random().toString(36).substr(2, 9) });
    toast.success('Form cleared');
    setShowResetConfirm(false);
  };

  const loadFromHistory = (item: VoucherData) => {
    setData(item);
    setShowHistory(false);
  };

  const VALID_OTPS = ['888888', '000000','060126'];

  const handleOtpInput = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = digit;
    setOtpDigits(newDigits);
    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
    const fullOtp = newDigits.join('');
    if (fullOtp.length === 6 && VALID_OTPS.includes(fullOtp)) {
      setShowOtpModal(false);
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const verifyOtp = () => {
    const fullOtp = otpDigits.join('');
    if (VALID_OTPS.includes(fullOtp)) {
      setShowOtpModal(false);
    }
  };

  const clearOtp = () => {
    setOtpDigits(['', '', '', '', '', '']);
    otpInputRefs.current[0]?.focus();
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 font-sans p-4 md:p-8 print:p-0">
      <Toaster position="top-right" richColors />

      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm mx-4">
            <h2 className="text-xl font-bold text-stone-900 text-center mb-2">Verify your account</h2>
            <p className="text-sm text-stone-500 text-center mb-8 leading-relaxed">
              Please enter a one-time password<br />
            </p>
            <div className="flex gap-3 justify-center mb-8">
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={el => { otpInputRefs.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={e => handleOtpInput(index, e.target.value)}
                  onKeyDown={e => handleOtpKeyDown(index, e)}
                  className="w-12 h-14 text-center text-xl font-semibold border border-stone-200 rounded-2xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                  autoFocus={index === 0}
                />
              ))}
            </div>
            <div className="flex flex-col gap-3">
              <button
                onClick={verifyOtp}
                className="w-full bg-stone-900 text-white py-4 rounded-2xl font-semibold text-base hover:bg-stone-800 transition-colors"
              >
                Verify
              </button>
              <button
                onClick={clearOtp}
                className="w-full bg-white text-stone-900 border border-stone-200 py-4 rounded-2xl font-semibold text-base hover:bg-stone-50 transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={cn('max-w-7xl mx-auto', currentPage === 'voucher' ? 'grid grid-cols-1 lg:grid-cols-2 gap-8' : 'grid grid-cols-1 gap-8', 'print:block')}>
        
        {/* Left Column: Form */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6 print:hidden"
        >
          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              onClick={() => setCurrentPage('voucher')}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-semibold border transition',
                currentPage === 'voucher'
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              )}
            >
              Voucher Generator
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage('sales')}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-semibold border transition',
                currentPage === 'sales'
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              )}
            >
              Sales Report
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage('tours')}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-semibold border transition',
                currentPage === 'tours'
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              )}
            >
              Tours Management
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage('reviews')}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-semibold border transition',
                currentPage === 'reviews'
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              )}
            >
              Reviews
            </button>
          </div>

            {currentPage === 'voucher' ? (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h1 className="text-xl font-bold tracking-tight text-stone-800">
                    Voucher Generator
                  </h1>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setShowHistory(!showHistory)}
                    className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-sm"
                    title="History"
                  >
                    <History className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => setShowResetConfirm(true)}
                    className="p-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 transition-colors shadow-sm text-red-600"
                    title="Reset Form"
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {showResetConfirm && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="bg-red-50 border border-red-200 p-4 rounded-lg flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 text-red-800">
                      <AlertCircle className="w-5 h-5" />
                      <p className="text-sm font-medium">Clear all fields? This cannot be undone.</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowResetConfirm(false)}
                        className="px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-md transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={resetForm}
                        className="px-3 py-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 rounded-md transition-colors shadow-sm"
                      >
                        Reset Now
                      </button>
                    </div>
                  </motion.div>
                )}
                {showHistory && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-white rounded-xl border border-stone-200 shadow-sm"
                  >
                    <div className="p-4 border-bottom border-stone-100 font-semibold text-sm uppercase tracking-wider text-stone-500">
                      Recent Vouchers
                    </div>
                    <div className="max-h-60 overflow-y-auto p-2 space-y-1">
                      {history.length === 0 ? (
                        <div className="p-4 text-center text-stone-400 text-sm italic">No history yet</div>
                      ) : (
                        history.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => loadFromHistory(item)}
                            className="w-full text-left p-3 rounded-lg hover:bg-stone-50 transition-colors flex justify-between items-center group"
                          >
                            <div>
                              <div className="font-medium">{item.leadGuestName || 'Unnamed Guest'}</div>
                              <div className="text-xs text-stone-500">{item.packageName} • {item.bookingDate}</div>
                            </div>
                            <Save className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-stone-400" />
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
                <div className="p-6 space-y-8">
                  {/* Booking Details */}
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-widest text-stone-400 flex items-center gap-2">
                        <Calendar className="w-3 h-3" /> Booking Details
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Date</label>
                        <input 
                          type="date" 
                          value={data.bookingDate}
                          onChange={e => setData(prev => ({ ...prev, bookingDate: e.target.value }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Contact Number</label>
                        <input 
                          type="text" 
                          placeholder="09XX XXX XXXX"
                          value={data.contactNo}
                          onChange={e => setData(prev => ({ ...prev, contactNo: e.target.value }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                        />
                      </div>
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-xs font-medium text-stone-500">Package Name</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Honda Bay + Firefly Watching"
                          value={data.packageName}
                          onChange={e => setData(prev => ({ ...prev, packageName: autoPopulate(e.target.value) }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Guest Details */}
                  <section className="space-y-4">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-stone-400 flex items-center gap-2">
                      <User className="w-3 h-3" /> Guest Details
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Lead Guest Name</label>
                        <input 
                          type="text" 
                          placeholder="Full Name"
                          value={data.leadGuestName}
                          onChange={e => setData(prev => ({ ...prev, leadGuestName: e.target.value }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Number of Guests</label>
                        <input 
                          type="number" 
                          min="1"
                          value={data.noOfGuests}
                          onChange={e => setData(prev => ({ ...prev, noOfGuests: parseInt(e.target.value) || 0 }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                        />
                      </div>
                      <div className="md:col-span-2 space-y-3 p-3 bg-stone-50 border border-stone-200/50 rounded-xl mt-1">
                        <div className="flex items-center justify-between border-b border-stone-200/30 pb-2">
                          <span className="text-xs font-bold text-stone-600 uppercase tracking-wider flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-stone-500" /> Additional Guests
                          </span>
                          <button
                            type="button"
                            onClick={addAdditionalGuest}
                            className="text-xs font-bold bg-stone-900 text-white flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-stone-800 transition-colors shadow-sm"
                          >
                            <Plus className="w-3 h-3" /> Add Guest
                          </button>
                        </div>

                        {(!data.additionalGuests || data.additionalGuests.length === 0) ? (
                          <p className="text-xs text-stone-400 italic text-center py-2 bg-stone-50/50 rounded-lg border border-dashed border-stone-200">
                            No additional guests added. Click "Add Guest" to include more names and ages.
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {data.additionalGuests.map((guest, idx) => (
                              <div key={guest.id} className="flex gap-2 items-center bg-white p-1.5 rounded-lg border border-stone-200/60 shadow-xs">
                                <span className="text-xs font-bold text-stone-400 w-5 text-center">{idx + 2}</span>
                                <div className="flex-1">
                                  <input
                                    type="text"
                                    placeholder={`Guest #${idx + 2} Name`}
                                    value={guest.name}
                                    onChange={e => updateAdditionalGuest(guest.id, 'name', e.target.value)}
                                    className="w-full p-1.5 text-xs rounded border border-stone-200 focus:ring-1 focus:ring-stone-900 outline-none"
                                  />
                                </div>
                                <div className="w-16">
                                  <input
                                    type="text"
                                    placeholder="Age"
                                    value={guest.age}
                                    onChange={e => updateAdditionalGuest(guest.id, 'age', e.target.value)}
                                    className="w-full p-1.5 text-xs rounded border border-stone-200 text-center focus:ring-1 focus:ring-stone-900 outline-none"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeAdditionalGuest(guest.id)}
                                  className="p-1 text-red-500 hover:bg-red-50 rounded"
                                  title="Delete guest"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Arrival Date</label>
                        <div className="flex gap-2">
                          <input 
                            type="date" 
                            value={data.arrivalDate}
                            onChange={e => setData(prev => ({ ...prev, arrivalDate: e.target.value }))}
                            className="flex-1 p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                          />
                          <input 
                            type="text" 
                            placeholder="Time"
                            value={data.arrivalTime}
                            onChange={e => setData(prev => ({ ...prev, arrivalTime: e.target.value }))}
                            className="w-24 p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Departure Date</label>
                        <div className="flex gap-2">
                          <input 
                            type="date" 
                            value={data.departureDate}
                            onChange={e => setData(prev => ({ ...prev, departureDate: e.target.value }))}
                            className="flex-1 p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                          />
                          <input 
                            type="text" 
                            placeholder="Time"
                            value={data.departureTime}
                            onChange={e => setData(prev => ({ ...prev, departureTime: e.target.value }))}
                            className="w-24 p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Tour Builder */}
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-widest text-stone-400 flex items-center gap-2">
                        <MapPin className="w-3 h-3" /> Tour Builder
                      </h2>
                      <button 
                        onClick={addTour}
                        className="text-xs font-bold text-stone-900 flex items-center gap-1 hover:underline"
                      >
                        <Plus className="w-3 h-3" /> Add Tour
                      </button>
                    </div>
                    <Reorder.Group 
                      axis="y" 
                      values={data.tours} 
                      onReorder={handleReorder}
                      className="space-y-4"
                    >
                      {data.tours.map((tour, index) => (
                        <Reorder.Item 
                          key={tour.id} 
                          value={tour}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 rounded-xl border border-stone-100 bg-stone-50 relative group select-none"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-7 cursor-grab active:cursor-grabbing text-stone-300 hover:text-stone-500 transition-colors">
                              <GripVertical className="w-5 h-5" />
                            </div>
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-stone-400">Tour Date</label>
                                <input 
                                  type="date" 
                                  value={tour.date}
                                  onChange={e => handleTourChange(tour.id, 'date', e.target.value)}
                                  className="w-full p-1.5 text-sm rounded-lg border border-stone-200 outline-none focus:ring-1 focus:ring-stone-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-stone-400">Description</label>
                                <input 
                                  type="text" 
                                  placeholder="e.g. Honda Bay Tour w/ Lunch"
                                  value={tour.description}
                                  onChange={e => handleTourChange(tour.id, 'description', e.target.value)}
                                  className="w-full p-1.5 text-sm rounded-lg border border-stone-200 outline-none focus:ring-1 focus:ring-stone-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-stone-400">Price per Pax</label>
                                <input 
                                  type="number" 
                                  value={tour.pricePerPax}
                                  onChange={e => handleTourChange(tour.id, 'pricePerPax', parseFloat(e.target.value) || 0)}
                                  className="w-full p-1.5 text-sm rounded-lg border border-stone-200 outline-none focus:ring-1 focus:ring-stone-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-stone-400">No. of Pax</label>
                                <input 
                                  type="number" 
                                  value={tour.noOfPax}
                                  onChange={e => handleTourChange(tour.id, 'noOfPax', parseInt(e.target.value) || 0)}
                                  className="w-full p-1.5 text-sm rounded-lg border border-stone-200 outline-none focus:ring-1 focus:ring-stone-900"
                                />
                              </div>
                            </div>
                            <div className="flex flex-col gap-2 mt-6">
                              <button 
                                onClick={() => removeTour(tour.id)}
                                title="Remove Tour"
                                className="p-1.5 rounded-lg bg-white border border-stone-200 text-red-500 hover:bg-red-50 transition-colors shadow-sm"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => addTour(index)}
                                title="Add Tour After"
                                className="p-1.5 rounded-lg bg-white border border-stone-200 text-stone-600 hover:bg-stone-100 transition-colors shadow-sm"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </Reorder.Item>
                      ))}
                    </Reorder.Group>
                  </section>

                  {/* Financials & Extra */}
                  <section className="space-y-4 pt-4 border-t border-stone-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Reservation Fee (₱)</label>
                        <input 
                          type="number" 
                          value={data.reservationFee}
                          onChange={e => setData(prev => ({ ...prev, reservationFee: parseFloat(e.target.value) || 0 }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-stone-500">Pick-up Location</label>
                        <input 
                          type="text" 
                          placeholder="Hotel name or Airport"
                          value={data.pickupLocation}
                          onChange={e => setData(prev => ({ ...prev, pickupLocation: e.target.value }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                        />
                      </div>
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-xs font-medium text-stone-500">Remarks</label>
                        <textarea 
                          rows={2}
                          value={data.remarks}
                          onChange={e => setData(prev => ({ ...prev, remarks: e.target.value }))}
                          className="w-full p-2 rounded-lg border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none transition-all text-sm"
                        />
                      </div>
                    </div>
                  </section>

                  <div className="flex flex-col gap-3 pt-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button 
                        onClick={downloadImage}
                        disabled={isGenerating}
                        className="flex-1 bg-stone-900 text-white p-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-800 transition-colors disabled:opacity-50"
                      >
                        <Download className="w-5 h-5" />
                        {isGenerating ? 'Generating...' : 'Download PNG'}
                      </button>
                      <button 
                        onClick={downloadPDF}
                        disabled={isGenerating}
                        className="flex-1 bg-white text-stone-900 border-2 border-stone-900 p-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-50 transition-colors disabled:opacity-50"
                      >
                        <FileText className="w-5 h-5" />
                        {isGenerating ? 'Generating...' : 'Download PDF'}
                      </button>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button 
                        onClick={copyToClipboard}
                        className="flex-1 bg-stone-100 text-stone-700 p-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-200 transition-colors"
                      >
                        <Copy className="w-5 h-5" />
                        Copy Image
                      </button>
                      <button 
                        onClick={printVoucher}
                        className="flex-1 bg-stone-100 text-stone-700 p-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-200 transition-colors"
                      >
                        <Printer className="w-5 h-5" />
                        Print Voucher
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : currentPage === 'sales' ? (
            <div ref={tourFormRef} className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
              <div className="p-6">
                <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-stone-500 uppercase tracking-[0.2em]">Sales Report</p>
                    <h1 className="text-2xl font-bold text-stone-900">Booking Dashboard</h1>
                  </div>
                  <div className="rounded-3xl bg-stone-100 px-5 py-4 text-right">
                    <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Total amount</p>
                    <p className="mt-2 text-3xl font-bold text-stone-900">{formatCurrency(salesTotal)}</p>
                  </div>
                </div>

                <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr] mb-4">
                  <input
                    type="text"
                    placeholder="Search booking ID"
                    value={salesSearch}
                    onChange={e => setSalesSearch(e.target.value)}
                    className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                  />
                  <select
                    value={salesMonth}
                    onChange={e => setSalesMonth(e.target.value)}
                    className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                  >
                    <option value="all">All months</option>
                    {salesMonthKeys.map(monthKey => (
                      <option key={monthKey} value={monthKey}>{getDisplayMonth(monthKey)}</option>
                    ))}
                  </select>
                </div>

                {salesLoading ? (
                  <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 text-center text-stone-600">Loading bookings...</div>
                ) : salesError ? (
                  <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-700">{salesError}</div>
                ) : filteredSalesRows.length === 0 ? (
                  <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 text-center text-stone-600">No bookings found.</div>
                ) : (
                  <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-sm">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-stone-50 text-stone-500 uppercase text-[11px] tracking-[0.12em]">
                        <tr>
                          <th className="px-4 py-3">Booking ID</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Reservation Fee</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {filteredSalesRows.map((row, index) => (
                          <tr key={index} className="hover:bg-stone-50">
                            <td className="px-4 py-3 font-medium text-stone-700">{row.booking_id || '—'}</td>
                            <td className="px-4 py-3 text-stone-500">{row.created_at ? row.created_at.substring(0, 10) : '—'}</td>
                            <td className="px-4 py-3 text-stone-700 font-semibold">{row.total_amount ? formatCurrency(Number(row.total_amount)) : '₱0'}</td>
                            <td className="px-4 py-3 text-stone-500">{row.reservation_fee ? `Fee: ${formatCurrency(Number(row.reservation_fee))}` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : currentPage === 'tours' ? (
            <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
              <div className="p-6">
                <div className="mb-4">
                  <p className="text-sm font-semibold text-stone-500 uppercase tracking-[0.2em]">Tours Management</p>
                  <h1 className="text-2xl font-bold text-stone-900">Manage Tours</h1>
                  <p className="mt-1 text-sm text-stone-500">Upload to bucket <span className="font-semibold">jcalbert</span> and save tour metadata to the tours table.</p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2 mb-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-stone-700">Tour Name</label>
                    <input
                      type="text"
                      value={tourLabel}
                      onChange={e => setTourLabel(e.target.value)}
                      className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-stone-700">Location</label>
                    <select
                      value={tourLocation}
                      onChange={e => setTourLocation(e.target.value)}
                      className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                    >
                      <option value="">Select location</option>
                      {locations.map(loc => (
                        <option key={loc.location_name} value={loc.location_name}>{loc.location_name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-stone-700">Price</label>
                    <input
                      type="number"
                      min="0"
                      value={tourPrice}
                      onChange={e => setTourPrice(e.target.value)}
                      className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                    />
                  </div>

                  {locationLoadError ? (
                    <div className="text-xs text-red-600 lg:col-span-2">
                      Location list cannot load because Supabase denied read access to jcalbert.location.
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-stone-700">Original Price</label>
                    <input
                      type="number"
                      min="0"
                      value={tourOriginalPrice}
                      onChange={e => setTourOriginalPrice(e.target.value)}
                      className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-stone-700">Best Seller</label>
                    <label className="flex items-center gap-3 p-3 rounded-2xl border border-stone-200 bg-white text-stone-700">
                      <input type="checkbox" checked={isBestSeller} onChange={e => setIsBestSeller(e.target.checked)} className="w-4 h-4" />
                      <span className="text-sm font-medium">Best Seller</span>
                    </label>
                  </div>

                  <div className="space-y-2 lg:col-span-2">
                    <label className="block text-sm font-semibold text-stone-700">Description</label>
                    <textarea
                      value={tourDescription}
                      onChange={e => setTourDescription(e.target.value)}
                      className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none h-28"
                    />
                  </div>

                  <div className="space-y-3 lg:col-span-2">
                    <div className="flex items-center justify-between gap-3">
                      <label className="block text-sm font-semibold text-stone-700">Activities</label>
                      <button
                        type="button"
                        onClick={addActivity}
                        title="Add Activity"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {tourActivities.map((activity, index) => (
                      <div key={`activity-${index}`} className="flex gap-2">
                        <input
                          type="text"
                          value={activity}
                          onChange={e => updateActivity(index, e.target.value)}
                          className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeActivity(index)}
                          title="Delete Activity"
                          className="inline-flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-2xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 lg:col-span-2">
                    <div className="flex items-center justify-between gap-3">
                      <label className="block text-sm font-semibold text-stone-700">Highlights</label>
                      <button
                        type="button"
                        onClick={addHighlight}
                        title="Add Highlight"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {tourHighlights.map((highlight, index) => (
                      <div key={`highlight-${index}`} className="flex gap-2">
                        <input
                          type="text"
                          value={highlight}
                          onChange={e => updateHighlight(index, e.target.value)}
                          className="w-full p-3 rounded-2xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeHighlight(index)}
                          title="Delete Highlight"
                          className="inline-flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-2xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 lg:col-span-2">
                    <label className="block text-sm font-semibold text-stone-700">Photos</label>
                    {tourPhotos.map((photo, index) => (
                      <div key={`photo-${index}`} className="grid gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4 lg:grid-cols-[1.2fr_1fr_160px_50px] lg:items-end">
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-stone-600">Photo upload</label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e => updatePhotoFile(index, e.target.files?.[0] ?? null)}
                            className="w-full rounded-2xl border border-stone-200 bg-white p-3 text-sm text-stone-700"
                          />
                          {photo.preview ? (
                            <img src={photo.preview} alt={photo.label || `Photo ${index + 1}`} className="h-24 w-full rounded-xl border border-stone-200 object-cover" />
                          ) : null}
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-stone-600">Label</label>
                          <input
                            type="text"
                            value={photo.label}
                            onChange={e => updatePhoto(index, { label: e.target.value })}
                            className="w-full p-3 rounded-2xl border border-stone-200 bg-white focus:ring-2 focus:ring-stone-900 outline-none"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-stone-600">Sort Order</label>
                          <input
                            type="number"
                            min="0"
                            value={photo.sort_order}
                            onChange={e => updatePhoto(index, { sort_order: e.target.value })}
                            className="w-full p-3 rounded-2xl border border-stone-200 bg-white focus:ring-2 focus:ring-stone-900 outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => removePhoto(index)}
                          title="Delete Photo"
                          className="inline-flex h-[50px] w-[50px] items-center justify-center rounded-2xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addPhoto}
                      className="inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <Plus className="h-4 w-4" />
                      Add Photo
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <button
                    type="button"
                    onClick={uploadTourImage}
                    disabled={tourLoading}
                    className="w-full rounded-2xl bg-stone-900 text-white px-6 py-3 font-semibold hover:bg-stone-800 transition-colors disabled:opacity-50"
                  >
                    {tourLoading ? (editingTourKey ? 'Saving…' : 'Uploading…') : editingTourKey ? 'Update Tour' : 'Upload Tour'}
                  </button>
                  <button
                    type="button"
                    onClick={clearTourForm}
                    className="w-full rounded-2xl border border-stone-200 bg-white px-6 py-3 font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Clear Form
                  </button>
                  <button
                    type="button"
                    onClick={() => loadTours()}
                    className="w-full rounded-2xl border border-stone-200 bg-white px-6 py-3 font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Refresh List
                  </button>
                  {editingTourKey && (
                    deleteConfirm ? (
                      <div className="flex gap-2 w-full">
                        <button
                          type="button"
                          onClick={deleteTour}
                          disabled={tourLoading}
                          className="flex-1 rounded-2xl bg-red-600 text-white px-6 py-3 font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
                        >
                          {tourLoading ? 'Deleting…' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(false)}
                          disabled={tourLoading}
                          className="flex-1 rounded-2xl border border-stone-200 bg-white px-6 py-3 font-semibold text-stone-700 hover:bg-stone-50 transition-colors disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm(true)}
                        className="w-full rounded-2xl border border-red-200 bg-white px-6 py-3 font-semibold text-red-600 hover:bg-red-50 transition-colors"
                      >
                        Delete Tour
                      </button>
                    )
                  )}
                </div>

                {tourStatus ? (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700 mb-4">{tourStatus}</div>
                ) : null}

                {/* Filter by Location */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5 p-4 rounded-2xl border border-stone-200 bg-stone-50">
                  <label className="text-sm font-semibold text-stone-700 whitespace-nowrap flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-stone-500" />
                    Filter by Location
                  </label>
                  <select
                    value={tourLocationFilter}
                    onChange={e => setTourLocationFilter(e.target.value)}
                    className="flex-1 sm:max-w-xs p-2.5 rounded-xl border border-stone-200 bg-white focus:ring-2 focus:ring-stone-900 outline-none text-sm"
                  >
                    <option value="all">All Locations</option>
                    {locations.map(loc => (
                      <option key={loc.location_name} value={loc.location_name}>{loc.location_name}</option>
                    ))}
                  </select>
                  {tourLocationFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setTourLocationFilter('all')}
                      className="text-xs text-stone-500 hover:text-stone-900 underline whitespace-nowrap"
                    >
                      Show all
                    </button>
                  )}
                </div>

                {tourLoading ? (
                  <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 text-center text-stone-600">Loading tours...</div>
                ) : toursRows.length === 0 ? (
                  <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 text-center text-stone-600">No tours found yet.</div>
                ) : tourGroups.every(g => g.tours.length === 0) ? (
                  <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 text-center text-stone-600">No tours found for "{tourLocationFilter}".</div>
                ) : (
                  <div className="space-y-6">
                    {tourGroups.map(group => group.tours.length === 0 ? null : (
                      <div key={group.location}>
                        {tourLocationFilter === 'all' && (
                          <div className="flex items-center gap-3 mb-3">
                            <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider whitespace-nowrap">{group.location}</h3>
                            <div className="flex-1 h-px bg-stone-200" />
                            <span className="text-xs text-stone-400 whitespace-nowrap">{group.tours.length} tour{group.tours.length !== 1 ? 's' : ''}</span>
                          </div>
                        )}
                        <div className="grid gap-4 md:grid-cols-2">
                          {group.tours.map((item: any, index: number) => (
                            <div key={item.id ?? index} className="overflow-hidden rounded-3xl border border-stone-200 bg-stone-50">
                              <div className="p-4 space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-semibold text-stone-900">{item.name || 'No name'}</div>
                                    <div className="text-xs text-stone-500">ID: {item.id || '—'}</div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => loadTourForEdit(item)}
                                    className="text-xs font-semibold text-stone-900 hover:underline shrink-0"
                                  >
                                    Edit
                                  </button>
                                </div>
                                <div className="text-xs text-stone-500">Location: {item.location || '—'}</div>
                                <div className="text-xs text-stone-500 line-clamp-2">{item.description || '—'}</div>
                                <div className="text-xs text-stone-700 font-semibold">Price: {formatCurrency(item.price || 0)}</div>
                                <div className="text-xs text-stone-500">Created: {item.created_at ? item.created_at.substring(0, 10) : '—'}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
              <div className="p-6">
                <div className="mb-4">
                  <p className="text-sm font-semibold text-stone-500 uppercase tracking-[0.2em]">Reviews</p>
                  <h1 className="text-2xl font-bold text-stone-900">Manage Reviews</h1>
                  <p className="mt-1 text-sm text-stone-500">Add and manage customer reviews. Photos are saved as base64 to the reviews table.</p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2 mb-4">
                  <div className="space-y-3 lg:col-span-2">
                    <label className="block text-sm font-semibold text-stone-700">Photos</label>
                    {reviewPhotos.map((photo, index) => (
                      <div key={`review-photo-${index}`} className="grid gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4 lg:grid-cols-[1fr_160px_50px] lg:items-end">
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-stone-600">Photo upload</label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e => updateReviewPhotoFile(index, e.target.files?.[0] ?? null)}
                            className="w-full rounded-2xl border border-stone-200 bg-white p-3 text-sm text-stone-700"
                          />
                          {photo.preview ? (
                            <img src={photo.preview} alt={`Review photo ${index + 1}`} className="h-24 w-full rounded-xl border border-stone-200 object-cover" />
                          ) : null}
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-stone-600">Sort Order</label>
                          <input
                            type="number"
                            min="0"
                            value={photo.sort_order}
                            onChange={e => updateReviewPhoto(index, { sort_order: e.target.value })}
                            className="w-full p-3 rounded-2xl border border-stone-200 bg-white focus:ring-2 focus:ring-stone-900 outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => removeReviewPhoto(index)}
                          title="Delete Photo"
                          className="inline-flex h-[50px] w-[50px] items-center justify-center rounded-2xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addReviewPhoto}
                      className="inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <Plus className="h-4 w-4" />
                      Add Photo
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <button
                    type="button"
                    onClick={saveReview}
                    disabled={reviewsLoading}
                    className="w-full rounded-2xl bg-stone-900 text-white px-6 py-3 font-semibold hover:bg-stone-800 transition-colors disabled:opacity-50"
                  >
                    {reviewsLoading ? (editingReviewId ? 'Saving…' : 'Saving…') : editingReviewId ? 'Update Review' : 'Save Review'}
                  </button>
                  <button
                    type="button"
                    onClick={clearReviewForm}
                    className="w-full rounded-2xl border border-stone-200 bg-white px-6 py-3 font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Clear Form
                  </button>
                  <button
                    type="button"
                    onClick={loadReviews}
                    className="w-full rounded-2xl border border-stone-200 bg-white px-6 py-3 font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Refresh List
                  </button>
                </div>

                {reviewStatus ? (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700 mb-4">{reviewStatus}</div>
                ) : null}

                {reviewsLoading ? (
                  <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 text-center text-stone-600">Loading reviews...</div>
                ) : reviewsError ? (
                  <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-700">{reviewsError}</div>
                ) : reviewsRows.length === 0 ? (
                  <div className="rounded-3xl border border-stone-200 bg-stone-50 p-6 text-center text-stone-600">No reviews found yet.</div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {reviewsRows.map((item, index) => (
                      <div key={item.id ?? index} className="overflow-hidden rounded-3xl border border-stone-200 bg-stone-50">
                        <div className="p-4 space-y-3">
                          {item.reviews_photo ? (
                            <img src={item.reviews_photo} alt="Review" className="h-32 w-full rounded-xl border border-stone-200 object-cover" />
                          ) : null}
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold text-stone-900">{item.reviewer_name || 'Anonymous'}</div>
                              <div className="text-xs text-stone-500">Rating: {item.rating ?? '—'} / 5</div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => loadReviewForEdit(item)}
                                className="text-xs font-semibold text-stone-900 hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteReview(String(item.id))}
                                className="text-xs font-semibold text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <div className="text-xs text-stone-500 line-clamp-3">{item.review_text || '—'}</div>
                          <div className="text-xs text-stone-400">Added: {item.created_at ? item.created_at.substring(0, 10) : '—'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>

        {currentPage === 'voucher' && (
        <div className="lg:sticky lg:top-8 h-fit print:static print:w-full">
          <h2 className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-4 flex items-center gap-2 print:hidden">
            <Info className="w-3 h-3" /> Live Preview
          </h2>
          
          <div className="bg-white shadow-2xl rounded-sm overflow-hidden border border-stone-200 print:shadow-none print:border-none">
            {/* This is the element we capture */}
            <div 
              ref={voucherRef}
              className="bg-white pt-4 md:pt-6 pb-8 md:pb-12 px-8 md:px-12 text-black font-serif w-full max-w-[800px] mx-auto print:p-0"
              style={{ minHeight: '1000px' }}
            >
              {/* Header */}
              <div className="text-center space-y-1 mb-6">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex justify-center pt-0"
                >
                  <img
                    src={logoImageSrc}
                    alt="JC Albert Travel & Tours Logo"
                    className="max-h-36 md:max-h-40 lg:max-h-44 h-auto w-auto object-contain"
                    crossOrigin="anonymous"
                  />
                </motion.div>
                <h3 className="text-center text-sm mb-1">Contact No.: 09121476827</h3>
                <div className="w-full h-[1px] bg-black mt-2"></div>
              </div>

              <h2 className="text-center font-bold text-lg mb-6 tracking-widest uppercase">CONFIRMATION VOUCHER</h2>

              {/* Booking Table */}
              <div className="border border-black mb-6">
                <div className="grid grid-cols-2 border-b border-black">
                  <div className="p-2 border-r border-black flex gap-2">
                    <span className="font-bold text-xs uppercase">DATE:</span>
                    <span className="text-xs">{data.bookingDate ? format(new Date(data.bookingDate), 'MMM dd, yyyy') : '---'}</span>
                  </div>
                  <div className="p-2 flex gap-2">
                    <span className="font-bold text-xs uppercase">Contact No.:</span>
                    <span className="text-xs">{data.contactNo || '---'}</span>
                  </div>
                </div>
                <div className="p-2 flex gap-2">
                  <span className="font-bold text-xs uppercase">PACKAGE:</span>
                  <span className="text-xs">{data.packageName || '---'}</span>
                </div>
              </div>

              {/* Guest Table */}
              <div className="border border-black mb-6">
                <div className="grid grid-cols-[1.5fr_0.6fr_1.9fr]">
                  <div className="border-r border-black flex flex-col justify-start">
                    <div className="h-8 flex items-center justify-center font-bold text-[10px] border-b border-black uppercase px-1 text-center">GUEST DETAILS:</div>
                    <div className="flex-1 flex flex-col p-2 space-y-1 justify-center">
                      <div className="text-xs uppercase flex items-center justify-between w-full">
                        <span className="font-bold">1. {data.leadGuestName || '---'}</span>
                        <span className="text-[8px] text-stone-500 normal-case shrink-0">(Lead)</span>
                      </div>
                      {data.additionalGuests && data.additionalGuests.length > 0 && (
                        <div className="space-y-1 border-t border-dashed border-stone-300 pt-1 mt-1">
                          {data.additionalGuests.map((guest, idx) => (
                            <div key={guest.id} className="text-[10px] flex justify-between items-center gap-2">
                              <span className="font-medium uppercase truncate">
                                {idx + 2}. {guest.name || '---'}
                              </span>
                              {guest.age ? (
                                <span className="text-[9px] text-stone-500 shrink-0 font-normal">
                                  ({guest.age} yrs)
                                </span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="border-r border-black flex flex-col">
                    <div className="h-8 flex items-center justify-center font-bold text-[8px] border-b border-black uppercase leading-tight px-1 text-center">NO. OF GUEST</div>
                    <div className="flex-1 flex items-center justify-center p-2 font-bold text-xs">{data.noOfGuests}</div>
                  </div>
                  <div className="flex flex-col">
                    <div className="h-8 flex items-center justify-center font-bold text-[10px] border-b border-black uppercase px-1 text-center">FLIGHT DETAILS:</div>
                    <div className="flex-1 p-2 space-y-1 flex flex-col justify-center">
                      <div className="flex justify-between text-[10px]">
                        <span className="font-bold uppercase">ARRIVAL DATE:</span>
                        <span>
                          {data.arrivalDate ? format(new Date(data.arrivalDate), 'MMM dd, yyyy') : '---'}
                          {data.arrivalTime && ` @ ${data.arrivalTime}`}
                        </span>
                      </div>
                      <div className="flex justify-between text-[10px]">
                        <span className="font-bold uppercase">DEPARTURE DATE:</span>
                        <span>
                          {data.departureDate ? format(new Date(data.departureDate), 'MMM dd, yyyy') : '---'}
                          {data.departureTime && ` @ ${data.departureTime}`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tours Table */}
              <div className="border border-black mb-6">
                <div className="grid grid-cols-[1fr_2.5fr_1fr_1fr_1fr] border-b border-black bg-stone-50">
                  <div className="p-1 text-center font-bold text-[9px] border-r border-black uppercase">TOUR DATE:</div>
                  <div className="p-1 text-center font-bold text-[9px] border-r border-black uppercase">TOUR DESCRIPTION</div>
                  <div className="p-1 text-center font-bold text-[9px] border-r border-black uppercase">AMOUNT PER PAX</div>
                  <div className="p-1 text-center font-bold text-[9px] border-r border-black uppercase">NO. OF PAX</div>
                  <div className="p-1 text-center font-bold text-[9px] uppercase">TOTAL</div>
                </div>
                
                {/* Tour Rows */}
                {data.tours.map((tour, i) => (
                  <div key={tour.id} className="grid grid-cols-[1fr_2.5fr_1fr_1fr_1fr] border-b border-black last:border-b-0">
                    <div className="p-2 text-center text-[10px] border-r border-black">{tour.date ? format(new Date(tour.date), 'MMM dd, yyyy') : '---'}</div>
                    <div className="p-2 text-left text-[10px] border-r border-black font-medium">{tour.description || '---'}</div>
                    <div className="p-2 text-center text-[10px] border-r border-black">{tour.pricePerPax || '0'}</div>
                    <div className="p-2 text-center text-[10px] border-r border-black">{tour.noOfPax}</div>
                    <div className="p-2 text-center text-[10px] font-bold">{formatCurrency(tour.pricePerPax * tour.noOfPax).replace('PHP', '')}</div>
                  </div>
                ))}

                {/* Summary Rows */}
                <div className="grid grid-cols-[1fr_2.5fr_1fr_1fr_1fr] border-t border-black">
                  <div className="col-span-4 p-1 text-right font-bold text-[10px] border-r border-black uppercase">Total</div>
                  <div className="p-1 text-center font-bold text-[10px]">{formatCurrency(grandTotal).replace('PHP', '')}</div>
                </div>
                <div className="grid grid-cols-[1fr_2.5fr_1fr_1fr_1fr] border-t border-black">
                  <div className="col-span-4 p-1 text-right font-bold text-[10px] border-r border-black uppercase">RESERVATION FEE</div>
                  <div className="p-1 text-center font-bold text-[10px]">{formatCurrency(data.reservationFee).replace('PHP', '')}</div>
                </div>
                <div className="grid grid-cols-[1fr_2.5fr_1fr_1fr_1fr] border-t border-black bg-stone-100">
                  <div className="col-span-4 p-1 text-right font-bold text-[10px] border-r border-black uppercase">Balance:</div>
                  <div className="p-1 text-center font-bold text-[10px]">{formatCurrency(balance).replace('PHP', '')}</div>
                </div>
              </div>

              {/* Pickup & Remarks */}
              <div className="border border-black mb-8">
                <div className="grid grid-cols-[1fr_3fr] border-b border-black">
                  <div className="p-2 border-r border-black font-bold text-[10px] uppercase">PICK UP:</div>
                  <div className="p-2 text-[10px]">{data.pickupLocation || '---'}</div>
                </div>
                <div className="grid grid-cols-[1fr_3fr]">
                  <div className="p-2 border-r border-black font-bold text-[10px] uppercase">Remarks:</div>
                  <div className="p-2 text-[10px] font-medium italic">
                    <div className="mb-1">
                      {data.remarks.split(formatCurrency(balance)).map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && <span className="bg-yellow-200 px-1 font-bold">{formatCurrency(balance)}</span>}
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="text-black font-bold">
                      Environmental/Eco Tourism Fee not included in the balance
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes Section */}
              <div className="space-y-4 text-[10px]">
                <div className="space-y-1">
                  <p className="font-bold text-red-600">*NOTE:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li className="text-[12px]">The reservation fee is <span className="font-bold">NON-REFUNDABLE.</span></li>
                    <li className="text-[12px]">The reservation fee will be deducted from the total package price. Full payment will be collected upon arrival/pickup by tour guide.</li>
                  </ul>
                </div>

                <div className="text-center space-y-2">
                  <p className="font-bold italic uppercase underline text-[12px]">TOUR ACTIVITIES CANCELLATION:</p>
                  <div className="max-w-sm mx-auto space-y-0.5 text-[9px]">
                    <p className="text-[11px]">• If cancellation is 1 week before the tour - <span className="font-bold">No Refund/ Forfeited</span></p>
                    <p className="text-[11px]">• If cancellation is a month before the tour - <span className="font-bold">50% Refund</span></p>
                  </div>
                </div>

                <p className="text-center font-bold text-red-600 italic mt-6 text-[12px]">
                  Further instructions will be given a day before pickup/tour dates.
                </p>
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
