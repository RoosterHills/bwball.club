import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BTN, LABEL } from "@/lib/styles";
import { buildCareer } from "@/lib/stats";
import { careerTimeline } from "@/lib/career";
import { splitLines } from "@/lib/legacy";
import { recommendStatKeys, slotFor, slotsFromKeys } from "@/lib/cardStats";
import { filterStatsForCard, parseSelected, seasonOptionsFrom } from "@/lib/cardSeasonStats";
import { crestFor } from "@/lib/teamCrest";
import { useSiteData } from "@/hooks/useSiteData";
import { APP_ORIGIN, CARD_TYPES, cardTypeFor, legacyStyleFor, themeFor } from "@/lib/cardTemplates";
import { captureCard, downloadCanvas, exportPrintSheet, fileFromCanvas } from "@/lib/cardExport";
import { removePhotoBackground } from "@/lib/photoCutout";
import { inspectPhoto } from "@/lib/photoClarity";
import { getOriginalImageUrl, parseWixMediaUrl } from "@/components/ui/image-helpers";
import CardFront from "@/components/cards/CardFront";
import CardBack from "@/components/cards/CardBack";
import PhotoStep from "@/components/cards/PhotoStep";
import StatsStep from "@/components/cards/StatsStep";
import LookStep from "@/components/cards/LookStep";
import ReviewStep from "@/components/cards/ReviewStep";
import CoachPanel from "@/components/cards/CoachPanel";
import CardShareDialog from "@/components/cards/CardShareDialog";
import { cn } from "@/lib/utils";

const STEPS = ["Type", "Photo", "Stats", "Look", "Review"];

