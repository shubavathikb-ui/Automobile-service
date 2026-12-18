import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Star,
} from 'lucide-react';
import { BUSINESS_INFO, DEFAULT_WHATSAPP_MESSAGE, buildWhatsAppUrl } from '../lib/constants.ts';
import { submitEnquiry } from '../lib/api.ts';
import type { EnquiryItem, ServiceItem, TestimonialItem } from '../types/app.ts';

interface ReviewsContactPageProps {
  testimonials: TestimonialItem[];
  services: ServiceItem[];
  googleReviewUrl: string;
}

export function ReviewsContactPage({
  testimonials,
  services,
  googleReviewUrl,
}: ReviewsContactPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [requiredService, setRequiredService] = useState(services[0]?.name ?? 'Exterior Car Wash');
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedEnquiry, setSavedEnquiry] = useState<EnquiryItem | null>(null);

  const hasGoogleReviewUrl = Boolean(googleReviewUrl && googleReviewUrl.trim().length > 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const { enquiry } = await submitEnquiry({
        enquiryType: 'contact',
        customerName,
        phone,
        email: email.trim() || undefined,
        vehicleModel,
        requiredService,
        additionalRequirements: additionalRequirements.trim() || undefined,
      });
      setSavedEnquiry(enquiry);
      setCustomerName('');
      setPhone('');
      setEmail('');
      setVehicleModel('');
      setAdditionalRequirements('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send your enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappFollowupUrl = savedEnquiry
    ? buildWhatsAppUrl(
        `Hello XYZ Automobile Service Centre, I just submitted an enquiry (Ref: ${savedEnquiry.referenceCode}) for my ${savedEnquiry.vehicleModel} regarding ${savedEnquiry.requiredService}. Name: ${savedEnquiry.customerName}.`,
      )
    : buildWhatsAppUrl(DEFAULT_WHATSAPP_MESSAGE);

  return (
    <div className="min-h-screen bg-[#08090B] text-white pt-24 lg:pt-14 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">
        {/* SECTION A: CUSTOMER REVIEWS */}
        <section aria-labelledby="reviews-heading" className="space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#D4AF37]/20">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF37] font-semibold">
                Customer Feedback
              </p>
              <h1 id="reviews-heading" className="font-serif text-4xl sm:text-5xl font-semibold text-white">
                YOUR TRUST DRIVES OUR PASSION.
              </h1>
            </div>

            {hasGoogleReviewUrl ? (
              <a
                href={googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-sm font-semibold whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>GOOGLE REVIEWS</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <div className="px-4 py-2.5 rounded-lg border border-white/15 bg-[#101114] text-xs text-[#B9BDC5] shrink-0">
                Google Review link awaiting owner setup
              </div>
            )}
          </div>

          {testimonials.length === 0 ? (
            <div className="p-8 sm:p-10 rounded-xl bg-[#101114] border border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3">
                <div className="flex items-center gap-1.5 text-[#D4AF37]" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="w-4 h-4" />
                  ))}
                </div>
                <h2 className="font-serif text-2xl font-semibold text-white">
                  Verified Customer Testimonials
                </h2>
                <p className="text-sm sm:text-base text-[#B9BDC5] leading-relaxed">
                  We publish only genuine feedback provided directly by customers of {BUSINESS_INFO.name}. Have you recently visited our Chikkamagaluru workshop? Share your experience directly with us or via our feedback desk.
                </p>
              </div>
              <div className="lg:col-span-4 flex lg:justify-end">
                <a
                  href={buildWhatsAppUrl(
                    'Hello XYZ Automobile Service Centre, I would like to share feedback about my recent vehicle service.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#D4AF37]/45 text-sm font-semibold text-[#E6C77A] hover:bg-[#D4AF37]/10 transition-colors min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Share Customer Feedback</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <article
                  key={t.id}
                  className="p-7 rounded-xl bg-[#101114] border border-[#D4AF37]/20 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div
                      className="flex items-center gap-1 text-[#D4AF37]"
                      aria-label={`${t.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < t.rating ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-white/20'}`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div className="pt-4 border-t border-white/10 text-xs text-[#B9BDC5]">
                    <p className="font-semibold text-white text-sm">{t.customerName}</p>
                    <p>
                      {t.vehicleInfo ? `${t.vehicleInfo} · ` : ''}
                      {t.source}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* SECTION B: CONTACT INFORMATION & ENQUIRY FORM */}
        <section aria-labelledby="contact-heading" className="space-y-10">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF37] font-semibold">
              Reach Us Directly
            </p>
            <h2 id="contact-heading" className="font-serif text-3xl sm:text-4xl font-semibold text-white">
              Visit, Call, or Send an Enquiry
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Left: Contact Cards + Hours + Map */}
            <div className="lg:col-span-6 space-y-6">
              <div className="p-7 rounded-xl bg-[#101114] border border-white/10 space-y-5">
                <h3 className="font-serif text-2xl font-semibold text-white">{BUSINESS_INFO.name}</h3>

                <div className="space-y-3 text-sm text-[#B9BDC5]">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-1" aria-hidden="true" />
                    <span>{BUSINESS_INFO.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                    <a href={BUSINESS_INFO.phoneHref} className="font-mono tabular-nums text-white hover:text-[#E6C77A]">
                      {BUSINESS_INFO.phoneDisplay}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                    <a href={BUSINESS_INFO.emailHref} className="text-white hover:text-[#E6C77A] break-all">
                      {BUSINESS_INFO.email}
                    </a>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <a
                    href={BUSINESS_INFO.phoneHref}
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-xs font-semibold tracking-wider uppercase min-h-[44px]"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>CALL NOW</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl(DEFAULT_WHATSAPP_MESSAGE)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-[#D4AF37]/50 hover:bg-[#D4AF37]/10 text-[#E6C77A] text-xs font-semibold tracking-wider uppercase min-h-[44px]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WHATSAPP US</span>
                  </a>
                  <a
                    href={BUSINESS_INFO.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-white/15 hover:border-[#D4AF37]/50 text-white text-xs font-semibold tracking-wider uppercase min-h-[44px]"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                    <span>GET DIRECTIONS</span>
                  </a>
                  <a
                    href={BUSINESS_INFO.emailHref}
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-white/15 hover:border-[#D4AF37]/50 text-white text-xs font-semibold tracking-wider uppercase min-h-[44px]"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                    <span>EMAIL US</span>
                  </a>
                </div>
              </div>

              {/* Hours */}
              <div className="p-7 rounded-xl bg-[#101114] border border-white/10 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                  <h3 className="font-serif text-xl font-semibold text-white">Working Hours</h3>
                </div>
                <dl className="divide-y divide-white/10 text-sm">
                  {BUSINESS_INFO.workingHours.map((row) => (
                    <div key={row.day} className="py-2 flex items-center justify-between">
                      <dt className={row.isClosed ? 'text-rose-300 font-medium' : 'text-[#B9BDC5]'}>{row.day}</dt>
                      <dd
                        className={`font-mono tabular-nums ${
                          row.isClosed ? 'text-rose-400 font-semibold' : 'text-white'
                        }`}
                      >
                        {row.hours}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Embedded Map */}
              <div className="rounded-xl overflow-hidden border border-white/10 bg-[#101114] h-64">
                <iframe
                  title="XYZ Automobile Service Centre Map Location"
                  src="https://maps.google.com/maps?q=KHB+4th+Phase,+Opposite+ZP+Jyoti+Nagar,+Chikkamagaluru,+Karnataka+577102&output=embed"
                  className="w-full h-full border-0 grayscale contrast-125 opacity-90"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            {/* Right: Contact Enquiry Form */}
            <div className="lg:col-span-6 p-7 sm:p-8 rounded-xl bg-[#101114] border border-[#D4AF37]/25 h-fit">
              <div className="space-y-2 mb-6">
                <h3 className="font-serif text-2xl font-semibold text-white">Send an Enquiry</h3>
                <p className="text-sm text-[#B9BDC5]">
                  Ask about vehicle detailing, wash availability, or specific care requirements.
                </p>
              </div>

              {savedEnquiry ? (
                <div className="p-6 rounded-xl bg-[#08090B] border border-[#D4AF37]/40 space-y-4">
                  <div className="flex items-center gap-3 text-[#E6C77A]">
                    <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-serif text-xl font-semibold text-white">Enquiry Saved Successfully</p>
                      <p className="text-xs font-mono tabular-nums text-[#E6C77A]">
                        Reference: {savedEnquiry.referenceCode}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#B9BDC5] leading-relaxed">
                    Thank you, <span className="text-white font-medium">{savedEnquiry.customerName}</span>. Our team has recorded your enquiry for{' '}
                    <span className="text-white font-medium">{savedEnquiry.vehicleModel}</span> ({savedEnquiry.requiredService}).
                  </p>
                  <div className="pt-2 flex flex-col sm:flex-row gap-3">
                    <a
                      href={whatsappFollowupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] text-[#08090B] text-xs font-semibold tracking-wider uppercase min-h-[44px]"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Continue on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSavedEnquiry(null)}
                      className="px-5 py-3 rounded-lg border border-white/15 hover:border-[#D4AF37]/50 text-xs font-semibold text-white min-h-[44px] cursor-pointer"
                    >
                      Send Another Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {errorMsg && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-200 text-sm flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-[#B9BDC5] mb-1.5">
                      Customer Full Name <span className="text-[#D4AF37]">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-4 py-3 rounded-lg bg-[#08090B] border border-white/15 focus:border-[#D4AF37] text-white text-sm outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-phone" className="block text-xs font-medium text-[#B9BDC5] mb-1.5">
                        Mobile Number <span className="text-[#D4AF37]">*</span>
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full px-4 py-3 rounded-lg bg-[#08090B] border border-white/15 focus:border-[#D4AF37] text-white text-sm outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[#B9BDC5] mb-1.5">
                        Email Address (Optional)
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-4 py-3 rounded-lg bg-[#08090B] border border-white/15 focus:border-[#D4AF37] text-white text-sm outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-vehicle" className="block text-xs font-medium text-[#B9BDC5] mb-1.5">
                        Vehicle Model <span className="text-[#D4AF37]">*</span>
                      </label>
                      <input
                        id="contact-vehicle"
                        type="text"
                        required
                        value={vehicleModel}
                        onChange={(e) => setVehicleModel(e.target.value)}
                        placeholder="e.g. Toyota Fortuner / Hyundai Creta"
                        className="w-full px-4 py-3 rounded-lg bg-[#08090B] border border-white/15 focus:border-[#D4AF37] text-white text-sm outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-service" className="block text-xs font-medium text-[#B9BDC5] mb-1.5">
                        Required Service <span className="text-[#D4AF37]">*</span>
                      </label>
                      <select
                        id="contact-service"
                        required
                        value={requiredService}
                        onChange={(e) => setRequiredService(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg bg-[#08090B] border border-white/15 focus:border-[#D4AF37] text-white text-sm outline-none transition-colors"
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                        <option value="General Enquiry">General Enquiry</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-notes" className="block text-xs font-medium text-[#B9BDC5] mb-1.5">
                      Additional Requirements
                    </label>
                    <textarea
                      id="contact-notes"
                      rows={4}
                      value={additionalRequirements}
                      onChange={(e) => setAdditionalRequirements(e.target.value)}
                      placeholder="Share specific concerns such as interior stain removal, swirl marks, or preferred callback time..."
                      className="w-full px-4 py-3 rounded-lg bg-[#08090B] border border-white/15 focus:border-[#D4AF37] text-white text-sm outline-none transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg bg-[#D4AF37] hover:bg-[#E6C77A] disabled:opacity-60 text-[#08090B] text-sm font-semibold tracking-wider uppercase transition-colors min-h-[48px] cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
