import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  DollarSign,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { BrandMark } from '../components/BrandMark.tsx';
import {
  BUSINESS_INFO,
  GALLERY_CATEGORIES,
  RESERVATION_STATUSES,
  buildWhatsAppUrl,
} from '../lib/constants.ts';
import type {
  AppointmentSlot,
  EnquiryItem,
  GalleryItem,
  PageRoute,
  PricingItem,
  ReservationItem,
  ServiceItem,
  TestimonialItem,
} from '../types/app.ts';

interface AdminDashboardPageProps {
  onNavigate: (route: PageRoute) => void;
  onDataChanged: () => void;
}

type AdminTab =
  | 'overview'
  | 'reservations'
  | 'schedule'
  | 'services'
  | 'pricing'
  | 'gallery'
  | 'reviews'
  | 'enquiries'
  | 'team';

interface AdminSessionState {
  authenticated: boolean;
  user?: { uid: string; email: string; name: string };
  isAdmin: boolean;
  admin: { id: number; email: string; role: string; displayName: string | null } | null;
  canClaimFirstOwner: boolean;
}

interface OverviewData {
  stats: {
    totalReservations: number;
    todayReservations: number;
    pendingReservations: number;
    confirmedReservations: number;
    inProgressReservations: number;
    completedReservations: number;
    cancelledReservations: number;
    newEnquiries: number;
    totalEnquiries: number;
  };
  istToday: string;
  recentReservations: ReservationItem[];
  recentEnquiries: EnquiryItem[];
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDashboardPage({ onNavigate, onDataChanged }: AdminDashboardPageProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<AdminSessionState | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [busyAuth, setBusyAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Domain states
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [reservationsList, setReservationsList] = useState<ReservationItem[]>([]);
  const [resFilterStatus, setResFilterStatus] = useState('All');
  const [resFilterDate, setResFilterDate] = useState('');
  const [resSearch, setResSearch] = useState('');
  const [selectedReservation, setSelectedReservation] = useState<ReservationItem | null>(null);

  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [dailyMaxCap, setDailyMaxCap] = useState(14);
  const [defaultSlotCap, setDefaultSlotCap] = useState(2);
  const [holidays, setHolidays] = useState<{ id: number; holidayDate: string; reason: string }[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<{ id: number; blockDate: string; slotId: number; reason: string | null }[]>([]);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayReason, setNewHolidayReason] = useState('');
  const [newBlockDate, setNewBlockDate] = useState('');
  const [newBlockSlotId, setNewBlockSlotId] = useState<number>(0);

  const [servicesList, setServicesList] = useState<ServiceItem[]>([]);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcCategory, setNewSvcCategory] = useState('Detailing & Protection');
  const [newSvcShort, setNewSvcShort] = useState('');
  const [newSvcImage, setNewSvcImage] = useState('');

  const [pricingList, setPricingList] = useState<PricingItem[]>([]);
  const [newPriceName, setNewPriceName] = useState('');
  const [newPriceDesc, setNewPriceDesc] = useState('');
  const [newPriceVehicle, setNewPriceVehicle] = useState('Hatchback / Sedan / SUV');
  const [newPriceQuoteBased, setNewPriceQuoteBased] = useState(true);
  const [newPriceLabel, setNewPriceLabel] = useState('CONTACT FOR PRICE');

  const [galleryList, setGalleryList] = useState<GalleryItem[]>([]);
  const [newGalTitle, setNewGalTitle] = useState('');
  const [newGalCat, setNewGalCat] = useState<string>(GALLERY_CATEGORIES[0]);
  const [newGalUrl, setNewGalUrl] = useState('');
  const [newGalBeforeUrl, setNewGalBeforeUrl] = useState('');
  const [newGalAlt, setNewGalAlt] = useState('');
  const [newGalAuthentic, setNewGalAuthentic] = useState(true);

  const [testimonialsList, setTestimonialsList] = useState<TestimonialItem[]>([]);
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');
  const [newRevName, setNewRevName] = useState('');
  const [newRevVehicle, setNewRevVehicle] = useState('');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevQuote, setNewRevQuote] = useState('');

