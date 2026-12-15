import { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Search, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useToast } from "@/components/ui/use-toast";
import { teamDisplayName } from "@/lib/selectors";
import { byStage } from "@/lib/playerStatus";
import { BTN, INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";
import CardStudio from "@/components/players/CardStudio";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

// Start a card without leaving the card archive: pick the athlete, and the studio
// opens with the Trading Card Coach, their photos and their numbers already there.
export default function CardStarter({ label = "Create a trading card", onCreated, className }) {
  const { items: playersRaw, loading } = useCollection("Player", "sort_order");
  const players = (playersRaw || []).filter((p) => p.allow_trading_cards !== false);
  const { teams, sponsors } = useSiteData();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [preparing, setPreparing] = useState("");
  const [player, setPlayer] = useState(null);
  const [stats, setStats] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [studio, setStudio] = useState(false);

  const roster = useMemo(() => {
    const term = query.trim().toLowerCase();
    return players
      .filter((row) => row.active !== false && !row.merged_into)
      .filter((row) => !term || String(row.name || "").toLowerCase().includes(term))
      .sort(byStage)
      .slice(0, 40);
  }, [players, query]);

  const team = teams.find((row) => row.id === player?.team);

  const choose = async (row) => {
    setPreparing(row.id);
    try {
      const [statRows, tagRows] = await Promise.all([
        base44.entities.PlayerStat.filter({ player: row.id }, { sort: "-created_date", limit: 100 }),
        base44.entities.PlayerPhotoTag.filter({ player: row.id, status: "approved" }, { limit: 40 }),
      ]);
      const profilePhoto = row.card_photo || row.profile_photo || row.photo;
      // Every tagged photo is a card candidate; flagged picks lead the list.
      const tagged = rows(tagRows)
        .filter((tag) => tag.image)
        .sort((a, b) => Number(b.card_candidate === true) - Number(a.card_candidate === true))
        .map((tag) => ({
          id: tag.media || tag.image,
          media: tag.media || "",
          image: tag.image,
          title: tag.media_title || "Club photo",
          card_candidate: Boolean(tag.card_candidate),
        }));
      setStats(rows(statRows));
      setPhotos(
        profilePhoto
          ? [{ id: "profile", media: "", image: profilePhoto, title: "Profile photo" }, ...tagged]
          : tagged
      );
      setPlayer(row);
      setOpen(false);
      setStudio(true);
    } catch {
      toast({
        title: "That player's record didn't open",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setPreparing("");
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn(BTN.accent, className)}>
        <Sparkles className="h-3.5 w-3.5" /> {label}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="display text-2xl tracking-tight">Who is the card for?</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Pick the athlete. The Trading Card Coach opens with their photos, statistics and record
              already loaded.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search players"
              className={cn(INPUT, "pl-9")}
            />
          </div>

          <div className="max-h-[52vh] divide-y divide-border overflow-y-auto border border-border">
            {loading ? (
              <div className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading players
              </div>
            ) : roster.length ? (
              roster.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => choose(row)}
                  disabled={Boolean(preparing)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition-colors hover:bg-secondary/60 disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{row.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {[row.jersey_number ? `#${row.jersey_number}` : "", row.positions || ""]
                        .filter(Boolean)
                        .join(" · ") || "Club player"}
                    </span>
                  </span>
                  {preparing === row.id ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
                  ) : (
                    <span className="eyebrow shrink-0 text-accent">Build</span>
                  )}
                </button>
              ))
            ) : (
              <p className="px-3 py-4 text-sm text-muted-foreground">
                No player matches that name.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <CardStudio
        open={studio}
        onOpenChange={setStudio}
        player={player}
        teamLabel={teamDisplayName(team, sponsors)}
        photos={photos}
        stats={stats}
        onCreated={onCreated}
      />
    </>
  );
}