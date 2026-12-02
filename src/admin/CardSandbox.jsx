import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Sparkles } from "lucide-react";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { CARD_THEMES, CARD_THEME_LIST, CARD_TYPES, cardTypeFor } from "@/lib/cardTemplates";
import { NANO, NANO_LAYERS, NANO_SAFE, CROPS, recommendCrop } from "@/lib/nano";
import { buildCareer } from "@/lib/stats";
import { recommendStatKeys, slotsFromKeys } from "@/lib/cardStats";
import { careerTimeline } from "@/lib/career";
import { useCollection } from "@/hooks/useSiteData";
import CardFront from "@/components/cards/CardFront";
import CardBack from "@/components/cards/CardBack";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const MOCK_PLAYER = {
  id: "mock-player",
  name: "Mock Athlete",
  positions: "SS / RHP",
  jersey_number: "12",
  graduation_year: "2029",
  height: "5'11\"",
  weight: "165",
  bats: "R",
  throws: "R",
  primary_position: "Shortstop",
  secondary_position: "Pitcher",
  school: "Big Walnut",
};

const MOCK_STATS = [
  {
    id: "mock-2026",
    season: "Spring 2026",
    team_name: "Mock Eagles 14U",
    metrics: "AVG: .341\nH: 48\nRBI: 31\nSB: 19\nOPS: .912\nHR: 2",
  },
  {
    id: "mock-2027",
    season: "Spring 2027",
    team_name: "Mock Eagles 16U",
    metrics: "AVG: .318\nH: 52\nRBI: 38\nSB: 24\nOPS: .889\nHR: 4",
  },
];

const CUSTOM_PLACEHOLDER = "AVG: .300\nH: 12\nRBI: 8\nSB: 4\nOPS: .845";

const MODES = [
  { key: "real", label: "Real player" },
  { key: "mock", label: "Mock player" },
  { key: "custom", label: "Custom data" },
];

const Field = ({ label, children, className = "" }) => (
  <label className={cn("min-w-[130px] flex-1", className)}>
    <span className={LABEL}>{label}</span>
    {children}
  </label>
);

