import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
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
          'relative flex h-48 items-center justify-center overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br sm:h-56',
          palette.gradient,
        )}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(70%_90%_at_15%_0%,rgba(255,255,255,0.28),transparent_60%)]" />
        <span className="absolute -bottom-5 -right-2 text-[9rem] leading-none opacity-20 blur-[1px]">
          {fallbackEmoji ?? '✨'}
        </span>
        <div className="relative flex size-20 items-center justify-center rounded-[1.7rem] border border-white/25 bg-white/15 text-4xl shadow-2xl backdrop-blur-md">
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
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[1.75rem] border border-white/10 bg-white/[0.035]"
        aria-label={`Фотографии желания: ${photos.length}`}
      >
        {photos.map((photo) => {
          const failed = failedIds.has(photo.id) || !photo.url;
          return (
            <div
              key={photo.id}
              className="relative aspect-[4/3] w-full shrink-0 snap-center overflow-hidden bg-white/[0.04]"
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
                    'flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br text-white/60',
                    palette.gradient,
                  )}
                >
                  <ImageOff className="size-8" aria-hidden />
                  <span className="text-xs font-medium">Фото недоступно</span>
                </div>
              )}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent"
                aria-hidden="true"
              />
            </div>
          );
        })}
      </div>

      {photos.length > 1 ? (
        <>
          <span className="pointer-events-none absolute right-3 top-3 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
            {Math.min(activeIndex + 1, photos.length)} / {photos.length}
          </span>

          {activeIndex > 0 ? (
            <button
              type="button"
              onClick={() => scrollTo(activeIndex - 1)}
              className="pressable absolute left-2.5 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md hover:bg-black/60 sm:flex"
              aria-label="Предыдущее фото"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
          ) : null}
          {activeIndex < photos.length - 1 ? (
            <button
              type="button"
              onClick={() => scrollTo(activeIndex + 1)}
              className="pressable absolute right-2.5 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-md hover:bg-black/60 sm:flex"
              aria-label="Следующее фото"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          ) : null}

          <div className="mt-3 flex justify-center gap-1.5" role="tablist" aria-label="Выбор фото">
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
                  index === activeIndex ? 'w-6 bg-pink-300' : 'w-1.5 bg-white/20 hover:bg-white/35',
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
