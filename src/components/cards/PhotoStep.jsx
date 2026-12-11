import { useRef, useState } from "react";
import { Image } from "@/components/ui/image";
import { Loader2, Sparkles, Upload } from "lucide-react";
import { BTN, LABEL } from "@/lib/styles";
import { CROPS } from "@/lib/cardTemplates";
import { cn } from "@/lib/utils";

const SOURCES = [
  { key: "player", label: "Profile & tagged" },
  { key: "gallery", label: "Gallery" },
];

const scoreTone = (score) => {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-accent";
  return "text-destructive";
};

export default function PhotoStep({
  draft,
  update,
  photos = [],
  gallery = [],
  review,
  reviewing,
  onUpload,
  uploading,
  onPickBest,
  picking,
  removingBg,
  photoMeta,
}) {
  const [source, setSource] = useState("player");
  const fileInput = useRef(null);
  const pool = source === "gallery" ? gallery : photos;
  const zoom = Number(draft.photo_zoom) || 1;
  const pan = Number(draft.photo_offset_y) || 0;
  const panLabel = pan === 0 ? "Centred" : pan < 0 ? `Up ${-pan}` : `Down ${pan}`;

  return (
    <div className="space-y-5">
      <div>
        <p className={LABEL}>Where the photo comes from</p>
        <div className="flex flex-wrap gap-1.5">
          {SOURCES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setSource(option.key)}
              className={cn(
                "border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                source === option.key
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-foreground/65 hover:border-accent"
              )}
            >
              {option.label}
            </button>
          ))}
          {/* A real file input sits over the control: tapping it opens the phone's
              photo picker directly, which a programmatic click on a hidden input
              cannot do on mobile Safari. */}
          <label
            className={cn(
              BTN.ghost,
              "relative cursor-pointer px-2.5 py-1.5 text-[10px]",
              uploading && "pointer-events-none opacity-60"
            )}
          >
            {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
            Upload
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              disabled={uploading}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) onUpload(file);
              }}
            />
          </label>
        </div>
        {photoMeta?.isLowRes ? (
          <p className="mt-2 border border-accent/60 bg-accent/10 px-2.5 py-2 text-[11px] leading-snug text-foreground">
            Tip: This gallery photo is low-res ({photoMeta.width}×{photoMeta.height}px)—upload the original photo here for sharpest 300-DPI printing.
          </p>
        ) : null}
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <p className={LABEL}>Pick a photo</p>
          <button
            type="button"
            onClick={onPickBest}
            disabled={picking || ![...photos, ...gallery].length}
            className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
          >
            {picking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            Coach, choose
          </button>
        </div>
        {pool.length ? (
          <div className="grid grid-cols-4 gap-2">
            {pool.map((photo) => {
              const selected = !draft.photo_uri && draft.image === photo.image;
              return (
                <button
                  key={photo.id || photo.image}
                  type="button"
                  onClick={() => update({ image: photo.image, media: photo.media || "", photo_uri: "" })}
                  title={photo.title}
                  className={cn(
                    "overflow-hidden border transition-colors",
                    selected ? "border-accent" : "border-border hover:border-accent/60"
                  )}
                >
                  <span className="relative block aspect-square overflow-hidden bg-secondary">
                    <Image
                      src={photo.image}
                      alt={photo.title || "Club photo"}
                      fittingType="fill"
                      className="h-full w-full object-cover"
                    />
                    {photo.card_candidate ? (
                      <span className="absolute left-0 top-0 bg-accent px-1 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-accent-foreground">
                        Card pick
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            No photos here yet. Upload one, or tag this athlete in the club gallery.
          </p>
        )}
      </div>

      <div>
        <p className={LABEL}>Crop</p>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(CROPS).map(([key, option]) => (
            <button
              key={key}
              type="button"
              onClick={() => update({ crop: key })}
              className={cn(
                "border px-2 py-2 text-left transition-colors",
                draft.crop === key ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
              )}
            >
              <span className="block text-[11px] font-semibold">{option.label}</span>
              <span className="mt-0.5 block text-[10px] text-muted-foreground">{option.note}</span>
            </button>
          ))}
        </div>
        {draft.crop === "headshot" ? (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {removingBg ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-accent" />
                Removing background to place player on the home diamond…
              </>
            ) : (
              "Headshot mode removes the photo background and composites the player in front of the home field."
            )}
          </p>
        ) : null}
      </div>

      <div>
        <p className={LABEL}>Frame the face</p>
        <div className="space-y-3 border border-border p-3">
          <label className="block">
            <span className="flex items-center justify-between text-[11px] font-semibold">
              Zoom <span className="num text-muted-foreground">{zoom.toFixed(2)}×</span>
            </span>
            <input
              type="range"
              min="1"
              max="2.2"
              step="0.05"
              value={zoom}
              onChange={(event) => update({ photo_zoom: Number(event.target.value) })}
              className="mt-1 w-full"
            />
          </label>
          <label className="block">
            <span className="flex items-center justify-between text-[11px] font-semibold">
              Pan <span className="text-muted-foreground">{panLabel}</span>
            </span>
            <span className="mt-0.5 flex justify-between text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              <span>Pan up</span>
              <span>Centred</span>
              <span>Pan down</span>
            </span>
            <input
              type="range"
              min="-25"
              max="25"
              step="1"
              value={pan}
              onChange={(event) => update({ photo_offset_y: Number(event.target.value) })}
              className="mt-1 w-full"
            />
          </label>
          <button
            type="button"
            onClick={() => update({ photo_zoom: 1, photo_offset_y: 0 })}
            className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
          >
            Reset framing
          </button>
        </div>
      </div>

      <div className="border border-border bg-secondary/40 p-3">
        <p className={LABEL}>Coach's photo review</p>
        {reviewing ? (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Looking at this photo
          </p>
        ) : review ? (
          <div className="space-y-2">
            <div className="flex items-baseline gap-2">
              <span className={cn("num text-2xl font-semibold", scoreTone(review.score))}>{review.score}</span>
              <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">out of 100</span>
            </div>
            <p className="text-[13px] font-medium">{review.verdict}</p>
            {Array.isArray(review.notes) && review.notes.length ? (
              <ul className="space-y-1 text-[12px] leading-relaxed text-muted-foreground">
                {review.notes.map((note, index) => (
                  <li key={index}>· {note}</li>
                ))}
              </ul>
            ) : null}
            {review.crop && review.crop !== draft.crop ? (
              <button
                type="button"
                onClick={() => update({ crop: review.crop })}
                className={cn(BTN.ghost, "px-3 py-1.5 text-[10px]")}
              >
                Use the {CROPS[review.crop]?.label.toLowerCase()} crop
              </button>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Choose a photo and the coach will review it.</p>
        )}
      </div>
    </div>
  );
}