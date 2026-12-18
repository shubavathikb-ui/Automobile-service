import { ArrowRight, CalendarCheck, ChevronDown, Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { BUSINESS_INFO } from '../lib/constants.ts';
import { ServiceVisualPlate } from '../components/ServiceVisualPlate.tsx';
import type { PageRoute, ServiceItem } from '../types/app.ts';

interface HomePageProps {
  services: ServiceItem[];
  onNavigate: (route: PageRoute) => void;
  onOpenBooking: (service?: ServiceItem) => void;
}

const WHY_CHOOSE_ITEMS = [
  {
    index: '01',
    title: 'Professional Vehicle Care',
    description:
      'Methodical wash and detailing protocols engineered to protect clearcoat, trim, and cabin upholstery from road grime and harsh weather.',
  },
  {
    index: '02',
    title: 'Attention to Detail',
    description:
      'From alloy barrels and emblem recesses to dashboard air vents, every surface receives measured inspection under directional studio lighting.',
  },
  {
    index: '03',
    title: 'Customer-Focused Service',
    description:
      'Clear communication, transparent quotation guidance, and direct workshop access by telephone or WhatsApp before any work begins.',
  },
  {
    index: '04',
    title: 'Convenient Booking',
    description:
      'Reserve your preferred date and time bay online with instant server-verified booking tokens and structured workshop scheduling.',
  },
  {
    index: '05',
    title: 'Complete Cleaning Solutions',
    description:
      'Routine exterior snow-foam washes, interior deep extraction, machine polishing, paint protection, and engine bay care under one roof.',
  },
  {
    index: '06',
    title: 'Dedicated Automobile Care',
    description:
      'Serving Chikkamagaluru motorists six days a week from 8:00 AM to 9:30 PM with dedicated bay capacity to avoid rushed handovers.',
  },
];

export function HomePage({ services, onNavigate, onOpenBooking }: HomePageProps) {
  const featuredServices = services.filter((s) => s.isFeatured).slice(0, 6);
  const displayedServices = featuredServices.length > 0 ? featuredServices : services.slice(0, 6);

  return (
    <div className="bg-[#08090B] text-white">
      {/* B. Cinematic Hero Section */}
      <section className="relative min-h-[92vh] sm:min-h-screen flex items-center pt-24 lg:pt-12 pb-16 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/src/assets/images/hero_luxury_studio_1797268115644.jpg"
            alt="Obsidian black luxury sedan inside XYZ Automobile Service Centre studio bay"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center scale-[1.02]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#08090B]/95 via-[#08090B]/70 to-[#08090B]/35"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-transparent to-[#08090B]/40"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl space-y-6"
          >
            <p className="text-xs sm:text-sm font-medium tracking-[0.22em] uppercase text-[#E6C77A]">
              Chikkamagaluru · Automobile Service &amp; Detailing Studio
            </p>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-white">
              YOUR CAR DESERVES THE BEST CARE.
            </h1>

            <p className="text-base sm:text-lg text-[#B9BDC5] leading-relaxed max-w-2xl">
              Experience professional automobile care, premium cleaning, and exceptional detailing services designed to keep your vehicle looking its finest.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4">
              <button
                type="button"
                onClick={() => onOpenBooking()}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold tracking-wider uppercase transition-all duration-200 min-h-[48px] shadow-lg shadow-[#D4AF37]/15 cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>BOOK SERVICE NOW</span>
              </button>

              <a
                href={BUSINESS_INFO.phoneHref}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-lg border border-[#D4AF37]/50 bg-[#101114]/75 hover:bg-[#1B1D21] hover:border-[#E6C77A] text-white text-sm font-semibold tracking-wider uppercase transition-all duration-200 min-h-[48px]"
              >
                <Phone className="w-4 h-4 text-[#E6C77A] shrink-0" aria-hidden="true" />
                <span>CALL NOW</span>
              </a>
            </div>
          </motion.div>
        </div>

        <a
          href="#introduction"
          aria-label="Scroll to introduction"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 hidden sm:flex flex-col items-center gap-1.5 text-xs tracking-[0.2em] uppercase text-[#B9BDC5]/80 hover:text-[#E6C77A] transition-colors"
        >
          <span>Scroll</span>
          <ChevronDown className="w-4 h-4 animate-bounce" aria-hidden="true" />
        </a>
      </section>

      {/* C. Business Introduction */}
      <section id="introduction" className="py-20 sm:py-28 bg-[#101114] border-t border-[#D4AF37]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-[#D4AF37]/25 bg-[#1B1D21] min-h-[300px]">
              <img
                src="/src/assets/images/intro_detailing_bay_1797268115755.jpg"
                alt="Detailer inspecting and finishing dark metallic automotive paintwork"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full lg:h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] font-semibold">
                {BUSINESS_INFO.name}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-white">
                MORE THAN A SERVICE. IT&apos;S A STANDARD OF CARE.
              </h2>
              <div className="h-[1px] w-20 bg-[#D4AF37]/70" />
              <p className="text-base text-[#B9BDC5] leading-relaxed">
                Everyday driving across Chikkamagaluru exposes your automobile to red hill dust, tree sap, road tar, and heavy monsoon moisture. Standard roadside washes rely on harsh detergents and abrasive cloths that gradually dull clearcoat gloss and age cabin surfaces.
              </p>
              <p className="text-base text-[#B9BDC5] leading-relaxed">
                At {BUSINESS_INFO.name}, located at KHB 4th Phase opposite ZP Jyoti Nagar, we focus on methodical vehicle care—combining pH-balanced cleaning chemistry, dedicated interior conditioning, and disciplined inspection to preserve how your vehicle looks and feels every day.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/services')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#D4AF37]/45 text-sm font-semibold text-[#E6C77A] hover:bg-[#D4AF37]/10 transition-colors cursor-pointer"
                >
                  <span>OUR SERVICES</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBooking()}
                  className="inline-flex items-center gap-2 text-sm font-medium text-white hover:text-[#E6C77A] transition-colors cursor-pointer"
                >
                  <span>Schedule a Bay</span>
                  <ArrowRight className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. Why Choose Us */}
      <section className="py-20 sm:py-24 bg-[#08090B] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-14">
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] font-semibold">
              Our Principles
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
              Crafted Around Your Vehicle&apos;s Longevity
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div
                key={item.index}
                className="p-7 rounded-xl bg-[#101114] border border-white/10 hover:border-[#D4AF37]/45 transition-colors duration-200 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs tracking-widest text-[#D4AF37]">
                      {item.index}
                    </span>
                    <ShieldCheck className="w-4 h-4 text-[#D4AF37]/70" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#B9BDC5] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* E. Featured Services */}
      <section className="py-20 sm:py-28 bg-[#101114] border-t border-[#D4AF37]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] font-semibold">
                Curated Studio Menu
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                Featured Automobile Services
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#E6C77A] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Full Catalogue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayedServices.map((service) => (
              <article
                key={service.id}
                className="group rounded-xl bg-[#08090B] border border-white/10 hover:border-[#D4AF37]/50 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#1B1D21]">
                  {service.imageUrl ? (
                    <>
                      <img
                        src={service.imageUrl}
                        alt={service.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-[#08090B]/70 via-transparent to-transparent"
                        aria-hidden="true"
                      />
                    </>
                  ) : (
                    <ServiceVisualPlate
                      title={service.name}
                      category={service.category}
                      slug={service.slug}
                    />
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#D4AF37] tracking-wider uppercase font-medium">
                      {service.category}
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-white">
                      {service.name}
                    </h3>
                    <p className="text-sm text-[#B9BDC5] leading-relaxed">
                      {service.shortDescription}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate('/services')}
                      className="flex-1 py-2.5 px-3 rounded-lg border border-white/15 hover:border-[#D4AF37]/50 text-xs font-semibold tracking-wide text-[#B9BDC5] hover:text-white transition-colors whitespace-nowrap min-h-[40px] cursor-pointer"
                    >
                      EXPLORE SERVICE
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBooking(service)}
                      className="flex-1 py-2.5 px-3 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-xs font-semibold tracking-wide transition-colors whitespace-nowrap min-h-[40px] cursor-pointer"
                    >
                      BOOK THIS SERVICE
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* F. Premium Call-To-Action Section */}
      <section className="py-20 sm:py-24 bg-[#08090B] border-t border-[#D4AF37]/20 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(212, 175, 55, 0.16) 0%, transparent 65%)',
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <p className="text-xs tracking-[0.22em] uppercase text-[#E6C77A] font-semibold">
            Online Reservations · Instant Booking Token
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-white leading-tight">
            READY TO GIVE YOUR VEHICLE THE CARE IT DESERVES?
          </h2>
          <p className="text-base sm:text-lg text-[#B9BDC5] max-w-xl mx-auto">
            Book your automobile service with {BUSINESS_INFO.name}.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold tracking-wider uppercase transition-all duration-200 min-h-[48px] shadow-xl shadow-[#D4AF37]/15 cursor-pointer"
            >
              <span>BOOK YOUR SERVICE TODAY</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* G & H. Working Hours & Location Preview */}
      <section className="py-20 sm:py-24 bg-[#101114] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* Working Hours */}
            <div className="lg:col-span-5 p-7 sm:p-8 rounded-xl bg-[#08090B] border border-[#D4AF37]/25 space-y-6">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold text-white">
                  Workshop Working Hours
                </h2>
              </div>

              <dl className="divide-y divide-white/10 text-sm">
                {BUSINESS_INFO.workingHours.map((row) => (
                  <div
                    key={row.day}
                    className={`py-3 flex items-center justify-between gap-4 ${
                      row.isClosed ? 'bg-rose-950/20 -mx-3 px-3 rounded-lg' : ''
                    }`}
                  >
                    <dt className={`font-medium ${row.isClosed ? 'text-rose-300' : 'text-[#B9BDC5]'}`}>
                      {row.day}
                    </dt>
                    <dd
                      className={`font-mono tabular-nums ${
                        row.isClosed ? 'text-rose-400 font-semibold tracking-wider' : 'text-white'
                      }`}
                    >
                      {row.hours}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="text-xs text-[#B9BDC5]/80 leading-relaxed">
                Note: Our service centre is closed every Friday. Online reservations automatically disable Friday dates.
              </p>
            </div>

            {/* Location Preview */}
            <div className="lg:col-span-7 p-7 sm:p-8 rounded-xl bg-[#08090B] border border-white/10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl font-semibold text-white">
                    Visit Our Chikkamagaluru Studio
                  </h2>
                </div>
                <p className="text-base text-[#B9BDC5] leading-relaxed">
                  {BUSINESS_INFO.address}
                </p>

                <div className="rounded-lg overflow-hidden border border-white/10 bg-[#1B1D21] h-56 sm:h-64">
                  <iframe
                    title="XYZ Automobile Service Centre Chikkamagaluru Map"
                    src="https://maps.google.com/maps?q=KHB+4th+Phase,+Opposite+ZP+Jyoti+Nagar,+Chikkamagaluru,+Karnataka+577102&output=embed"
                    className="w-full h-full border-0 grayscale contrast-125 opacity-90"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={BUSINESS_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold transition-colors min-h-[44px]"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>GET DIRECTIONS</span>
                </a>
                <a
                  href={BUSINESS_INFO.phoneHref}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-white/15 hover:border-[#D4AF37]/50 text-white text-sm font-medium transition-colors min-h-[44px]"
                >
                  <Phone className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{BUSINESS_INFO.phoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