  const [enquiriesList, setEnquiriesList] = useState<EnquiryItem[]>([]);
  const [teamList, setTeamList] = useState<{ id: number; email: string; displayName: string | null; role: string }[]>([]);
  const [newTeamEmail, setNewTeamEmail] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamRole, setNewTeamRole] = useState<'manager' | 'staff'>('manager');

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const checkSession = useCallback(async () => {
    setAuthError(null);
    try {
      const res = await authFetch('/api/admin/session');
      const data = (await res.json()) as AdminSessionState & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to verify admin session');
      setSession(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to verify administrator account.');
      setSession(null);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        checkSession();
      } else {
        setSession(null);
      }
    });
    return () => unsub();
  }, [checkSession]);

  const loadTabData = useCallback(async () => {
    if (!session?.isAdmin) return;
    try {
      if (activeTab === 'overview') {
        const res = await authFetch('/api/admin/overview');
        if (res.ok) setOverview(await res.json());
      } else if (activeTab === 'reservations') {
        const qs = new URLSearchParams();
        if (resFilterStatus !== 'All') qs.set('status', resFilterStatus);
        if (resFilterDate) qs.set('date', resFilterDate);
        if (resSearch.trim()) qs.set('search', resSearch.trim());
        const res = await authFetch(`/api/admin/reservations?${qs.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setReservationsList(data.reservations);
        }
      } else if (activeTab === 'schedule') {
        const res = await authFetch('/api/admin/schedule');
        if (res.ok) {
          const data = await res.json();
          setSlots(data.slots);
          if (data.slots[0] && !newBlockSlotId) setNewBlockSlotId(data.slots[0].id);
          if (data.capacity) {
            setDailyMaxCap(data.capacity.dailyMaxCapacity);
            setDefaultSlotCap(data.capacity.defaultSlotCapacity);
          }
          setHolidays(data.holidays);
          setBlockedSlots(data.blockedSlots);
        }
      } else if (activeTab === 'services') {
        const res = await authFetch('/api/admin/services');
        if (res.ok) setServicesList((await res.json()).services);
      } else if (activeTab === 'pricing') {
        const res = await authFetch('/api/admin/pricing');
        if (res.ok) setPricingList((await res.json()).pricing);
      } else if (activeTab === 'gallery') {
        const res = await authFetch('/api/admin/gallery');
        if (res.ok) setGalleryList((await res.json()).gallery);
      } else if (activeTab === 'reviews') {
        const [revRes, setRes] = await Promise.all([
          authFetch('/api/admin/testimonials'),
          authFetch('/api/admin/settings'),
        ]);
        if (revRes.ok) setTestimonialsList((await revRes.json()).testimonials);
        if (setRes.ok) setGoogleReviewUrl((await setRes.json()).settings?.google_review_url ?? '');
      } else if (activeTab === 'enquiries') {
        const res = await authFetch('/api/admin/enquiries');
        if (res.ok) setEnquiriesList((await res.json()).enquiries);
      } else if (activeTab === 'team') {
        const res = await authFetch('/api/admin/team');
        if (res.ok) setTeamList((await res.json()).team);
      }
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to load admin data');
    }
  }, [session?.isAdmin, activeTab, resFilterStatus, resFilterDate, resSearch, newBlockSlotId]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const handleGoogleSignIn = async () => {
    setBusyAuth(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.');
    } finally {
      setBusyAuth(false);
    }
  };

  const handleClaimOwner = async () => {
    setBusyAuth(true);
    setAuthError(null);
    try {
      const res = await authFetch('/api/admin/claim', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not claim owner access.');
      await checkSession();
      notify('ok', 'Owner dashboard access activated.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to claim owner access.');
    } finally {
      setBusyAuth(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setSession(null);
  };

  // Auth Gate Render
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#08090B] text-white flex items-center justify-center">
        <p className="text-sm text-[#B9BDC5]">Verifying administrator session...</p>
      </div>
    );
  }

  if (!firebaseUser || !session?.isAdmin) {
    return (
      <div className="min-h-screen bg-[#08090B] text-white flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md p-8 rounded-xl bg-[#101114] border border-[#D4AF37]/30 space-y-6">
          <div className="flex items-center gap-3">
            <BrandMark className="w-9 h-9" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">Private Portal</p>
              <h1 className="font-serif text-2xl font-semibold text-white">Administrator Access</h1>
            </div>
          </div>

          <p className="text-sm text-[#B9BDC5] leading-relaxed">
            Sign in with your authorised Google account to manage reservations, appointment capacity, services, pricing, gallery photography, and customer enquiries for {BUSINESS_INFO.name}.
          </p>

          {authError && (
            <div className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
              {authError}
            </div>
          )}

          {!firebaseUser ? (
            <button
              type="button"
              disabled={busyAuth}
              onClick={handleGoogleSignIn}
              className="w-full py-3.5 px-5 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold tracking-wide transition-colors min-h-[46px] cursor-pointer"
            >
              {busyAuth ? 'Signing in...' : 'Sign in with Google'}
            </button>
          ) : session?.canClaimFirstOwner ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#08090B] border border-[#D4AF37]/30 text-xs text-[#B9BDC5] space-y-1">
                <p className="text-white font-medium">Signed in as: {firebaseUser.email}</p>
                <p>No owner account has been claimed yet for this workshop database.</p>
              </div>
              <button
                type="button"
                disabled={busyAuth}
                onClick={handleClaimOwner}
                className="w-full py-3.5 px-5 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold min-h-[46px] cursor-pointer"
              >
                {busyAuth ? 'Activating...' : 'Claim Owner Dashboard Access'}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full py-2.5 px-4 rounded-lg border border-white/15 text-xs text-[#B9BDC5] hover:text-white cursor-pointer"
              >
                Switch Google Account
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200 space-y-1">
                <p className="font-semibold">Access Restricted</p>
                <p>
                  The account <span className="font-mono">{firebaseUser.email}</span> is not registered as an administrator.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full py-3 px-4 rounded-lg border border-white/20 text-sm text-white hover:border-[#D4AF37] cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}

          <div className="pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 text-xs text-[#B9BDC5] hover:text-[#E6C77A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to Public Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Mutation handlers
  const updateReservationStatus = async (id: number, status: string, adminNotes?: string) => {
    const res = await authFetch(`/api/admin/reservations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes }),
    });
    if (res.ok) {
      notify('ok', `Reservation updated to ${status}.`);
      loadTabData();
      if (selectedReservation?.id === id) {
        const data = await res.json();
        setSelectedReservation(data.reservation);
      }
    } else {
      notify('err', 'Failed to update reservation status.');
    }
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setter(dataUrl);
      notify('ok', 'Photograph prepared for upload.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Image upload failed');
    }
  };

  const handleAddService = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/services', {
      method: 'POST',
      body: JSON.stringify({
        name: newSvcName,
        category: newSvcCategory,
        shortDescription: newSvcShort,
        fullDescription: newSvcShort,
        imageUrl: newSvcImage || null,
        isStockImage: false,
        isActive: true,
      }),
    });
    if (res.ok) {
      setNewSvcName('');
      setNewSvcShort('');
      setNewSvcImage('');
      notify('ok', 'Service added and published.');
      loadTabData();
      onDataChanged();
    } else {
      const d = await res.json().catch(() => ({}));
      notify('err', d.error || 'Could not add service.');
    }
  };

  const handleToggleService = async (svc: ServiceItem, field: 'isActive' | 'isFeatured') => {
    const res = await authFetch(`/api/admin/services/${svc.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ [field]: !svc[field] }),
    });
    if (res.ok) {
      loadTabData();
      onDataChanged();
    }
  };

  const handleDeleteService = async (id: number) => {
    const res = await authFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Service removed.');
      loadTabData();
      onDataChanged();
    }
  };

  const handleAddPricing = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/pricing', {
      method: 'POST',
      body: JSON.stringify({
        serviceName: newPriceName,
        shortDescription: newPriceDesc,
        vehicleCategory: newPriceVehicle,
        isQuotationBased: newPriceQuoteBased,
        priceLabel: newPriceQuoteBased ? 'CONTACT FOR PRICE' : newPriceLabel,
      }),
    });
    if (res.ok) {
      setNewPriceName('');
      setNewPriceDesc('');
      setNewPriceLabel('CONTACT FOR PRICE');
      notify('ok', 'Pricing entry saved.');
      loadTabData();
      onDataChanged();
    } else {
      notify('err', 'Failed to add pricing entry.');
    }
  };

  const handleUpdatePricing = async (item: PricingItem, priceLabel: string, isQuotationBased: boolean) => {
    const res = await authFetch(`/api/admin/pricing/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        priceLabel: isQuotationBased ? 'CONTACT FOR PRICE' : priceLabel,
        isQuotationBased,
      }),
    });
    if (res.ok) {
      notify('ok', `Updated price for ${item.serviceName}.`);
      loadTabData();
      onDataChanged();
    }
  };

  const handleAddGallery = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/gallery', {
      method: 'POST',
      body: JSON.stringify({
        title: newGalTitle,
        category: newGalCat,
        imageUrl: newGalUrl,
        beforeImageUrl: newGalBeforeUrl || null,
        altText: newGalAlt || newGalTitle,
        isAuthenticWork: newGalAuthentic,
      }),
    });
    if (res.ok) {
      setNewGalTitle('');
      setNewGalUrl('');
      setNewGalBeforeUrl('');
      setNewGalAlt('');
      notify('ok', 'Gallery photograph added.');
      loadTabData();
      onDataChanged();
    } else {
      const d = await res.json().catch(() => ({}));
      notify('err', d.error || 'Could not add gallery item.');
    }
  };

  const navTabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'reservations', label: 'Reservations', icon: Calendar },
    { id: 'schedule', label: 'Capacity & Hours', icon: Clock },
    { id: 'services', label: 'Services', icon: Wrench },
    { id: 'pricing', label: 'Price List', icon: DollarSign },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
    { id: 'reviews', label: 'Reviews & Settings', icon: Settings },
    { id: 'enquiries', label: 'Enquiries & Quotes', icon: MessageSquare },
    { id: 'team', label: 'Admin Roles', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#08090B] text-white flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#101114] border-b lg:border-b-0 lg:border-r border-[#D4AF37]/20 flex flex-col shrink-0">
        <div className="p-5 border-b border-white/10 flex items-center justify-between lg:block space-y-0 lg:space-y-2">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-8 h-8" />
            <span className="font-serif text-base font-semibold text-white">XYZ Admin</span>
          </div>
          <p className="hidden lg:block text-xs text-[#B9BDC5] truncate">
            {session.admin?.email} · <span className="text-[#E6C77A] uppercase">{session.admin?.role}</span>
          </p>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto" aria-label="Admin Navigation">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#08090B] font-semibold'
                    : 'text-[#B9BDC5] hover:bg-[#1B1D21] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:flex mt-auto p-4 border-t border-white/10 flex-col gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full py-2.5 px-3 rounded-lg border border-white/15 hover:border-[#D4AF37]/40 text-xs text-[#B9BDC5] hover:text-white flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View Public Website</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2.5 px-3 rounded-lg bg-[#1B1D21] hover:bg-rose-950/50 text-xs text-rose-300 flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#D4AF37]">
              XYZ Automobile Service Centre
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              {navTabs.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-3 py-2 rounded-lg border border-white/15 text-xs text-white"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-2 rounded-lg bg-[#1B1D21] text-xs text-rose-300"
            >
              Logout
            </button>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className={`p-3.5 rounded-lg border text-sm ${
              toast.type === 'ok'
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && overview && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Reservations', val: overview.stats.totalReservations },
                { label: "Today's Bookings", val: overview.stats.todayReservations },
                { label: 'Pending Review', val: overview.stats.pendingReservations },
                { label: 'Confirmed', val: overview.stats.confirmedReservations },
                { label: 'In Progress', val: overview.stats.inProgressReservations },
                { label: 'Completed', val: overview.stats.completedReservations },
                { label: 'Cancelled', val: overview.stats.cancelledReservations },
                { label: 'New Enquiries', val: overview.stats.newEnquiries },
              ].map((stat) => (
                <div key={stat.label} className="p-5 rounded-xl bg-[#101114] border border-white/10 space-y-1">
                  <p className="text-xs text-[#B9BDC5]">{stat.label}</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#E6C77A]">{stat.val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl bg-[#101114] border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl text-white">Recent Reservations</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reservations')}
                    className="text-xs text-[#E6C77A] hover:underline cursor-pointer"
                  >
                    Manage All
                  </button>
                </div>
                {overview.recentReservations.length === 0 ? (
                  <p className="text-sm text-[#B9BDC5]">No reservations submitted yet.</p>
                ) : (
                  <div className="divide-y divide-white/10 text-sm">
                    {overview.recentReservations.map((r) => (
                      <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs text-[#E6C77A]">{r.bookingToken}</p>
                          <p className="text-white font-medium">
                            {r.customerName} · {r.vehicleBrandModel}
                          </p>
                          <p className="text-xs text-[#B9BDC5]">
                            {r.bookingDate} · {r.timeSlotLabel}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-white">{r.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-6 rounded-xl bg-[#101114] border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl text-white">Recent Enquiries &amp; Quotes</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('enquiries')}
                    className="text-xs text-[#E6C77A] hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>
                {overview.recentEnquiries.length === 0 ? (
                  <p className="text-sm text-[#B9BDC5]">No customer enquiries yet.</p>
                ) : (
                  <div className="divide-y divide-white/10 text-sm">
                    {overview.recentEnquiries.map((eq) => (
                      <div key={eq.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs text-[#E6C77A]">{eq.referenceCode}</p>
                          <p className="text-white font-medium">
                            {eq.customerName} · {eq.vehicleModel}
                          </p>
                          <p className="text-xs text-[#B9BDC5]">{eq.requiredService}</p>
                        </div>
                        <span className="text-xs font-semibold text-white">{eq.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RESERVATIONS */}
        {activeTab === 'reservations' && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-[#101114] border border-white/10 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#B9BDC5] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={resSearch}
                  onChange={(e) => setResSearch(e.target.value)}
                  placeholder="Search token (AUTO-...), mobile, name, reg no..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white outline-none focus:border-[#D4AF37]"
                />
              </div>

              <select
                value={resFilterStatus}
                onChange={(e) => setResFilterStatus(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white outline-none"
              >
                <option value="All">All Statuses</option>
                {RESERVATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={resFilterDate}
                onChange={(e) => setResFilterDate(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#08090B] border border-white/15 text-sm font-mono text-white outline-none"
              />
              {resFilterDate && (
                <button
                  type="button"
                  onClick={() => setResFilterDate('')}
                  className="text-xs text-[#E6C77A] hover:underline cursor-pointer"
                >
                  Clear date
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#101114]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-[#B9BDC5] bg-[#08090B]/60">
                  <tr>
                    <th className="py-3.5 px-4">Token</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Vehicle</th>
                    <th className="py-3.5 px-4">Service</th>
                    <th className="py-3.5 px-4">Date &amp; Slot</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {reservationsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#B9BDC5]">
                        No matching reservations found.
                      </td>
                    </tr>
                  ) : (
                    reservationsList.map((r) => (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#E6C77A] font-semibold">
                          {r.bookingToken}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-white">{r.customerName}</div>
                          <div className="font-mono tabular-nums text-xs text-[#B9BDC5]">{r.mobileNumber}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-white">{r.vehicleBrandModel}</div>
                          <div className="font-mono text-xs text-[#B9BDC5]">{r.registrationNumber}</div>
                        </td>
                        <td className="py-3.5 px-4 text-[#B9BDC5]">{r.serviceName}</td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                          <div className="text-white">{r.bookingDate}</div>
                          <div className="text-[#B9BDC5]">{r.timeSlotLabel}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Status for ${r.bookingToken}`}
                            value={r.status}
                            onChange={(e) => updateReservationStatus(r.id, e.target.value)}
                            className="px-2.5 py-1.5 rounded bg-[#08090B] border border-white/20 text-xs text-white"
                          >
                            {RESERVATION_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          {r.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateReservationStatus(r.id, 'Confirmed')}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => updateReservationStatus(r.id, 'Cancelled')}
                                className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-600 text-white text-xs font-medium cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedReservation(r)}
                            className="px-2.5 py-1 rounded border border-white/15 text-xs text-[#E6C77A] hover:border-[#D4AF37] cursor-pointer"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {selectedReservation && (
              <div className="fixed inset-0 z-50 bg-[#08090B]/85 flex items-center justify-center p-4">
                <div className="w-full max-w-lg p-6 rounded-xl bg-[#101114] border border-[#D4AF37]/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-xl text-white">
                      Booking {selectedReservation.bookingToken}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedReservation(null)}
                      className="text-[#B9BDC5] hover:text-white cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="space-y-2 text-sm text-[#B9BDC5]">
                    <p><strong className="text-white">Customer:</strong> {selectedReservation.customerName} ({selectedReservation.mobileNumber})</p>
                    <p><strong className="text-white">Vehicle:</strong> {selectedReservation.vehicleBrandModel} · {selectedReservation.vehicleType} · {selectedReservation.registrationNumber}</p>
                    <p><strong className="text-white">Service:</strong> {selectedReservation.serviceName}</p>
                    <p><strong className="text-white">Schedule:</strong> {selectedReservation.bookingDate} · {selectedReservation.timeSlotLabel}</p>
                    <p><strong className="text-white">Instructions:</strong> {selectedReservation.additionalInstructions || 'None'}</p>
                    <p><strong className="text-white">Status:</strong> {selectedReservation.status}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SCHEDULE & CAPACITY */}
        {activeTab === 'schedule' && (
          <div className="space-y-8">
            <div className="p-6 rounded-xl bg-[#101114] border border-[#D4AF37]/25 space-y-4">
              <h2 className="font-serif text-xl text-white">Daily Workshop Capacity</h2>
              <p className="text-xs text-[#B9BDC5]">
                Friday remains automatically CLOSED across the reservation system. Set daily bay limits to prevent overbooking.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs text-[#B9BDC5] mb-1">Daily Max Vehicles</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={dailyMaxCap}
                    onChange={(e) => setDailyMaxCap(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-white font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B9BDC5] mb-1">Default Vehicles Per Slot</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={defaultSlotCap}
                    onChange={(e) => setDefaultSlotCap(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-white font-mono text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await authFetch('/api/admin/capacity', {
                      method: 'PUT',
                      body: JSON.stringify({ dailyMaxCapacity: dailyMaxCap, defaultSlotCapacity: defaultSlotCap }),
                    });
                    if (res.ok) notify('ok', 'Workshop capacity updated.');
                  }}
                  className="py-2.5 px-5 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold cursor-pointer"
                >
                  Save Capacity
                </button>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#101114] border border-white/10 space-y-4">
              <h2 className="font-serif text-xl text-white">Time Slots (8:00 AM – 9:30 PM)</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {slots.map((slot) => (
                  <div key={slot.id} className="p-4 rounded-lg bg-[#08090B] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-white font-semibold">{slot.slotLabel}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/slots/${slot.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ isActive: !slot.isActive }),
                          });
                          loadTabData();
                        }}
                        className={`text-xs font-semibold cursor-pointer ${
                          slot.isActive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {slot.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#B9BDC5]">
                      <span>Slot Capacity:</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        defaultValue={slot.maxCapacity}
                        onBlur={async (e) => {
                          const val = Number(e.target.value);
                          if (val !== slot.maxCapacity) {
                            await authFetch(`/api/admin/slots/${slot.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ maxCapacity: val }),
                            });
                            notify('ok', `Updated ${slot.slotLabel} capacity.`);
                          }
                        }}
                        className="w-16 px-2 py-1 rounded bg-[#101114] border border-white/15 font-mono text-white text-right"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Business Holidays */}
              <div className="p-6 rounded-xl bg-[#101114] border border-white/10 space-y-4">
                <h2 className="font-serif text-xl text-white">Business Holidays</h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={newHolidayDate}
                    onChange={(e) => setNewHolidayDate(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#08090B] border border-white/15 text-sm font-mono text-white"
                  />
                  <input
                    type="text"
                    value={newHolidayReason}
                    onChange={(e) => setNewHolidayReason(e.target.value)}
                    placeholder="Reason (e.g. Festival Holiday)"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newHolidayDate || !newHolidayReason) return;
                      const res = await authFetch('/api/admin/holidays', {
                        method: 'POST',
                        body: JSON.stringify({ holidayDate: newHolidayDate, reason: newHolidayReason }),
                      });
                      if (res.ok) {
                        setNewHolidayDate('');
                        setNewHolidayReason('');
                        loadTabData();
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#08090B] text-xs font-semibold cursor-pointer"
                  >
                    Add Holiday
                  </button>
                </div>
                <div className="divide-y divide-white/10 text-sm">
                  {holidays.map((h) => (
                    <div key={h.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-mono text-xs text-[#E6C77A]">{h.holidayDate}</span>
                        <span className="ml-3 text-white">{h.reason}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/holidays/${h.id}`, { method: 'DELETE' });
                          loadTabData();
                        }}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        aria-label="Remove holiday"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Block Specific Slots */}
              <div className="p-6 rounded-xl bg-[#101114] border border-white/10 space-y-4">
                <h2 className="font-serif text-xl text-white">Block Specific Date Slot</h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={newBlockDate}
                    onChange={(e) => setNewBlockDate(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#08090B] border border-white/15 text-sm font-mono text-white"
                  />
                  <select
                    value={newBlockSlotId}
                    onChange={(e) => setNewBlockSlotId(Number(e.target.value))}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                  >
                    {slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.slotLabel}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newBlockDate || !newBlockSlotId) return;
                      const res = await authFetch('/api/admin/blocked-slots', {
                        method: 'POST',
                        body: JSON.stringify({ blockDate: newBlockDate, slotId: newBlockSlotId }),
                      });
                      if (res.ok) {
                        setNewBlockDate('');
                        loadTabData();
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#08090B] text-xs font-semibold cursor-pointer"
                  >
                    Block Slot
                  </button>
                </div>
                <div className="divide-y divide-white/10 text-sm">
                  {blockedSlots.map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-mono text-xs text-[#E6C77A]">{b.blockDate}</span>
                        <span className="ml-3 text-white">
                          {slots.find((s) => s.id === b.slotId)?.slotLabel ?? `Slot #${b.slotId}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/blocked-slots/${b.id}`, { method: 'DELETE' });
                          loadTabData();
                        }}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SERVICES */}
        {activeTab === 'services' && (
          <div className="space-y-8">
            <form onSubmit={handleAddService} className="p-6 rounded-xl bg-[#101114] border border-[#D4AF37]/25 space-y-4">
              <h2 className="font-serif text-xl text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#D4AF37]" />
                <span>Add New Service</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={newSvcName}
                  onChange={(e) => setNewSvcName(e.target.value)}
                  placeholder="Service name (e.g. Ceramic Coating)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  required
                  value={newSvcCategory}
                  onChange={(e) => setNewSvcCategory(e.target.value)}
                  placeholder="Category"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
              </div>
              <textarea
                rows={2}
                required
                value={newSvcShort}
                onChange={(e) => setNewSvcShort(e.target.value)}
                placeholder="Professional description..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
              />
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={newSvcImage}
                  onChange={(e) => setNewSvcImage(e.target.value)}
                  placeholder="Optional photograph URL or upload from device"
                  className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <label className="px-4 py-2.5 rounded-lg border border-white/20 text-xs text-white cursor-pointer hover:border-[#D4AF37]">
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadFile(e, setNewSvcImage)}
                  />
                </label>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-xs font-semibold uppercase cursor-pointer"
                >
                  Save Service
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {servicesList.map((svc) => (
                <div
                  key={svc.id}
                  className="p-5 rounded-xl bg-[#101114] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2 text-xs text-[#E6C77A]">
                      <span>{svc.category}</span>
                      <span>·</span>
                      <span>{svc.isActive ? 'Visible on site' : 'Inactive / Hidden'}</span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-white">{svc.name}</h3>
                    <p className="text-xs text-[#B9BDC5]">{svc.shortDescription}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleService(svc, 'isActive')}
                      className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                        svc.isActive ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30' : 'bg-[#1B1D21] text-[#B9BDC5]'
                      }`}
                    >
                      {svc.isActive ? 'Active' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleService(svc, 'isFeatured')}
                      className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                        svc.isFeatured ? 'bg-[#D4AF37]/20 text-[#E6C77A] border border-[#D4AF37]/40' : 'bg-[#1B1D21] text-[#B9BDC5]'
                      }`}
                    >
                      {svc.isFeatured ? 'Featured' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteService(svc.id)}
                      className="p-2 rounded text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                      aria-label={`Delete ${svc.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: PRICING */}
        {activeTab === 'pricing' && (
          <div className="space-y-8">
            <form onSubmit={handleAddPricing} className="p-6 rounded-xl bg-[#101114] border border-[#D4AF37]/25 space-y-4">
              <h2 className="font-serif text-xl text-white">Add Price Entry</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={newPriceName}
                  onChange={(e) => setNewPriceName(e.target.value)}
                  placeholder="Service name"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={newPriceVehicle}
                  onChange={(e) => setNewPriceVehicle(e.target.value)}
                  placeholder="Vehicle category"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  disabled={newPriceQuoteBased}
                  value={newPriceQuoteBased ? 'CONTACT FOR PRICE' : newPriceLabel}
                  onChange={(e) => setNewPriceLabel(e.target.value)}
                  placeholder="Price (e.g. ₹799)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm font-mono text-white disabled:opacity-50"
                />
              </div>
              <input
                type="text"
                required
                value={newPriceDesc}
                onChange={(e) => setNewPriceDesc(e.target.value)}
                placeholder="Short description"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
              />
              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-xs text-[#B9BDC5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPriceQuoteBased}
                    onChange={(e) => setNewPriceQuoteBased(e.target.checked)}
                    className="accent-[#D4AF37]"
                  />
                  <span>Quotation-based (&ldquo;CONTACT FOR PRICE&rdquo;)</span>
                </label>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#08090B] text-xs font-semibold uppercase cursor-pointer"
                >
                  Add Pricing Entry
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {pricingList.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-xl bg-[#101114] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <h3 className="font-serif text-lg text-white">{item.serviceName}</h3>
                    <p className="text-xs text-[#B9BDC5]">{item.shortDescription}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      defaultValue={item.priceLabel}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val && val !== item.priceLabel) {
                          handleUpdatePricing(item, val, val.toUpperCase() === 'CONTACT FOR PRICE');
                        }
                      }}
                      className="w-44 px-3 py-1.5 rounded bg-[#08090B] border border-white/20 text-xs font-mono text-[#E6C77A]"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdatePricing(item, 'CONTACT FOR PRICE', true)}
                      className="px-3 py-1.5 rounded border border-white/15 text-xs text-[#B9BDC5] hover:text-white cursor-pointer"
                    >
                      Set Contact For Price
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/pricing/${item.id}`, { method: 'DELETE' });
                        loadTabData();
                        onDataChanged();
                      }}
                      className="p-2 text-rose-400 hover:bg-rose-950/40 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: GALLERY */}
        {activeTab === 'gallery' && (
          <div className="space-y-8">
            <form onSubmit={handleAddGallery} className="p-6 rounded-xl bg-[#101114] border border-[#D4AF37]/25 space-y-4">
              <h2 className="font-serif text-xl text-white">Upload Genuine Workshop Photograph</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={newGalTitle}
                  onChange={(e) => setNewGalTitle(e.target.value)}
                  placeholder="Title (e.g. Sedan Ceramic Gloss Finish)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <select
                  value={newGalCat}
                  onChange={(e) => setNewGalCat(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                >
                  {GALLERY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  required
                  value={newGalUrl}
                  onChange={(e) => setNewGalUrl(e.target.value)}
                  placeholder="Photograph URL or upload from device"
                  className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <label className="px-4 py-2.5 rounded-lg border border-white/20 text-xs text-white cursor-pointer hover:border-[#D4AF37]">
                  Choose Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadFile(e, setNewGalUrl)}
                  />
                </label>
              </div>

              {newGalCat === 'Before-and-After Comparisons' && (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    required
                    value={newGalBeforeUrl}
                    onChange={(e) => setNewGalBeforeUrl(e.target.value)}
                    placeholder="Genuine BEFORE photograph of the same vehicle"
                    className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                  />
                  <label className="px-4 py-2.5 rounded-lg border border-white/20 text-xs text-white cursor-pointer">
                    Choose Before Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadFile(e, setNewGalBeforeUrl)}
                    />
                  </label>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-xs text-[#B9BDC5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newGalAuthentic}
                    onChange={(e) => setNewGalAuthentic(e.target.checked)}
                    className="accent-[#D4AF37]"
                  />
                  <span>Genuine XYZ Automobile Service Centre vehicle work</span>
                </label>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#08090B] text-xs font-semibold uppercase cursor-pointer"
                >
                  Publish to Gallery
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {galleryList.map((item) => (
                <div key={item.id} className="rounded-xl bg-[#101114] border border-white/10 overflow-hidden">
                  <img src={item.imageUrl} alt={item.altText} className="w-full h-44 object-cover" />
                  <div className="p-4 space-y-2">
                    <p className="text-xs text-[#E6C77A]">{item.category}</p>
                    <h3 className="font-serif text-base text-white">{item.title}</h3>
                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                      <span className="text-[#B9BDC5]">
                        {item.isAuthenticWork ? 'Genuine Work' : 'Illustrative'}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/gallery/${item.id}`, { method: 'DELETE' });
                          loadTabData();
                          onDataChanged();
                        }}
                        className="text-rose-400 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: REVIEWS & GOOGLE SETTINGS */}
        {activeTab === 'reviews' && (
          <div className="space-y-8">
            <div className="p-6 rounded-xl bg-[#101114] border border-[#D4AF37]/25 space-y-4">
              <h2 className="font-serif text-xl text-white">Verified Google Review URL</h2>
              <p className="text-xs text-[#B9BDC5]">
                Enter your official Google Business Profile review URL. Until set, the public Google Reviews button remains unlinked.
              </p>
              <div className="flex flex-wrap gap-3">
                <input
                  type="url"
                  value={googleReviewUrl}
                  onChange={(e) => setGoogleReviewUrl(e.target.value)}
                  placeholder="https://g.page/r/..."
                  className="flex-1 min-w-[240px] px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await authFetch('/api/admin/settings', {
                      method: 'PUT',
                      body: JSON.stringify({ google_review_url: googleReviewUrl }),
                    });
                    if (res.ok) {
                      notify('ok', 'Google Review URL updated.');
                      onDataChanged();
                    } else {
                      notify('err', 'Please enter a valid https:// URL.');
                    }
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#08090B] text-xs font-semibold uppercase cursor-pointer"
                >
                  Save URL
                </button>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await authFetch('/api/admin/testimonials', {
                  method: 'POST',
                  body: JSON.stringify({
                    customerName: newRevName,
                    vehicleInfo: newRevVehicle,
                    rating: newRevRating,
                    quote: newRevQuote,
                  }),
                });
                if (res.ok) {
                  setNewRevName('');
                  setNewRevVehicle('');
                  setNewRevQuote('');
                  notify('ok', 'Genuine customer testimonial published.');
                  loadTabData();
                  onDataChanged();
                }
              }}
              className="p-6 rounded-xl bg-[#101114] border border-white/10 space-y-4"
            >
              <h2 className="font-serif text-xl text-white">Publish Genuine Customer Testimonial</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={newRevName}
                  onChange={(e) => setNewRevName(e.target.value)}
                  placeholder="Customer full name"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <input
                  type="text"
                  value={newRevVehicle}
                  onChange={(e) => setNewRevVehicle(e.target.value)}
                  placeholder="Vehicle (optional)"
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                />
                <select
                  value={newRevRating}
                  onChange={(e) => setNewRevRating(Number(e.target.value))}
                  className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={newRevQuote}
                onChange={(e) => setNewRevQuote(e.target.value)}
                placeholder="Customer's verified review quote..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#08090B] text-xs font-semibold uppercase cursor-pointer"
              >
                Add Testimonial
              </button>
            </form>

            <div className="space-y-3">
              {testimonialsList.map((t) => (
                <div key={t.id} className="p-4 rounded-xl bg-[#101114] border border-white/10 flex justify-between gap-4">
                  <div>
                    <p className="text-white font-medium">{t.customerName} ({t.rating}/5)</p>
                    <p className="text-xs text-[#B9BDC5] mt-1">&ldquo;{t.quote}&rdquo;</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await authFetch(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' });
                      loadTabData();
                      onDataChanged();
                    }}
                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: ENQUIRIES & QUOTES */}
        {activeTab === 'enquiries' && (
          <div className="space-y-4">
            {enquiriesList.length === 0 ? (
              <div className="p-10 rounded-xl bg-[#101114] border border-white/10 text-center text-[#B9BDC5]">
                No quote or contact enquiries recorded yet.
              </div>
            ) : (
              enquiriesList.map((eq) => (
                <div
                  key={eq.id}
                  className="p-6 rounded-xl bg-[#101114] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-[#E6C77A] font-semibold">{eq.referenceCode}</span>
                      <span className="text-[#B9BDC5]">·</span>
                      <span className="uppercase tracking-wider text-white">
                        {eq.enquiryType === 'quote' ? 'Quote Request' : 'Contact Enquiry'}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl text-white">
                      {eq.customerName} — {eq.vehicleModel}
                    </h3>
                    <p className="text-sm text-[#B9BDC5]">
                      Service: <span className="text-white">{eq.requiredService}</span> · Phone:{' '}
                      <span className="font-mono text-white">{eq.phone}</span>
                      {eq.email ? ` · ${eq.email}` : ''}
                    </p>
                    {eq.additionalRequirements && (
                      <p className="text-xs text-[#B9BDC5]/80">{eq.additionalRequirements}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <select
                      value={eq.status}
                      onChange={async (e) => {
                        await authFetch(`/api/admin/enquiries/${eq.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        loadTabData();
                      }}
                      className="px-3 py-2 rounded bg-[#08090B] border border-white/20 text-xs text-white"
                    >
                      {['New', 'Contacted', 'Quoted', 'Closed'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <a
                      href={buildWhatsAppUrl(
                        `Hello ${eq.customerName}, regarding your ${eq.enquiryType} (${eq.referenceCode}) for ${eq.vehicleModel} at ${BUSINESS_INFO.name}:`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded bg-[#D4AF37] text-[#08090B] text-xs font-semibold"
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 9: TEAM ROLES */}
        {activeTab === 'team' && (
          <div className="space-y-6">
            {session.admin?.role === 'owner' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authFetch('/api/admin/team', {
                    method: 'POST',
                    body: JSON.stringify({ email: newTeamEmail, displayName: newTeamName, role: newTeamRole }),
                  });
                  if (res.ok) {
                    setNewTeamEmail('');
                    setNewTeamName('');
                    notify('ok', 'Team member authorised.');
                    loadTabData();
                  } else {
                    const d = await res.json().catch(() => ({}));
                    notify('err', d.error || 'Could not add team member.');
                  }
                }}
                className="p-6 rounded-xl bg-[#101114] border border-[#D4AF37]/25 space-y-4"
              >
                <h2 className="font-serif text-xl text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#D4AF37]" />
                  <span>Authorise Staff / Manager Google Account</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="email"
                    required
                    value={newTeamEmail}
                    onChange={(e) => setNewTeamEmail(e.target.value)}
                    placeholder="Google email address"
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="Name"
                    className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                  />
                  <select
                    value={newTeamRole}
                    onChange={(e) => setNewTeamRole(e.target.value as 'manager' | 'staff')}
                    className="px-3.5 py-2.5 rounded-lg bg-[#08090B] border border-white/15 text-sm text-white"
                  >
                    <option value="manager">Manager</option>
                    <option value="staff">Staff</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#08090B] text-xs font-semibold uppercase cursor-pointer"
                >
                  Add Team Account
                </button>
              </form>
            )}

            <div className="p-6 rounded-xl bg-[#101114] border border-white/10 divide-y divide-white/10">
              {teamList.map((member) => (
                <div key={member.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{member.displayName || member.email}</p>
                    <p className="text-xs text-[#B9BDC5]">
                      {member.email} · <span className="uppercase text-[#E6C77A]">{member.role}</span>
                    </p>
                  </div>
                  {session.admin?.role === 'owner' && member.role !== 'owner' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/team/${member.id}`, { method: 'DELETE' });
                        loadTabData();
                      }}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Check className="w-4 h-4 hidden" />
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
