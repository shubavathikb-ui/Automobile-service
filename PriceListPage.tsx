import { CalendarCheck, FileText, Info, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../lib/constants.ts';
import type { PricingItem, ServiceItem } from '../types/app.ts';

interface PriceListPageProps {
  pricing: PricingItem[];
  services: ServiceItem[];
  onOpenBooking: (service?: ServiceItem) => void;
  onOpenQuote: (serviceName?: string) => void;
}

export function PriceListPage({ pricing, services, onOpenBooking, onOpenQuote }: PriceListPageProps) {
  const findLinkedService = (item: PricingItem): ServiceItem | undefined => {
    if (item.serviceId) {
      return services.find((s) => s.id === item.serviceId);
    }
    return services.find((s) => s.name.toLowerCase() === item.serviceName.toLowerCase());
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-white pt-24 lg:pt-14 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="max-w-3xl space-y-4 pb-12 border-b border-[#D4AF37]/20">
          <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF37] font-semibold">
            Transparent Rate Schedule
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
            Service Pricing &amp; Quotations
          </h1>
          <p className="text-base sm:text-lg text-[#B9BDC5] leading-relaxed">
            Vehicle care pricing depends on body dimensions, paintwork condition, and interior requirements. Request a personalised estimate or book your inspection bay directly.
          </p>
        </header>

        <div className="my-8 p-4 sm:p-5 rounded-xl bg-[#101114] border border-[#D4AF37]/25 flex items-start gap-3">
          <Info className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-[#B9BDC5] leading-relaxed">
            Services marked <span className="text-[#E6C77A] font-semibold">CONTACT FOR PRICE</span> are quoted accurately after confirming your vehicle model and condition—zero hidden charges or artificial estimates.
          </p>
        </div>

        {pricing.length === 0 ? (
          <div className="p-12 rounded-xl bg-[#101114] border border-white/10 text-center space-y-4">
            <p className="font-serif text-2xl text-white">Rate entries are currently being updated</p>
            <p className="text-sm text-[#B9BDC5]">
              Request a complimentary quotation or call us directly for exact pricing on your vehicle.
            </p>
            <button
              type="button"
              onClick={() => onOpenQuote()}
              className="px-6 py-3 rounded-lg bg-[#D4AF37] text-[#08090B] text-sm font-semibold cursor-pointer"
            >
              GET FREE QUOTE
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pricing.map((entry) => {
              const linkedService = findLinkedService(entry);
              const isContactPrice =
                entry.isQuotationBased || entry.priceLabel.trim().toUpperCase() === 'CONTACT FOR PRICE';

              return (
                <article
                  key={entry.id}
                  className="p-7 rounded-xl bg-[#101114] border border-[#D4AF37]/25 hover:border-[#E6C77A]/60 transition-colors flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs text-[#B9BDC5] tracking-wide">
                          {entry.vehicleCategory}
                        </p>
                        <h2 className="font-serif text-2xl font-semibold text-white">
                          {entry.serviceName}
                        </h2>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block font-mono tabular-nums text-xs sm:text-sm font-semibold tracking-wider px-3 py-1.5 rounded border ${
                            isContactPrice
                              ? 'border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#E6C77A]'
                              : 'border-white/20 bg-[#1B1D21] text-white'
                          }`}
                        >
                          {entry.priceLabel}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-[#B9BDC5] leading-relaxed">
                      {entry.shortDescription}
                    </p>
                  </div>

                  <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenQuote(entry.serviceName)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#D4AF37]/50 hover:bg-[#D4AF37]/10 text-[#E6C77A] text-xs font-semibold tracking-wider uppercase transition-colors min-h-[42px] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>GET FREE QUOTE</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenBooking(linkedService)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-xs font-semibold tracking-wider uppercase transition-colors min-h-[42px] cursor-pointer"
                    >
                      <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>BOOK SERVICE NOW</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Direct Call Strip */}
        <div className="mt-14 p-8 rounded-xl bg-[#101114] border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h3 className="font-serif text-2xl font-semibold text-white">
              Need an immediate estimate over the phone?
            </h3>
            <p className="text-sm text-[#B9BDC5]">
              Speak directly with our Chikkamagaluru service desk Saturday through Thursday, 8:00 AM – 9:30 PM.
            </p>
          </div>
          <a
            href={BUSINESS_INFO.phoneHref}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono tabular-nums">{BUSINESS_INFO.phoneDisplay}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
