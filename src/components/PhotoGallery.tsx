import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Images } from 'lucide-react';
import type { AvatarColor, WishPhoto } from '../types';
import { CATEGORY_COLORS } from '../lib/constants';
import { cn } from '../lib/utils';

interface PhotoGalleryProps {
  photos: WishPhoto[];
  fallbackEmoji?: string | null;
  fallbackColor?: AvatarColor | null;
}

export function PhotoGallery({ photos, fallbackEmoji, fallbackColor }: PhotoGalleryProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setFailedIds(new Set());
    setActiveIndex(0);
    scrollerRef.current?.scrollTo({ left: 0 });
  }, [photos]);

  const palette = CATEGORY_COLORS[fallbackColor ?? 'violet'] ?? CATEGORY_COLORS.violet;

  if (photos.length === 0) {
    return (
      <div
        className={cn(
          'relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[2rem] border border-white/[0.1] bg-gradient-to-br shadow-[0_28px_60px_-34px_rgba(0,0,0,0.9)] sm:aspect-[16/10]',
          palette.gradient,
        )}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(85%_90%_at_15%_0%,rgba(255,255,255,0.3),transparent_58%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />
        <span className="absolute -bottom-8 -right-3 select-none text-[10rem] leading-none opacity-25 blur-[0.5px]">
          {fallbackEmoji ?? '✨'}
        </span>
        <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/85 backdrop-blur-md">
          Без фото
        </span>
        <div className="relative flex size-[5.5rem] items-center justify-center rounded-[1.9rem] border border-white/30 bg-white/[0.16] text-[2.7rem] shadow-[0_24px_48px_-18px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md">
          {fallbackEmoji ?? '✨'}
        </div>
      </div>
    );
  }

  const scrollTo = (index: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const next = Math.max(0, Math.min(photos.length - 1, index));
    scroller.scrollTo({ left: next * scroller.clientWidth, behavior: 'smooth' });
  };

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    setActiveIndex(Math.round(scroller.scrollLeft / scroller.clientWidth));
  };

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[2rem] border border-white/[0.1] bg-[#100a20] shadow-[0_28px_60px_-34px_rgba(0,0,0,0.9)]"
        aria-label={`Фотографии желания: ${photos.length}`}
      >
        {photos.map((photo) => {
          const failed = failedIds.has(photo.id) || !photo.url;
          return (
            <div
              key={photo.id}
              className="relative aspect-[4/3] w-full shrink-0 snap-center overflow-hidden bg-white/[0.04] sm:aspect-[16/10]"
            >
              {!failed ? (
                <img
                  src={photo.url ?? ''}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  onError={() =>
                    setFailedIds((current) => {
                      const next = new Set(current);
                      next.add(photo.id);
                      return next;
                    })
                  }
                />
              ) : (
                <div
                  className={cn(
                    'flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br text-white/70',
                    palette.gradient,
                  )}
                >
                  <ImageOff className="size-8" aria-hidden />
                  <span className="text-xs font-medium">Фото недоступно</span>
                </div>
              )}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent"
                aria-hidden="true"
              />
            </div>
          );
        })}
      </div>

      {photos.length > 1 ? (
        <>
          <span className="pointer-events-none absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1.5 text-[11px] font-bold leading-none text-white/90 backdrop-blur-xl">
            <Images className="size-3.5" aria-hidden />
            {Math.min(activeIndex + 1, photos.length)} / {photos.length}
          </span>

          {activeIndex > 0 ? (
            <button
              type="button"
              onClick={() => scrollTo(activeIndex - 1)}
              className="pressable absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-xl transition hover:bg-black/60 sm:flex"
              aria-label="Предыдущее фото"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
          ) : null}
          {activeIndex < photos.length - 1 ? (
            <button
              type="button"
              onClick={() => scrollTo(activeIndex + 1)}
              className="pressable absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-xl transition hover:bg-black/60 sm:flex"
              aria-label="Следующее фото"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          ) : null}

          <div className="mt-3.5 flex justify-center gap-1.5" role="tablist" aria-label="Выбор фото">
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={`Фото ${index + 1}`}
                onClick={() => scrollTo(index)}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  index === activeIndex
                    ? 'w-7 bg-gradient-to-r from-violet-400 to-pink-400 shadow-[0_0_10px_rgba(244,63,142,0.6)]'
                    : 'w-1.5 bg-white/20 hover:bg-white/40',
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
