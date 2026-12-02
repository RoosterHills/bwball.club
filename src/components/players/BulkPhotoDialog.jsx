import { useEffect, useState } from "react";
import { Loader2, Sparkles, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useRoster } from "@/hooks/useRoster";
import { useAuth } from "@/lib/AuthContext";
import { BTN } from "@/lib/styles";
import PhotoContext from "@/components/players/bulk/PhotoContext";
import RosterChips from "@/components/players/bulk/RosterChips";
import PhotoBatchGrid from "@/components/players/bulk/PhotoBatchGrid";
import PhotoTagger from "@/components/players/bulk/PhotoTagger";
import PhotoAlbumPicker from "@/components/players/bulk/PhotoAlbumPicker";

const MAX_PHOTOS = 100;
const AI_LIMIT = 10;

const titleFrom = (name) => {
  const cleaned = String(name || "")
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return cleaned || "Club photo";
};

const makeItem = (file, players) => ({
  key: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
  file,
  preview: URL.createObjectURL(file),
  players,
  custom: false,
  shot_type: "action",
  card_candidate: false,
  recruiting_candidate: false,
});

// Team-first photo import: pick the program, team and season, and every photo in
// the batch inherits them. Athletes come from the roster already on file, so a
// coach tags a whole album by tapping chips instead of typing names.
export default function BulkPhotoDialog({ open, onOpenChange, player, onSaved }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { teams, sports } = useSiteData();
  const { items: seasons } = useCollection("Season", "sort_order");
  const { items: albumRows } = useCollection("PhotoAlbum", "sort_order");

  const [sportId, setSportId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [seasonId, setSeasonId] = useState("");
  const [albumId, setAlbumId] = useState("");
  const [batchTags, setBatchTags] = useState([]);
  const [batchPlayers, setBatchPlayers] = useState([]);
  const [items, setItems] = useState([]);
  const [activeKey, setActiveKey] = useState("");
  const [aiNotes, setAiNotes] = useState({});
  const [aiAssist, setAiAssist] = useState(true);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  // The roster is the one already on the team record.
  const { players: roster, loading: rosterLoading } = useRoster(open ? teamId : "");

  // The dialog opens on the athlete's own team, with that athlete pre-tagged.
  useEffect(() => {
    if (!open) return;
    setSportId(player?.sport || "");
    setTeamId(player?.team || "");
    setSeasonId("");
    setAlbumId("");
    setBatchTags([]);
    setBatchPlayers(player?.id ? [player.id] : []);
    setItems([]);
    setActiveKey("");
    setAiNotes({});
    setProgress({ done: 0, total: 0 });
    setPhase("");
  }, [open, player?.id, player?.sport, player?.team]);

  // The batch roster follows every photo that has not been tagged by hand.
  useEffect(() => {
    setItems((current) =>
      current.map((item) => (item.custom ? item : { ...item, players: batchPlayers }))
    );
  }, [batchPlayers]);

  const albums = albumRows.filter((row) => row.active !== false);
  const album = albums.find((row) => row.id === albumId) || null;
  const team = teams.find((row) => row.id === teamId);
  const teamLabel = [team?.age_group, team?.name].filter(Boolean).join(" ") || team?.name || "";
  const seasonLabel = seasons.find((row) => row.id === seasonId)?.name || "";
  const galleryName = teamLabel ? [teamLabel, seasonLabel || "General gallery"].join(" · ") : "";
  const activeItem = items.find((item) => item.key === activeKey) || null;
  const uploading = busy && progress.total > 0;

  const changeContext = ({ sportId: nextSport, teamId: nextTeam, seasonId: nextSeason }) => {
    if (nextSport !== undefined) {
      setSportId(nextSport);
      setTeamId("");
      setSeasonId("");
      setBatchPlayers([]);
      return;
    }
    if (nextTeam !== undefined) {
      setTeamId(nextTeam);
      setBatchPlayers(player?.id && player?.team === nextTeam ? [player.id] : []);
      return;
    }
    if (nextSeason !== undefined) setSeasonId(nextSeason);
  };

  const add = (fileList) => {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    setItems((current) => {
      const room = MAX_PHOTOS - current.length;
      if (room <= 0) {
        toast({
          title: `Up to ${MAX_PHOTOS} photos per batch`,
          description: "Upload these, then start the next batch.",
        });
        return current;
      }
      if (files.length > room) {
        toast({
          title: `Up to ${MAX_PHOTOS} photos per batch`,
          description: `${files.length - room} were left out.`,
        });
      }
      return [...current, ...files.slice(0, room).map((file) => makeItem(file, batchPlayers))];
    });
  };

  const remove = (key) => {
    setItems((current) => {
      const target = current.find((item) => item.key === key);
      if (target) URL.revokeObjectURL(target.preview);
      return current.filter((item) => item.key !== key);
    });
    if (activeKey === key) setActiveKey("");
  };

  const updateItem = (key, patch) =>
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item))
    );

  const upload = async () => {
    if (!items.length || busy) return;
    if (!teamId && !albumId) {
      toast({
        title: "Choose a team or an album first",
        description: "That is how every photo reaches the right roster or the right folder.",
        variant: "destructive",
      });
      return;
    }

    setBusy(true);
    const uploaded = [];
    let failed = 0;
    let aiUsed = 0;

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      setProgress({ done: index, total: items.length });
      setPhase("Uploading");
      try {
        const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: item.file });
        let players = item.players;
        let shotType = item.shot_type;

        if (aiAssist && aiUsed < AI_LIMIT && roster.length) {
          aiUsed += 1;
          setPhase("AI reviewing");
          try {
            const response = await base44.functions.invoke("suggestPhotoTags", {
              image_url: file_url,
              roster: roster.map((row) => ({
                id: row.id,
                name: row.name,
                jersey_number: row.jersey_number || "",
              })),
            });
            const found = response.data?.players || [];
            if (found.length) {
              players = [...new Set([...players, ...found])];
              const names = found
                .map((id) => roster.find((row) => row.id === id)?.name)
                .filter(Boolean);
              setAiNotes((current) => ({
                ...current,
                [item.key]: `I detected ${names.join(", ")}${response.data?.athlete_count ? ` · ${response.data.athlete_count} athletes in frame` : ""}`,
              }));
            }
            if (response.data?.photo_type) shotType = response.data.photo_type;
          } catch {
            // A suggestion never blocks the upload.
          }
        }

        uploaded.push({
          url: file_url,
          title: titleFrom(item.file.name),
          players,
          shot_type: shotType,
          card_candidate: item.card_candidate,
          recruiting_candidate: item.recruiting_candidate,
        });
      } catch {
        failed += 1;
      }
    }

    setProgress({ done: items.length, total: items.length });
    setPhase("Saving");

    if (!uploaded.length) {
      toast({
        title: "Those photos didn't upload",
        description: "Try again, or add fewer at a time.",
        variant: "destructive",
      });
      setBusy(false);
      setPhase("");
      return;
    }

    try {
      const response = await base44.functions.invoke("addPlayerPhotos", {
        player_id: player?.id || "",
        team_id: teamId,
        sport_id: sportId,
        season_id: seasonId,
        season_name: seasonLabel,
        gallery: galleryName,
        album_id: albumId,
        album_name: album?.name || "",
        tags: batchTags,
        photos: uploaded,
      });
      const added = response.data?.added ?? uploaded.length;
      toast({
        title: `${uploaded.length} ${uploaded.length === 1 ? "photo" : "photos"} added`,
        description: `${added} athlete ${added === 1 ? "tag" : "tags"} created${
          failed ? ` · ${failed} couldn't be uploaded` : ""
        }.`,
      });
      items.forEach((item) => URL.revokeObjectURL(item.preview));
      setItems([]);
      onOpenChange(false);
      onSaved?.();
    } catch {
      toast({
        title: "The photos uploaded but didn't reach the roster",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
      setPhase("");
      setProgress({ done: 0, total: 0 });
    }
  };

  return (
    <Dialog open={open} onOpenChange={busy ? undefined : onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="display text-2xl tracking-tight">Add photos</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            Choose the team and album, tag the roster with a tap, and every picture lands in the club gallery
            and each tagged athlete's collection, recruiting page and card builder.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[64vh] space-y-4 overflow-y-auto pr-1">
          <PhotoContext
            sports={sports}
            teams={teams}
            seasons={seasons}
            sportId={sportId}
            teamId={teamId}
            seasonId={seasonId}
            uploaderName={user?.full_name || user?.email || ""}
            disabled={busy}
            onChange={changeContext}
          />

          <PhotoAlbumPicker
            albums={albums}
            albumId={albumId}
            tags={batchTags}
            disabled={busy}
            onChange={(patch) => {
              if (patch.albumId !== undefined) setAlbumId(patch.albumId);
              if (patch.tags) setBatchTags(patch.tags);
            }}
          />

          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <p className="eyebrow text-muted-foreground">Who is in these photos?</p>
              <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
                applies to every photo
              </span>
            </div>
            {teamId ? (
              <RosterChips
                players={roster}
                selected={batchPlayers}
                loading={rosterLoading}
                onChange={setBatchPlayers}
              />
            ) : (
              <p className="border border-dashed border-border bg-card/50 px-3 py-3 text-[11px] text-muted-foreground">
                Pick a team and its roster loads here.
              </p>
            )}
          </div>

          <label
            className={`relative flex w-full cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-border bg-secondary/40 px-5 py-8 text-center transition-colors hover:border-accent ${
              busy ? "pointer-events-none opacity-60" : ""
            }`}
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
            ) : (
              <Upload className="h-5 w-5 text-accent" />
            )}
            <span className="text-sm font-semibold">
              {uploading
                ? `${phase} ${Math.min(progress.done + 1, progress.total)} of ${progress.total}`
                : "Choose photos from this device"}
            </span>
            <span className="text-[11px] text-muted-foreground">
              Select many at once, up to {MAX_PHOTOS}.
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={busy}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              onChange={(event) => {
                add(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {items.length ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="eyebrow text-muted-foreground">{items.length} ready to add</p>
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
                  Tap a photo to tag it by hand
                </p>
              </div>
              <PhotoBatchGrid
                items={items}
                activeKey={activeKey}
                onSelect={setActiveKey}
                onRemove={remove}
                disabled={busy}
              />
              {activeItem ? (
                <PhotoTagger
                  item={activeItem}
                  roster={roster}
                  rosterLoading={rosterLoading}
                  aiNote={aiNotes[activeItem.key]}
                  onUpdate={(patch) => updateItem(activeItem.key, patch)}
                  onClose={() => setActiveKey("")}
                />
              ) : null}
            </div>
          ) : null}

          <label className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              checked={aiAssist}
              disabled={busy}
              onChange={(event) => setAiAssist(event.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--accent))]"
            />
            <span className="flex items-start gap-1">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
              Let the AI coach read the first {AI_LIMIT} photos and suggest which athletes are in
              them. You can adjust every suggestion before it saves.
            </span>
          </label>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Photos are stored publicly — anyone with the link can open them. If a profile has no
            photo yet, its first tagged picture becomes the profile photo.
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => onOpenChange(false)} disabled={busy} className={BTN.ghost}>
            Cancel
          </button>
          <button
            type="button"
            onClick={upload}
            disabled={busy || !items.length}
            className={BTN.accent}
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {items.length
              ? `Add ${items.length} ${items.length === 1 ? "photo" : "photos"}`
              : "Add photos"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}