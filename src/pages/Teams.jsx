import { useMemo, useState } from "react";
import PageHeader from "@/components/site/PageHeader";
import TeamCard from "@/components/site/TeamCard";
import TeamFilters from "@/components/teams/TeamFilters";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import { useSiteData } from "@/hooks/useSiteData";
import { brandFor } from "@/lib/brand";
import { nextEventFor } from "@/lib/selectors";

const yearOf = (label) => (String(label || "").match(/\b(19|20)\d{2}\b/) || [""])[0];
const uniq = (values) => Array.from(new Set(values.filter(Boolean))).sort();
const EMPTY_FILTERS = { program: "", season: "", ageGroup: "", year: "" };

export default function Teams() {
  const { teams, brands, sports, sponsors, events, loading } = useSiteData();
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const options = useMemo(
    () => ({
      programs: sports.map((sport) => ({ value: sport.id, label: sport.name })),
      seasons: uniq(teams.map((team) => team.season)).map((value) => ({ value, label: value })),
      ageGroups: uniq(teams.map((team) => team.age_group)).map((value) => ({ value, label: value })),
      years: uniq(teams.map((team) => yearOf(team.season)))
        .sort()
        .reverse()
        .map((value) => ({ value, label: value })),
    }),
    [sports, teams]
  );

  const shown = useMemo(
    () =>
      teams.filter((team) => {
        if (filters.program && team.sport !== filters.program) return false;
        if (filters.season && team.season !== filters.season) return false;
        if (filters.ageGroup && team.age_group !== filters.ageGroup) return false;
        if (filters.year && yearOf(team.season) !== filters.year) return false;
        return true;
      }),
    [teams, filters]
  );

  const filtered = Object.values(filters).some(Boolean);

  return (
    <div>
      <PageHeader
        art="baseball"
        eyebrow="Team directory"
        title="Every team in the club"
        intro="Browse the Eagles and BW Ball Club teams by program, season, age group and year. Each team hub holds its schedule, roster, live stream, photos and coaches."
      />

      <div className="shell py-8 sm:py-10">
        <TeamFilters
          filters={filters}
          options={options}
          onChange={setFilters}
          onClear={() => setFilters(EMPTY_FILTERS)}
          active={filtered}
        />

        <div className="mt-6 flex items-baseline justify-between gap-3 border-b border-border pb-3">
          <p className="eyebrow text-muted-foreground">
            {loading
              ? "Loading teams"
              : `${shown.length} ${shown.length === 1 ? "team" : "teams"}${
                  filtered ? ` of ${teams.length}` : ""
                }`}
          </p>
          <p className="eyebrow text-muted-foreground/60">Big Walnut Ball Club</p>
        </div>

        {loading ? (
          <LoadingBlock label="Loading teams" />
        ) : shown.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((team) => (
              <TeamCard
                key={team.id}
                team={team}
                brand={brandFor(team, brands)}
                sponsors={sponsors}
                nextEvent={nextEventFor(events, team.id)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyBlock sport="baseball">
              No teams match those filters yet. Try clearing one, or check back as new teams are added.
            </EmptyBlock>
          </div>
        )}
      </div>
    </div>
  );
}