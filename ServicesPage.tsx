import { useMemo, useState } from 'react';
import { CalendarCheck, FileText, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../lib/constants.ts';
import { ServiceVisualPlate } from '../components/ServiceVisualPlate.tsx';
import type { ServiceItem } from '../types/app.ts';

interface ServicesPageProps {
  services: ServiceItem[];
  onOpenBooking: (service?: ServiceItem) => void;
  onOpenQuote: (serviceName?: string) => void;
}

export function ServicesPage({ services, onOpenBooking, onOpenQuote }: ServicesPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['All', ...unique];
  }, [services]);

  const filteredServices = useMemo(() => {
    if (selectedCategory === 'All') return services;
    return services.filter((s) => s.category === selectedCategory);
  }, [services, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#08090B] text-white pt-24 lg:pt-14 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Studio Header */}
        <header className="max-w-3xl space-y-4 pb-12 border-b border-[#D4AF37]/20">
          <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF37] font-semibold">
            Service Catalogue · Chikkamagaluru
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
            Precision Care For Every Surface
          </h1>
          <p className="text-base sm:text-lg text-[#B9BDC5] leading-relaxed">
            Browse our active automobile care offerings. Select any service below to reserve your appointment bay or request a tailored vehicle quotation.
          </p>
        </header>

        {/* Category Filter Tabs */}
        <div className="py-8 flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#08090B] font-semibold'
                    : 'bg-[#101114] text-[#B9BDC5] border border-white/10 hover:border-[#D4AF37]/40 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Service Cards */}
        {filteredServices.length === 0 ? (
          <div className="p-12 rounded-xl bg-[#101114] border border-white/10 text-center space-y-4">
            <p className="font-serif text-2xl text-white">No services currently listed in this category</p>
            <p className="text-sm text-[#B9BDC5]">
              Please contact our service desk directly to enquire about custom vehicle care.
            </p>
            <a
              href={BUSINESS_INFO.phoneHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#08090B] text-sm font-semibold"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>CALL NOW</span>
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="group rounded-xl bg-[#101114] border border-white/10 hover:border-[#D4AF37]/45 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#1B1D21] overflow-hidden">
                  {service.imageUrl ? (
                    <>
                      <img
                        src={service.imageUrl}
                        alt={`${service.name} at XYZ Automobile Service Centre`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-[#101114]/85 via-transparent to-transparent"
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

                <div className="p-7 flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-[#E6C77A] tracking-wider uppercase font-medium">
                      <span>{service.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#B9BDC5]">Available Sat–Thu</span>
                    </div>

                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                      {service.name}
                    </h2>

                    <p className="text-sm sm:text-base text-[#B9BDC5] leading-relaxed">
                      {service.fullDescription || service.shortDescription}
                    </p>
                  </div>

                  <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenBooking(service)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-xs sm:text-sm font-semibold tracking-wide transition-colors min-h-[44px] cursor-pointer"
                    >
                      <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>BOOK THIS SERVICE</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQuote(service.name)}
                      className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg border border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 text-[#E6C77A] text-xs sm:text-sm font-semibold tracking-wide transition-colors min-h-[44px] cursor-pointer"
                    >
                      <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>GET FREE QUOTE</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
