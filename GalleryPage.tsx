import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { GALLERY_CATEGORIES } from '../lib/constants.ts';
import type { GalleryItem } from '../types/app.ts';

interface GalleryPageProps {
  gallery: GalleryItem[];
}

export function GalleryPage({ gallery }: GalleryPageProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showBeforeInLightbox, setShowBeforeInLightbox] = useState(false);

  const filterOptions = ['All', ...GALLERY_CATEGORIES];

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return gallery;
    return gallery.filter((item) => item.category === activeCategory);
  }, [gallery, activeCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setShowBeforeInLightbox(false);
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filteredItems.length));
      } else if (e.key === 'ArrowLeft') {
        setShowBeforeInLightbox(false);
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length,
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, filteredItems.length]);

  const currentItem = lightboxIndex !== null ? filteredItems[lightboxIndex] : null;

  return (
    <div className="min-h-screen bg-[#08090B] text-white pt-24 lg:pt-14 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="max-w-3xl space-y-4 pb-10 border-b border-[#D4AF37]/20">
          <p className="text-xs tracking-[0.22em] uppercase text-[#D4AF37] font-semibold">
            Visual Showcase
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
            Detailing &amp; Workshop Gallery
          </h1>
          <p className="text-base sm:text-lg text-[#B9BDC5] leading-relaxed">
            Explore our automotive cleaning, interior restoration, and paint polishing disciplines. Every photograph is uniquely curated without repetition.
          </p>
        </header>

        {/* Category Filter Bar */}
        <div className="py-6 flex flex-wrap items-center gap-2">
          {filterOptions.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setLightboxIndex(null);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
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

        {/* Grid */}
        {filteredItems.length === 0 ? (
          <div className="p-12 rounded-xl bg-[#101114] border border-white/10 text-center space-y-3 max-w-2xl mx-auto my-8">
            <h2 className="font-serif text-2xl text-white">
              {activeCategory === 'Before-and-After Comparisons'
                ? 'Genuine Before-and-After Comparisons Coming Soon'
                : 'No Photographs in This Category Yet'}
            </h2>
            <p className="text-sm text-[#B9BDC5] leading-relaxed">
              {activeCategory === 'Before-and-After Comparisons'
                ? 'To ensure complete authenticity, before-and-after comparisons are only published using genuine photographs of the same vehicle serviced at our Chikkamagaluru studio.'
                : 'The workshop owner can upload photographs to this category directly from the administrator dashboard.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, idx) => (
              <figure
                key={item.id}
                className="group rounded-xl bg-[#101114] border border-white/10 hover:border-[#D4AF37]/50 overflow-hidden transition-all duration-300 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowBeforeInLightbox(false);
                    setLightboxIndex(idx);
                  }}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#1B1D21] text-left cursor-pointer focus-visible:outline-2"
                  aria-label={`View full size: ${item.title}`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.altText}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#08090B]/80 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity"
                    aria-hidden="true"
                  />
                  <div className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-[#08090B]/75 border border-white/15 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    <Expand className="w-4 h-4 text-[#E6C77A]" aria-hidden="true" />
                  </div>
                </button>

                <figcaption className="p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#B9BDC5]">
                    <span className="text-[#E6C77A] font-medium">{item.category}</span>
                    {item.isAuthenticWork && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>XYZ Automobile Workshop</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-serif text-lg font-semibold text-white">{item.title}</h2>
                  {item.caption && (
                    <p className="text-xs text-[#B9BDC5]/90 leading-relaxed">{item.caption}</p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {currentItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#08090B]/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={currentItem.title}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs text-[#E6C77A] uppercase tracking-wider">
                {currentItem.category} · {lightboxIndex + 1} / {filteredItems.length}
              </p>
              <h2 className="font-serif text-lg sm:text-2xl text-white">{currentItem.title}</h2>
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="w-11 h-11 rounded-lg border border-white/20 bg-[#101114] text-white hover:border-[#D4AF37] hover:text-[#E6C77A] flex items-center justify-center cursor-pointer"
              aria-label="Close image viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 my-4 flex items-center justify-center min-h-0">
            <button
              type="button"
              onClick={() => {
                setShowBeforeInLightbox(false);
                setLightboxIndex((lightboxIndex - 1 + filteredItems.length) % filteredItems.length);
              }}
              className="absolute left-2 sm:left-4 z-10 w-11 h-11 rounded-full bg-[#101114]/90 border border-[#D4AF37]/40 text-white hover:bg-[#D4AF37] hover:text-[#08090B] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Previous photograph"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <img
              src={
                showBeforeInLightbox && currentItem.beforeImageUrl
                  ? currentItem.beforeImageUrl
                  : currentItem.imageUrl
              }
              alt={currentItem.altText}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain rounded-lg border border-white/10"
            />

            <button
              type="button"
              onClick={() => {
                setShowBeforeInLightbox(false);
                setLightboxIndex((lightboxIndex + 1) % filteredItems.length);
              }}
              className="absolute right-2 sm:right-4 z-10 w-11 h-11 rounded-full bg-[#101114]/90 border border-[#D4AF37]/40 text-white hover:bg-[#D4AF37] hover:text-[#08090B] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Next photograph"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#B9BDC5]">
            <p>
              {currentItem.category}
              {currentItem.caption ? ` · ${currentItem.caption}` : ''}
            </p>

            {currentItem.beforeImageUrl && currentItem.isAuthenticWork && (
              <div className="flex items-center gap-2 bg-[#101114] p-1 rounded-lg border border-white/15">
                <button
                  type="button"
                  onClick={() => setShowBeforeInLightbox(false)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    !showBeforeInLightbox ? 'bg-[#D4AF37] text-[#08090B]' : 'text-[#B9BDC5]'
                  }`}
                >
                  After Service
                </button>
                <button
                  type="button"
                  onClick={() => setShowBeforeInLightbox(true)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    showBeforeInLightbox ? 'bg-[#D4AF37] text-[#08090B]' : 'text-[#B9BDC5]'
                  }`}
                >
                  Before Service
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