// The card sandbox: the whole card system on the Nano canvas, with real, mock or
// custom data, so a design can be tested end to end without touching a single
// athlete's collection. Nothing here ever writes a card.
export default function CardSandbox() {
  const { items: players } = useCollection("Player", "sort_order");
  const { items: teams } = useCollection("Team", "sort_order");
  const { items: media } = useCollection("MediaAsset", "-created_date");

  const [mode, setMode] = useState("real");
  const [playerId, setPlayerId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [cardType, setCardType] = useState("career");
  const [theme, setTheme] = useState("bw_signature");
  const [crop, setCrop] = useState("action");
  const [image, setImage] = useState("");
  const [badges, setBadges] = useState("");
  const [custom, setCustom] = useState(CUSTOM_PLACEHOLDER);
  const [pickedKeys, setPickedKeys] = useState([]);
  const [realStats, setRealStats] = useState([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [testing, setTesting] = useState("");
  const [results, setResults] = useState({});

  const player = useMemo(() => {
    if (mode === "mock") return MOCK_PLAYER;
    if (mode === "custom") return { ...MOCK_PLAYER, id: "custom-player", name: "Custom Athlete" };
    return players.find((item) => item.id === playerId) || players[0] || null;
  }, [mode, players, playerId]);

  const team = teams.find((item) => item.id === teamId) || null;
  const teamLabel =
    mode === "real"
      ? [team?.age_group, team?.name].filter(Boolean).join(" ") || player?.team_name || ""
      : "Mock Eagles 16U";

  useEffect(() => {
    if (mode !== "real" || !player?.id) {
      setRealStats([]);
      return;
    }
    let alive = true;
    setLoadingStats(true);
    base44.entities.PlayerStat.filter({ player: player.id })
      .then((records) => {
        if (!alive) return;
        setRealStats(Array.isArray(records) ? records : records.items || []);
      })
      .catch(() => alive && setRealStats([]))
      .finally(() => alive && setLoadingStats(false));
    return () => {
      alive = false;
    };
  }, [mode, player?.id]);

  const stats = useMemo(() => {
    if (mode === "mock") return MOCK_STATS;
    if (mode === "custom") {
      const metrics = custom.trim();
      return metrics ? [{ id: "custom", season: "Custom", team_name: teamLabel, metrics }] : [];
    }
    return realStats;
  }, [mode, custom, teamLabel, realStats]);

  const career = useMemo(() => buildCareer(stats), [stats]);
  const timeline = useMemo(() => careerTimeline(stats, () => teamLabel), [stats, teamLabel]);

  // Fresh player means fresh picks: start from what the card type suggests.
  useEffect(() => {
    setPickedKeys(recommendStatKeys(career, { positions: player?.positions, cardType }));
  }, [player?.id, cardType, mode, career.length]);

  const slots = useMemo(() => slotsFromKeys(career, pickedKeys), [career, pickedKeys]);
  const photos = useMemo(
    () => media.filter((item) => item.image).slice(0, 12),
    [media]
  );

  const toggleKey = (key) => {
    setPickedKeys((current) => {
      if (current.includes(key)) return current.filter((item) => item !== key);
      if (current.length >= 4) return [...current.slice(1), key];
      return [...current, key];
    });
  };

  const run = async (kind) => {
    if (!player) return;
    setTesting(kind);
    try {
      const payload =
        kind === "photo"
          ? {
              action: "reviewPhoto",
              imageUrl: image,
              name: player.name,
              positions: player.positions || "",
              cardType,
            }
          : kind === "stats"
            ? {
                action: "recommendStats",
                name: player.name,
                positions: player.positions || "",
                cardType,
                favorites: [],
                stats: career.map((entry) => ({
                  key: entry.key,
                  label: entry.label,
                  value: entry.formatted,
                })),
              }
            : {
                action: "reviewCard",
                name: player.name,
                cardType,
                theme: CARD_THEMES[theme].label,
                positions: player.positions || "",
                photoVerdict: results.photo?.verdict || "",
                stats: slots.map((slot) => `${slot.short} ${slot.value}`),
                badges: badges.split(",").map((item) => item.trim()).filter(Boolean),
                seasonCount: timeline.length,
                recruitingReady: Boolean(player.height && player.graduation_year),
              };
      const response = await base44.functions.invoke("cardCoach", payload);
      setResults((current) => ({ ...current, [kind]: response.data || {} }));
    } catch {
      setResults((current) => ({ ...current, [kind]: { error: "The coach could not answer." } }));
    } finally {
      setTesting("");
    }
  };

  const previewCard = {
    card_type: cardType,
    theme,
    image,
    crop,
    player_name: player?.name || "Player",
    team_name: teamLabel,
    positions: player?.positions || "",
    jersey_number: player?.jersey_number || "",
    edition: cardTypeFor(cardType).edition,
    stat_slots: JSON.stringify(slots),
    timeline: JSON.stringify(timeline),
    recruiting: JSON.stringify({
      height: player?.height || "",
      weight: player?.weight || "",
      bats: player?.bats || "",
      throws: player?.throws || "",
      primary: player?.primary_position || player?.positions || "",
      secondary: player?.secondary_position || "",
      grad: player?.graduation_year || "",
      school: player?.school || "",
    }),
    badges,
    qr_data: "",
  };

  return (
    <div className="space-y-6">
      <div className="border border-accent/40 bg-accent/5 p-5">
        <p className="eyebrow text-accent">Card sandbox</p>
        <h3 className="display mt-1 text-2xl leading-none">Test the whole card system</h3>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Every control below renders on the live Nano canvas. Nothing is published, so a design can be
          pushed around freely: no athlete's collection is touched and no card is written.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {MODES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setMode(option.key)}
              className={cn(
                "border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                mode === option.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground/65 hover:border-accent hover:text-accent"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <div className="flex flex-wrap items-end gap-2">
            {mode === "real" ? (
              <Field label="Player">
                <select
                  value={player?.id || ""}
                  onChange={(event) => setPlayerId(event.target.value)}
                  className={`${INPUT} py-2 text-[12px]`}
                >
                  {players.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}

            <Field label="Team">
              <select
                value={teamId}
                onChange={(event) => setTeamId(event.target.value)}
                className={`${INPUT} py-2 text-[12px]`}
                disabled={mode !== "real"}
              >
                <option value="">No team</option>
                {teams.map((item) => (
                  <option key={item.id} value={item.id}>
                    {[item.age_group, item.name].filter(Boolean).join(" ")}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Theme">
              <select
                value={theme}
                onChange={(event) => setTheme(event.target.value)}
                className={`${INPUT} py-2 text-[12px]`}
              >
                {CARD_THEME_LIST.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Card type">
              <select
                value={cardType}
                onChange={(event) => setCardType(event.target.value)}
                className={`${INPUT} py-2 text-[12px]`}
              >
                {CARD_TYPES.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {mode === "custom" ? (
            <label className="block">
              <span className={LABEL}>Custom statistics — one per line</span>
              <textarea
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
                rows={5}
                className={`${INPUT} py-2 font-mono text-[12px]`}
                placeholder={CUSTOM_PLACEHOLDER}
              />
            </label>
          ) : null}

          <div>
            <p className={LABEL}>Photo</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {photos.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setImage(item.image)}
                  className={cn(
                    "aspect-square overflow-hidden border",
                    image === item.image ? "border-accent" : "border-border hover:border-accent/60"
                  )}
                  title={item.title}
                >
                  <Image
                    src={item.image}
                    alt={item.title || ""}
                    fittingType="fill"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={LABEL}>Crop rule</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(CROPS).map(([key, option]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCrop(key)}
                  className={cn(
                    "border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                    crop === key
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-foreground/65 hover:border-accent hover:text-accent"
                  )}
                >
                  {option.label}
                </button>
              ))}
              <span className="self-center text-[10px] text-muted-foreground">
                safe area: {NANO_SAFE[CROPS[crop].safe].label}
              </span>
            </div>
          </div>

          <div>
            <p className={LABEL}>Statistic slots — up to four</p>
            {loadingStats ? (
              <p className="text-xs text-muted-foreground">Reading the vault…</p>
            ) : career.length ? (
              <div className="flex flex-wrap gap-1.5">
                {career.slice(0, 18).map((entry) => (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => toggleKey(entry.key)}
                    className={cn(
                      "border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]",
                      pickedKeys.includes(entry.key)
                        ? "border-accent bg-accent/10 text-accent"
                        : "border-border text-foreground/60 hover:border-accent/60"
                    )}
                  >
                    {entry.metric?.short || entry.label} {entry.formatted}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No statistics for this selection. Switch to mock or custom data to test.
              </p>
            )}
          </div>

          <Field label="Achievement badges — comma separated" className="max-w-md">
            <input
              value={badges}
              onChange={(event) => setBadges(event.target.value)}
              className={`${INPUT} py-2 text-[12px]`}
              placeholder="100 Hit Club, Team Captain"
            />
          </Field>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <CardFront card={previewCard} />
            <CardBack card={previewCard} stats={stats} />
          </div>

          <div className="border border-border bg-card p-3">
            <p className="eyebrow text-muted-foreground/70">Nano canvas</p>
            <p className="num mt-1 text-[11px]">
              {NANO.width} × {NANO.height} · {NANO.dpi} DPI · {NANO.aspect}
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
              Layers
            </p>
            <ul className="mt-1 space-y-0.5">
              {NANO_LAYERS.map((layer) => (
                <li key={layer.key} className="text-[11px] text-muted-foreground">
                  Z{layer.z} · {layer.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border border-border bg-card p-4">
        <p className="eyebrow text-accent">AI testing</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Run the Trading Card Coach against this sandbox card. Nothing is saved.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ["photo", "Review the photo"],
            ["stats", "Recommend statistics"],
            ["review", "Score the card"],
          ].map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              onClick={() => run(kind)}
              disabled={Boolean(testing) || !player}
              className={cn(BTN.ghost, "px-3 py-2 text-[10px]")}
            >
              {testing === kind ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              {label}
            </button>
          ))}
          {results.photo ? (
            <button
              type="button"
              onClick={() => setCrop(recommendCrop(results.photo))}
              className={cn(BTN.accent, "px-3 py-2 text-[10px]")}
            >
              Use the coach's crop
            </button>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {["photo", "stats", "review"].map((kind) => (
            <div key={kind} className="border border-border/70 bg-secondary/40 p-3">
              <p className="eyebrow text-muted-foreground/70">{kind}</p>
              <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words text-[11px] leading-relaxed text-foreground/80">
                {results[kind] ? JSON.stringify(results[kind], null, 2) : "Not run yet."}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}