function TypeStep({ draft, onPick }) {
  return (
    <div>
      <p className={LABEL}>What is this card celebrating?</p>
      <div className="grid grid-cols-2 gap-2">
        {CARD_TYPES.map((type) => (
          <button
            key={type.key}
            type="button"
            onClick={() => onPick(type.key)}
            className={cn(
              "border px-2.5 py-2 text-left transition-colors",
              draft.card_type === type.key ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
            )}
          >
            <span className="block text-[11px] font-semibold leading-tight">{type.label}</span>
            <span className="mt-0.5 block text-[10px] leading-snug text-muted-foreground">{type.note}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CardStudio({
  open,
  onOpenChange,
  player,
  teamLabel,
  photos = [],
  stats = [],
  prefill = null,
  onCreated,
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { organization, teams, brands } = useSiteData();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [photoReview, setPhotoReview] = useState(null);
  const [reviewingPhoto, setReviewingPhoto] = useState(false);
  const [cardReview, setCardReview] = useState(null);
  const [reviewingCard, setReviewingCard] = useState(false);
  const [coachNote, setCoachNote] = useState("");
  const [askingCoach, setAskingCoach] = useState(false);
  const [draftingFact, setDraftingFact] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [cutout, setCutout] = useState(null);
  const [photoMeta, setPhotoMeta] = useState(null);
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [previewBack, setPreviewBack] = useState(false);
  const [generated, setGenerated] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [qr, setQr] = useState("");
  const frontRef = useRef(null);
  const backRef = useRef(null);

  // The seasons the creator picked decide every number on the card: the back,
  // the career line, the front stats and the career timeline.
  const selectionKey = draft?.selected_seasons || "";
  const seasonChoices = useMemo(() => seasonOptionsFrom(stats), [stats]);
  const scopedStats = useMemo(
    () => filterStatsForCard({ card_type: draft?.card_type, selected_seasons: selectionKey }, stats),
    [stats, draft?.card_type, selectionKey]
  );
  const career = useMemo(() => buildCareer(scopedStats), [scopedStats]);
  const favorites = useMemo(
    () =>
      String(player?.favorite_stats || "")
        .split(",")
        .map((key) => key.trim())
        .filter(Boolean),
    [player?.favorite_stats]
  );
  const timeline = useMemo(() => careerTimeline(scopedStats, () => teamLabel || ""), [scopedStats, teamLabel]);
  const recruiting = useMemo(
    () => ({
      height: player?.height || "",
      weight: player?.weight || "",
      bats: player?.bats || "",
      throws: player?.throws || "",
      primary: player?.primary_position || player?.positions || "",
      secondary: player?.secondary_position || "",
      grad: player?.graduation_year || "",
      school: player?.school || "",
    }),
    [player]
  );
  const qrTarget = player ? `${APP_ORIGIN}/players/${player.id}` : "";

  const update = useCallback((patch) => setDraft((current) => (current ? { ...current, ...patch } : current)), []);

  // Changing the season selection re-reads every printed statistic from the
  // chosen seasons, so the front and back always agree.
  const applySeasons = useCallback(
    (keys, type = draft?.card_type) => {
      const nextCareer = buildCareer(
        filterStatsForCard({ card_type: type, selected_seasons: JSON.stringify(keys) }, stats)
      );
      setDraft((current) =>
        current
          ? {
              ...current,
              selected_seasons: JSON.stringify(keys),
              stat_slots: (current.stat_slots || []).flatMap((slot) => {
                const next = slotFor(nextCareer, slot.key);
                return next ? [next] : [];
              }),
            }
          : current
      );
    },
    [stats, draft?.card_type]
  );

  // Choosing a card type also sets its season rule: a season card locks to one
  // season (the newest by default), and leaving that type returns to all seasons.
  const chooseType = (key) => {
    update({ card_type: key });
    if (key === "season") {
      applySeasons(seasonChoices[0] ? [seasonChoices[0].key] : [], key);
    } else if (draft?.card_type === "season") {
      applySeasons([], key);
    }
  };

  useEffect(() => {
    if (!open || !player) return;
    const cardType = prefill?.card_type || "career";
    // A season card starts on the newest season; every other card starts on all seasons.
    const latest = seasonOptionsFrom(stats)[0];
    const initialSeasons = cardType === "season" && latest ? [latest.key] : [];
    const initialCareer = buildCareer(
      filterStatsForCard({ card_type: cardType, selected_seasons: JSON.stringify(initialSeasons) }, stats)
    );
    setDraft({
      card_type: cardType,
      theme: "bw_signature",
      image: player.card_photo || photos[0]?.image || player.photo || "",
      media: player.card_photo ? "" : photos[0]?.media || "",
      photo_uri: "",
      crop: "action",
      badges: Array.isArray(prefill?.badges) ? prefill.badges : [],
      accent_color: "",
      selected_seasons: JSON.stringify(initialSeasons),
      photo_zoom: 1,
      photo_offset_y: 0,
      show_front_stats: false,
      grad_year: player.graduation_year || "",
      headline: "",
      back_fact: "",
      stat_slots: slotsFromKeys(
        initialCareer,
        recommendStatKeys(initialCareer, { positions: player.positions, cardType, favorites, sport: player.sport })
      ),
    });
    setStep(prefill ? 1 : 0);
    setPhotoReview(null);
    setCardReview(null);
    setGenerated(null);
    setCoachNote("");
    setQr("");
  }, [open, player?.id]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    base44.entities.MediaAsset.filter({ archived: false }, { sort: "-created_date", limit: 40 })
      .then((result) => {
        const rows = Array.isArray(result) ? result : result.items || [];
        if (alive) {
          setGallery(
            rows
              .filter((row) => row.image)
              .map((row) => ({ id: row.id, media: row.id, image: row.image, title: row.title }))
          );
        }
      })
      .catch(() => alive && setGallery([]));
    return () => {
      alive = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !qrTarget || qr) return;
    base44.functions
      .invoke("cardQr", { target: qrTarget })
      .then((response) => response.data?.dataUrl && setQr(response.data.dataUrl))
      .catch(() => {});
  }, [open, qrTarget, qr]);

  // The coach looks at the chosen photo as soon as it changes.
  const photoKey = draft ? draft.photo_uri || draft.image : "";
  useEffect(() => {
    if (!open || !photoKey) return;
    let alive = true;
    setReviewingPhoto(true);
    setPhotoReview(null);
    base44.functions
      .invoke("cardCoach", {
        action: "reviewPhoto",
        imageUrl: photoKey,
        name: player?.name || "",
        positions: player?.positions || "",
        cardType: draft?.card_type || "career",
      })
      .then((response) => alive && setPhotoReview(response.data || null))
      .catch(() => alive && setPhotoReview(null))
      .finally(() => alive && setReviewingPhoto(false));
    return () => {
      alive = false;
    };
  }, [open, photoKey]);

  // Inspect natural resolution of the selected photo so Step 2 can warn when a
  // small gallery image is picked instead of a full-resolution original.
  const sourceImage = draft?.image || "";
  useEffect(() => {
    if (!open || !sourceImage) {
      setPhotoMeta(null);
      return undefined;
    }
    let alive = true;
    const parsed = parseWixMediaUrl(sourceImage);
    const fullUrl = parsed ? getOriginalImageUrl(sourceImage, parsed) : sourceImage;
    inspectPhoto(fullUrl).then((meta) => {
      if (alive) setPhotoMeta(meta);
    });
    return () => {
      alive = false;
    };
  }, [open, sourceImage]);

  // When Headshot crop is selected, automatically remove the photo background
  // in the browser so the player composites cleanly in front of the home field.
  const isHeadshotCrop = draft?.crop === "headshot";
  useEffect(() => {
    if (!open || !isHeadshotCrop || !sourceImage) {
      setCutout(null);
      setRemovingBg(false);
      return undefined;
    }
    let alive = true;
    const parsed = parseWixMediaUrl(sourceImage);
    const fullUrl = parsed ? getOriginalImageUrl(sourceImage, parsed) : sourceImage;
    setRemovingBg(true);
    removePhotoBackground(fullUrl)
      .then((result) => {
        if (alive) setCutout(result);
      })
      .finally(() => {
        if (alive) setRemovingBg(false);
      });
    return () => {
      alive = false;
    };
  }, [open, isHeadshotCrop, sourceImage]);

  const runCardReview = async () => {
    if (!draft) return;
    setReviewingCard(true);
    try {
      const response = await base44.functions.invoke("cardCoach", {
        action: "reviewCard",
        name: player?.name || "",
        cardType: draft.card_type,
        theme: themeFor(draft.theme).label,
        positions: player?.positions || "",
        photoVerdict: photoReview?.verdict || "",
        stats: (draft.stat_slots || []).map((slot) => `${slot.short} ${slot.value}`),
        badges: draft.badges || [],
        seasonCount: timeline.length,
        recruitingReady: Boolean(player?.height && player?.graduation_year),
      });
      setCardReview(response.data || null);
    } catch {
      toast({ title: "The coach couldn't review the card", variant: "destructive" });
    } finally {
      setReviewingCard(false);
    }
  };

  useEffect(() => {
    if (open && step === 4 && !cardReview && !reviewingCard) runCardReview();
  }, [open, step]);

  const askCoachStats = async () => {
    setAskingCoach(true);
    try {
      const response = await base44.functions.invoke("cardCoach", {
        action: "recommendStats",
        name: player?.name || "",
        positions: player?.positions || "",
        cardType: draft.card_type,
        favorites,
        stats: career.map((entry) => ({ key: entry.key, label: entry.label, value: entry.formatted })),
      });
      const keys = (response.data?.picks || [])
        .map((pick) => pick.key)
        .filter((key) => career.some((entry) => entry.key === key));
      if (keys.length) update({ stat_slots: slotsFromKeys(career, keys) });
      setCoachNote(response.data?.note || "");
    } catch {
      toast({ title: "The coach couldn't pick the numbers", variant: "destructive" });
    } finally {
      setAskingCoach(false);
    }
  };

  const draftFactWithCoach = async () => {
    if (!draft || !player) return;
    setDraftingFact(true);
    try {
      const response = await base44.functions.invoke("cardCoach", {
        action: "draftFact",
        name: player.name || "",
        teamName: teamLabel || "",
        positions: player.positions || "",
        cardType: draft.card_type,
        season: timeline[timeline.length - 1]?.season || player.season || "",
        gradYear: draft.grad_year || player.graduation_year || "",
        stats: (draft.stat_slots || []).map((slot) => `${slot.short}: ${slot.value}`),
        badges: draft.badges || [],
      });
      if (response.data?.fact) {
        update({ back_fact: response.data.fact });
      }
    } catch {
      toast({ title: "The coach couldn't draft a fact right now", variant: "destructive" });
    } finally {
      setDraftingFact(false);
    }
  };

  const uploadPhoto = async (file) => {
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri });
      update({ photo_uri: file_uri, image: signed_url, media: "" });
    } catch {
      toast({ title: "That photo couldn't be uploaded", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  // "Generate from the best available photo": the coach compares the first few
  // photos already on file and picks the strongest for a card front.
  const pickBestPhoto = async () => {
    const pool = [...photos, ...gallery].slice(0, 4);
    if (!pool.length) return;
    setPickingPhoto(true);
    try {
      const response = await base44.functions.invoke("cardCoach", {
        action: "bestPhoto",
        name: player?.name || "",
        positions: player?.positions || "",
        cardType: draft.card_type,
        candidates: pool.map((photo) => ({ image: photo.image, title: photo.title })),
      });
      const index = Number(response.data?.index) || 1;
      const chosen = pool[index - 1] || pool[0];
      update({ image: chosen.image, media: chosen.media || "", photo_uri: "" });
      if (response.data?.reason) toast({ title: "Coach's pick", description: response.data.reason });
    } catch {
      toast({ title: "The coach couldn't compare the photos", variant: "destructive" });
    } finally {
      setPickingPhoto(false);
    }
  };

  const generate = async () => {
    if (!draft || !player) return;
    setSaving(true);
    try {
      let front_uri = "";
      let back_uri = "";
      let savedPhotoUri = draft.photo_uri || "";
      try {
        if (draft.crop === "headshot" && cutout?.blob) {
          const cutoutFile = new File([cutout.blob], "headshot-cutout.png", { type: "image/png" });
          savedPhotoUri = (await base44.integrations.Core.UploadPrivateFile({ file: cutoutFile })).file_uri;
        }
        const [frontCanvas, backCanvas] = await Promise.all([
          captureCard(frontRef.current, 2),
          captureCard(backRef.current, 2),
        ]);
        const [frontFile, backFile] = await Promise.all([
          fileFromCanvas(frontCanvas, "front.png"),
          fileFromCanvas(backCanvas, "back.png"),
        ]);
        if (frontFile) {
          front_uri = (await base44.integrations.Core.UploadPrivateFile({ file: frontFile })).file_uri;
        }
        if (backFile) {
          back_uri = (await base44.integrations.Core.UploadPrivateFile({ file: backFile })).file_uri;
        }
      } catch {
        // The card still saves without the archived print files.
      }

      const type = cardTypeFor(draft.card_type);
      const slots = draft.stat_slots || [];
      const crest = crestFor({ team: player.team, team_name: teamLabel }, { organization, teams, brands });
      const record = await base44.entities.TradingCard.create({
        player: player.id,
        player_name: player.name,
        card_type: draft.card_type,
        theme: draft.theme,
        style: legacyStyleFor(draft.theme),
        accent_color: draft.accent_color,
        media: draft.media || "",
        image: savedPhotoUri ? "" : draft.image,
        photo_uri: savedPhotoUri,
        crop: draft.crop,
        badges: (draft.badges || []).join(","),
        stat_slots: JSON.stringify(slots),
        timeline: JSON.stringify(timeline),
        recruiting: JSON.stringify(recruiting),
        team: player.team || "",
        team_name: teamLabel || "",
        sport: player.sport || "",
        season: timeline[timeline.length - 1]?.season || player.season || "",
        jersey_number: player.jersey_number || "",
        positions: player.positions || "",
        stats_snapshot: slots.map((slot) => `${slot.short}: ${slot.value}`).join("\n"),
        honors: splitLines(player.awards)[0] || splitLines(player.achievements)[0] || "",
        edition: type.edition,
        qr_target: qrTarget,
        qr_data: qr,
        front_uri,
        back_uri,
        card_score: cardReview?.overall || 0,
        selected_seasons: draft.selected_seasons || "[]",
        photo_zoom: Number(draft.photo_zoom) || 1,
        photo_offset_y: Number(draft.photo_offset_y) || 0,
        show_front_stats: Boolean(draft.show_front_stats),
        grad_year: draft.grad_year || "",
        headline: draft.headline || "",
        back_fact: draft.back_fact || "",
        team_logo: crest.logo || "",
        team_color: crest.color || "",
        generated_by_email: user?.email || "",
      });

      setGenerated(record);
      onCreated?.();
      toast({
        title: "Saved to yearbook",
        description: `${player.name} · ${type.edition} — share to GameChanger or print for the locker.`,
      });
      setShareOpen(true);
    } catch {
      toast({ title: "The card couldn't be saved", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const download = async (kind, scale = 3) => {
    const slug = String(player?.name || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    try {
      if (kind === "back") {
        downloadCanvas(await captureCard(backRef.current, scale), `${slug}-back.png`);
        return;
      }
      downloadCanvas(await captureCard(frontRef.current, scale), `${slug}-${kind}.png`);
    } catch {
      toast({
        title: "That export didn't work",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    }
  };

  const printSheet = async () => {
    if (printing) return;
    setPrinting(true);
    const slug = String(player?.name || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    try {
      await exportPrintSheet(frontRef.current, backRef.current, `${slug}-print-sheet.pdf`);
      toast({
        title: "Print sheet ready",
        description: "8.5×11 cardstock PDF saved (Page 1: Fronts, Page 2: Backs).",
      });
    } catch {
      toast({ title: "Print sheet failed", description: "Try again in a moment.", variant: "destructive" });
    } finally {
      setPrinting(false);
    }
  };

  if (!draft || !player) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Card studio</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  const previewCard = {
    ...draft,
    player_name: player.name || "",
    team_name: teamLabel || "",
    positions: player.positions || "",
    jersey_number: player.jersey_number || "",
    edition: cardTypeFor(draft.card_type).edition,
    stat_slots: JSON.stringify(draft.stat_slots || []),
    timeline: JSON.stringify(timeline),
    recruiting: JSON.stringify(recruiting),
    badges: (draft.badges || []).join(","),
    qr_data: qr,
    team: player.team || "",
    cutout_image: draft.crop === "headshot" ? cutout?.objectUrl || "" : "",
  };

  const coachContext = {
    name: player.name || "",
    positions: player.positions || "",
    cardType: draft.card_type,
    availableStats: career.slice(0, 20).map((entry) => `${entry.metric?.short || entry.label} ${entry.formatted}`),
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] max-w-6xl overflow-y-auto rounded-none border-border">
        <DialogHeader className="space-y-2 text-left">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Official press · Big Walnut gold
          </p>
          <DialogTitle className="display text-2xl leading-tight sm:text-3xl">
            Press an official Big Walnut collector card
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            {player.name}
            {teamLabel ? ` · ${teamLabel}` : ""}
          </p>
        </DialogHeader>

        <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
          <div className="order-2 space-y-4 lg:order-1">
            <div className="flex flex-wrap gap-1.5">
              {STEPS.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(index)}
                  className={cn(
                    "border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                    step === index
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border text-foreground/65 hover:border-accent hover:text-accent"
                  )}
                >
                  {index + 1}. {label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-[240px_minmax(0,1fr)]">
              <div className="order-2 mx-auto w-full max-w-[300px] space-y-2.5 sm:order-1 sm:max-w-none">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                    Live press preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewBack((current) => !current)}
                    className="border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/75 transition-colors hover:border-accent hover:text-accent"
                  >
                    Flip {previewBack ? "to Front" : "to Back"}
                  </button>
                </div>
                <div className="relative bg-primary p-2.5 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.55)]">
                  <div
                    className="pointer-events-none absolute inset-0 opacity-40"
                    style={{
                      background:
                        "radial-gradient(ellipse at 30% 20%, hsl(var(--accent) / 0.45), transparent 55%)",
                    }}
                  />
                  <div className="relative border border-accent/35 bg-background">
                    {previewBack ? (
                      <CardBack card={previewCard} stats={stats} />
                    ) : (
                      <CardFront card={previewCard} />
                    )}
                  </div>
                </div>
              </div>

              <div className="order-1 min-w-0 sm:order-2">
                {step === 0 ? <TypeStep draft={draft} onPick={chooseType} /> : null}
                {step === 1 ? (
                  <PhotoStep
                    draft={draft}
                    update={update}
                    photos={photos}
                    gallery={gallery}
                    review={photoReview}
                    reviewing={reviewingPhoto}
                    onUpload={uploadPhoto}
                    uploading={uploading}
                    onPickBest={pickBestPhoto}
                    picking={pickingPhoto}
                    removingBg={removingBg}
                    photoMeta={photoMeta}
                  />
                ) : null}
                {step === 2 ? (
                  <StatsStep
                    draft={draft}
                    update={update}
                    career={career}
                    favorites={favorites}
                    seasonChoices={seasonChoices}
                    selectedSeasons={parseSelected(draft.selected_seasons)}
                    onSeasons={(keys) => applySeasons(keys)}
                    singleSeason={draft.card_type === "season"}
                    onAskCoach={askCoachStats}
                    asking={askingCoach}
                    coachNote={coachNote}
                  />
                ) : null}
                {step === 3 ? (
                  <LookStep
                    draft={draft}
                    update={update}
                    onDraftFact={draftFactWithCoach}
                    draftingFact={draftingFact}
                  />
                ) : null}
                {step === 4 ? (
                  <ReviewStep
                    review={cardReview}
                    reviewing={reviewingCard}
                    onReview={runCardReview}
                    onGenerate={generate}
                    saving={saving}
                    generated={generated}
                    onDownload={download}
                    onPrintSheet={printSheet}
                    printing={printing}
                    previewBack={previewBack}
                    onTogglePreview={() => setPreviewBack((current) => !current)}
                    onShare={() => setShareOpen(true)}
                  />
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep((current) => Math.max(0, current - 1))}
                disabled={step === 0}
                className={cn(BTN.ghost, "px-3 py-2 text-[10px]")}
              >
                <ChevronLeft className="h-3 w-3" /> Back
              </button>
              <button
                type="button"
                onClick={() => setStep((current) => Math.min(STEPS.length - 1, current + 1))}
                disabled={step === STEPS.length - 1}
                className={cn(BTN.primary, "px-4 py-2 text-[10px]")}
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Coach stays optional — pride preview is the emotional center. */}
          <div className="order-1 space-y-3 lg:order-2">
            <button
              type="button"
              onClick={() => setCoachOpen((v) => !v)}
              className="w-full border border-border bg-card px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-accent hover:text-accent"
            >
              {coachOpen ? "Hide card coach" : "Ask the card coach"}
            </button>
            {coachOpen ? (
              <CoachPanel context={coachContext} />
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                Flip the live preview as you build. When it looks like locker material, hit Make the
                card and share it straight to GameChanger.
              </p>
            )}
          </div>
        </div>

        {/* Full-resolution offscreen Nano export nodes: 750×1050 Front, 1050×750 Back (×2 = 1500×2100 / 2100×1500) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 flex gap-6"
          style={{ left: -12000 }}
        >
          <div ref={frontRef} style={{ width: 750 }}>
            <CardFront card={previewCard} />
          </div>
          <div ref={backRef} style={{ width: 1050 }}>
            <CardBack card={previewCard} stats={stats} />
          </div>
        </div>

        <CardShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          card={generated || previewCard}
          getNode={() => frontRef.current}
        />
      </DialogContent>
    </Dialog>
  );
}