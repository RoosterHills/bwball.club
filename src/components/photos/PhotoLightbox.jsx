import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import { getOriginalImageUrl, parseWixMediaUrl } from "@/components/ui/image-helpers";
import { toLightboxPhoto } from "@/lib/photoTitle";
import { cn } from "@/lib/utils";

const fullResUrl = (url) => {
  if (!url) return "";
  const parsed = parseWixMediaUrl(url);
  if (parsed) return getOriginalImageUrl(url, parsed);
  return url;
};

/**
 * Full-screen uncropped photo viewer. Pass either `photos` (normalized) or
 * raw gallery/tag rows — they'll be mapped through toLightboxPhoto.
 */
export default function PhotoLightbox({
  open,
  photos = [],
  index = 0,
  onClose,
  onIndexChange,
}) {
  const items = Array.isArray(photos)
    ? photos.map((p) => (p?.src || p?.image ? toLightboxPhoto(p) : p)).filter((p) => p?.src)
    : [];
  const count = items.length;
  const safeIndex = count ? Math.max(0, Math.min(Number(index) || 0, count - 1)) : 0;
  const current = count ? items[safeIndex] : null;
  const touchRef = useRef({ x: 0, y: 0 });
  const [busyDownload, setBusyDownload] = useState(false);

  const go = useCallback(
    (delta) => {
      if (!count || !onIndexChange) return;
      const next = (safeIndex + delta + count) % count;
      onIndexChange(next);
    },
    [count, onIndexChange, safeIndex]
  );

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, go]);

  const download = async () => {
    if (!current?.src) return;
    setBusyDownload(true);
    try {
      const href = fullResUrl(current.src);
      const response = await fetch(href, { mode: "cors" }).catch(() => null);
      const stamp = String(current.title || "club-photo")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48);
      if (response?.ok) {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = objectUrl;
        a.download = `${stamp || "club-photo"}.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(objectUrl);
      } else {
        window.open(href, "_blank", "noopener,noreferrer");
      }
    } finally {
      setBusyDownload(false);
    }
  };

  if (!open || !current || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex flex-col bg-black/92 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={current.title || "Photo"}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <p className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
          {count > 1 ? `${safeIndex + 1} / ${count}` : "Photo"}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={download}
            disabled={busyDownload}
            className="inline-flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-white/20 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {busyDownload ? "Saving…" : "Download"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo"
            className="inline-flex h-9 w-9 items-center justify-center border border-white/25 bg-white/10 transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-12"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose?.();
        }}
        onTouchStart={(event) => {
          const touch = event.changedTouches?.[0];
          if (!touch) return;
          touchRef.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const touch = event.changedTouches?.[0];
          if (!touch || count < 2) return;
          const dx = touch.clientX - touchRef.current.x;
          const dy = touch.clientY - touchRef.current.y;
          if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)) return;
          go(dx < 0 ? 1 : -1);
        }}
      >
        {count > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/25 bg-black/40 transition-colors hover:bg-black/70 sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/25 bg-black/40 transition-colors hover:bg-black/70 sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}

        <div className="flex h-full max-h-full w-full max-w-6xl items-center justify-center">
          <Image
            key={current.src}
            src={fullResUrl(current.src)}
            alt={current.title || "Club photo"}
            fittingType="fit"
            className="max-h-[min(78vh,900px)] max-w-full object-contain"
          />
        </div>
      </div>

      <div className="border-t border-white/15 bg-black/70 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            {current.tag ? (
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                {current.tag}
              </p>
            ) : null}
            <p className="truncate text-sm font-semibold leading-tight">{current.title}</p>
            {current.caption ? (
              <p className="mt-1 text-xs leading-relaxed text-white/70">{current.caption}</p>
            ) : null}
          </div>
          {current.credit ? (
            <p className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-white/50">
              Photo · {current.credit}
            </p>
          ) : null}
        </div>
        {count > 1 ? (
          <div className="mx-auto mt-3 flex max-w-4xl justify-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => go(-1)}
              className="inline-flex items-center gap-1 border border-white/25 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="inline-flex items-center gap-1 border border-white/25 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}

/** Tiny helper hook so strips/grids share open-index state. */
export function usePhotoLightbox() {
  const [state, setState] = useState({ open: false, index: 0 });
  return {
    open: state.open,
    index: state.index,
    openAt: (index) => setState({ open: true, index: Math.max(0, index) }),
    setIndex: (index) => setState((cur) => ({ ...cur, index })),
    close: () => setState((cur) => ({ ...cur, open: false })),
  };
}

export function lightboxClassName(...parts) {
  return cn("cursor-zoom-in", ...parts);
}
