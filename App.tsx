import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { FloatingWhatsApp } from './components/FloatingWhatsApp.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { QuoteModal } from './components/QuoteModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { PriceListPage } from './pages/PriceListPage.tsx';
import { GalleryPage } from './pages/GalleryPage.tsx';
import { ReviewsContactPage } from './pages/ReviewsContactPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { fetchPublicBootstrap } from './lib/api.ts';
import { DEFAULT_PUBLIC_DATA } from './lib/defaults.ts';
import type { PageRoute, PublicBootstrapData, ServiceItem } from './types/app.ts';

const PAGE_SEO: Record<PageRoute, { title: string; description: string }> = {
  '/': {
    title: 'XYZ Automobile Service Centre | Car Wash & Detailing in Chikkamagaluru',
    description:
      'Premium car wash, interior deep cleaning, car polishing, and online service reservations at XYZ Automobile Service Centre, KHB 4th Phase, Chikkamagaluru.',
  },
  '/services': {
    title: 'Car Wash & Detailing Services in Chikkamagaluru | XYZ Automobile Service Centre',
    description:
      'Explore exterior car wash, interior cleaning, complete car detailing, car polishing, paint protection, and engine care in Chikkamagaluru.',
  },
  '/price-list': {
    title: 'Car Care Price List & Free Quotes | XYZ Automobile Service Centre',
    description:
      'View transparent vehicle care categories and request a free service quotation from XYZ Automobile Service Centre in Chikkamagaluru.',
  },
  '/gallery': {
    title: 'Detailing & Car Wash Gallery | XYZ Automobile Service Centre Chikkamagaluru',
    description:
      'Browse car washing, interior cleaning, exterior detailing, and polishing photography from XYZ Automobile Service Centre.',
  },
  '/reviews-contact': {
    title: 'Reviews & Contact | XYZ Automobile Service Centre Chikkamagaluru',
    description:
      'Contact XYZ Automobile Service Centre at KHB 4th Phase, Chikkamagaluru. Call +91 9490000000, get Google Maps directions, or send an enquiry.',
  },
  '/admin': {
    title: 'Administrator Portal | XYZ Automobile Service Centre',
    description: 'Private management portal for XYZ Automobile Service Centre.',
  },
};

function parseRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (
    clean === '/' ||
    clean === '/services' ||
    clean === '/price-list' ||
    clean === '/gallery' ||
    clean === '/reviews-contact' ||
    clean === '/admin'
  ) {
    return clean;
  }
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() => parseRoute(window.location.pathname));
  const [data, setData] = useState<PublicBootstrapData>(DEFAULT_PUBLIC_DATA);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingInitialService, setBookingInitialService] = useState<ServiceItem | null>(null);

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteInitialService, setQuoteInitialService] = useState<string | undefined>(undefined);

  const loadBootstrap = useCallback(async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const payload = await fetchPublicBootstrap();
        setData(payload);
        return;
      } catch {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 2500));
        }
      }
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const seo = PAGE_SEO[route];
    document.title = seo.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', seo.description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', seo.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', seo.description);
  }, [route]);

  const navigate = useCallback(
    (nextRoute: PageRoute) => {
      if (nextRoute !== route) {
        window.history.pushState({}, '', nextRoute);
        setRoute(nextRoute);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [route],
  );

  const openBooking = useCallback((service?: ServiceItem) => {
    setBookingInitialService(service ?? null);
    setBookingOpen(true);
  }, []);

  const openQuote = useCallback((serviceName?: string) => {
    setQuoteInitialService(serviceName);
    setQuoteOpen(true);
  }, []);

  if (route === '/admin') {
    return <AdminDashboardPage onNavigate={navigate} onDataChanged={loadBootstrap} />;
  }

  const services = data.services;
  const pricing = data.pricing;
  const gallery = data.gallery;
  const testimonials = data.testimonials;
  const googleReviewUrl = data.settings?.google_review_url ?? '';
  const istToday = data.istToday;

  return (
    <div className="min-h-screen flex flex-col bg-[#08090B] text-white lg:pl-64">
      <Header currentRoute={route} onNavigate={navigate} onOpenBooking={() => openBooking()} />

      <main className="flex-1">
        {route === '/' && (
          <HomePage services={services} onNavigate={navigate} onOpenBooking={openBooking} />
        )}
        {route === '/services' && (
          <ServicesPage
            services={services}
            onOpenBooking={openBooking}
            onOpenQuote={openQuote}
          />
        )}
        {route === '/price-list' && (
          <PriceListPage
            pricing={pricing}
            services={services}
            onOpenBooking={openBooking}
            onOpenQuote={openQuote}
          />
        )}
        {route === '/gallery' && <GalleryPage gallery={gallery} />}
        {route === '/reviews-contact' && (
          <ReviewsContactPage
            testimonials={testimonials}
            services={services}
            googleReviewUrl={googleReviewUrl}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <FloatingWhatsApp hidden={bookingOpen || quoteOpen} />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        services={services}
        initialService={bookingInitialService}
        istToday={istToday}
      />

      <QuoteModal
        isOpen={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        services={services}
        initialServiceName={quoteInitialService}
      />
    </div>
  );
}
