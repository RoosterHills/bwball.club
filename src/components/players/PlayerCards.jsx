import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Plus, Save } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { exportCardAlbum } from "@/lib/cardExport";
import { cn } from "@/lib/utils";
import { BTN } from "@/lib/styles";
import { fmtDate } from "@/lib/format";
import { achievementsFor, cardOpportunities, nextAchievement, resolveRules } from "@/lib/achievements";
import { collectionSummary, filterCards, inCareerOrder } from "@/lib/cardCollection";
import { useCardDeleteAccess } from "@/hooks/useCardDeleteAccess";
import CardTile from "@/components/cards/CardTile";
import CardViewer from "@/components/cards/CardViewer";
import CardFilters, { EMPTY_FILTERS } from "@/components/players/CardFilters";
import AchievementStrip from "@/components/players/AchievementStrip";
import CardStudio from "./CardStudio";

// The player's trophy case: every card ever generated, in career order, with the
// achievements the vault has unlocked and the cards still waiting to be made.
export default function PlayerCards({
  cards = [],
  player,
  teamLabel,
  sport,
  photos,
  stats = [],
  milestones = [],
  milestoneRules = [],
  onReload,
}) {
  const [open, setOpen] = useState(false);
  const [prefill, setPrefill] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [saving, setSaving] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [localCards, setLocalCards] = useState(null);
  const nodes = useRef(new Map());
  const { toast } = useToast();
  const { canDeleteCard } = useCardDeleteAccess();

  // Prefer optimistic local removals; resync when the parent reloads the shelf.
  useEffect(() => {
    setLocalCards(null);
  }, [cards]);

  const shelf = localCards || cards;

  // Which numbers this athlete's team celebrates is a coach's decision, so the
  // rules come from the team's milestone list rather than from the club defaults.
  const rules = useMemo(
    () => resolveRules(milestoneRules, player?.team || ""),
    [milestoneRules, player?.team]
  );
  const awarded = useMemo(() => milestones.map((item) => item.title), [milestones]);
  const achievements = useMemo(
    () => achievementsFor(stats, { rules, awarded }),
    [stats, rules, awarded]
  );
  const opportunities = useMemo(() => cardOpportunities(shelf, achievements), [shelf, achievements]);
  const next = useMemo(() => nextAchievement(achievements), [achievements]);
  const summary = useMemo(() => collectionSummary(shelf), [shelf]);
  const visible = useMemo(() => inCareerOrder(filterCards(shelf, filters)), [shelf, filters]);

  const create = (opportunity = null) => {
    setPrefill(
      opportunity ? { card_type: opportunity.cardType, badges: [opportunity.badge] } : null
    );
    setOpen(true);
  };

  const handleDeleted = (card) => {
    setLocalCards((cur) => (cur || cards).filter((item) => item.id !== card.id));
    onReload?.();
  };

  const register = (id, node) => {
    if (node) nodes.current.set(id, node);
    else nodes.current.delete(id);
  };

  // The whole shelf in one file, so a family can keep the collection without
  // saving a card at a time.
  const saveCollection = async () => {
    const shelf = visible.map((card) => nodes.current.get(card.id)).filter(Boolean);
    if (!shelf.length) return;
    setSaving(true);
    try {
      const slug = String(player?.name || "bw-ball-club").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await exportCardAlbum(shelf, `${slug}-cards.pdf`);
      toast({
        title: "Collection saved",
        description: `${shelf.length} card${shelf.length === 1 ? "" : "s"} saved to your device as one file.`,
      });
    } catch {
      toast({
        title: "That export didn't work",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const span = summary.firstYear
    ? summary.firstYear === summary.latestYear
      ? summary.firstYear
      : `${summary.firstYear}–${summary.latestYear}`
    : "—";

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-accent">Card collection</p>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Every card ever generated for this athlete, kept forever in career order. Cards are never
            overwritten: each one is a moment in the record.
          </p>
        </div>
        <button type="button" onClick={() => create()} className={BTN.primary}>
          <Plus className="h-3.5 w-3.5" /> Create a card
        </button>
      </div>

      <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
        {[
          ["Cards", summary.total],
          ["Seasons", summary.seasons],
          ["Badges", summary.badges],
          ["Years", span],
        ].map(([label, value]) => (
          <div key={label} className="bg-card px-3 py-3">
            <p className="eyebrow text-muted-foreground/70">{label}</p>
            <p className="num mt-1 text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <AchievementStrip
        achievements={achievements}
        opportunities={opportunities}
        next={next}
        playerName={player?.name || "This athlete"}
        onGenerate={create}
      />

      {shelf.length ? (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="display text-xl tracking-tight">The shelf</h3>
            <div className="flex items-center gap-2">
              <span className="eyebrow text-muted-foreground/70">
                {visible.length} of {shelf.length}
              </span>
              <button
                type="button"
                onClick={saveCollection}
                disabled={saving || !visible.length}
                className={cn(BTN.ghost, "px-3 py-2 text-[10px]")}
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save the collection
              </button>
            </div>
          </div>
          <div className="mt-3">
            <CardFilters cards={shelf} value={filters} onChange={setFilters} />
          </div>

          {visible.length ? (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visible.map((card, index) => (
                <CardTile
                  key={card.id}
                  card={card}
                  stats={stats}
                  onNode={register}
                  onOpen={() => setViewerIndex(index)}
                  canDelete={canDeleteCard(card, player)}
                  onDeleted={handleDeleted}
                />
              ))}
            </div>
          ) : (
            <p className="mt-5 border border-dashed border-border bg-card/50 px-5 py-8 text-center text-sm text-muted-foreground">
              No cards match these filters yet.
            </p>
          )}
        </section>
      ) : (
        <p className="border border-dashed border-border bg-card/50 px-5 py-8 text-center text-sm text-muted-foreground">
          The shelf is empty. Build the first card from a photo already in the club archive.
        </p>
      )}

      {milestones.length ? (
        <section>
          <h3 className="display text-xl tracking-tight">Milestones on the record</h3>
          <ul className="mt-3 border border-border bg-card">
            {milestones.slice(0, 6).map((milestone) => (
              <li
                key={milestone.id}
                className="flex items-baseline justify-between gap-3 border-b border-border/60 px-4 py-2.5 last:border-0"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{milestone.title}</span>
                  {milestone.description ? (
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {milestone.description}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
                  {milestone.milestone_date ? fmtDate(milestone.milestone_date) : milestone.season || ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <CardViewer
        cards={visible}
        index={viewerIndex ?? 0}
        open={viewerIndex !== null}
        onOpenChange={(open) => {
          if (!open) setViewerIndex(null);
        }}
        onIndexChange={setViewerIndex}
        statsFor={() => stats}
      />

      <CardStudio
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) setPrefill(null);
        }}
        player={player}
        teamLabel={teamLabel}
        sport={sport}
        photos={photos}
        stats={stats}
        prefill={prefill}
        onCreated={onReload}
      />
    </div>
  );
}