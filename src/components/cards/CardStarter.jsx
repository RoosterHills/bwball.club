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
import { Image } from "@/components/ui/image";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useToast } from "@/components/ui/use-toast";
import { teamDisplayName } from "@/lib/selectors";
import { byStage, isYearbookListed } from "@/lib/playerStatus";
import { BTN, INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";
import CardStudio from "@/components/players/CardStudio";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

/** Pride-ritual entry: pick a face, then open the studio — not a cold collection dialog. */
export default function CardStarter({ label = "Press a card", onCreated, className }) {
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
      .filter((row) => isYearbookListed(row) && !row.merged_into)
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
        <DialogContent className="max-w-lg rounded-none border-border">
          <DialogHeader>
            <DialogTitle className="display text-2xl tracking-tight">
              Who gets the collector card?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Pick the athlete. We&apos;ll open the press with their photos and numbers loaded —
              official Big Walnut gold, share-ready when you save to their yearbook.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name…"
              className={cn(INPUT, "pl-9")}
              autoFocus
            />
          </div>

          <div className="max-h-[52vh] space-y-2 overflow-y-auto">
            {loading ? (
              <div className="flex items-center gap-2 px-1 py-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading athletes
              </div>
            ) : roster.length ? (
              roster.map((row) => {
                const portrait = row.card_photo || row.profile_photo || row.photo || "";
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => choose(row)}
                    disabled={Boolean(preparing)}
                    className="flex w-full items-center gap-3 border border-border bg-card p-2.5 text-left transition-colors hover:border-accent disabled:opacity-60"
                  >
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden bg-secondary">
                      {portrait ? (
                        <Image
                          src={portrait}
                          alt=""
                          fittingType="fill"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/50">
                          BW
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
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
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                        Press card
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <p className="px-1 py-4 text-sm text-muted-foreground">No athlete matches that name.</p>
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
