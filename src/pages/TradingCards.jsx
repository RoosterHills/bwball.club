import { Link } from "react-router-dom";
import { useCollection } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import AdminBreadcrumbs from "@/components/admin/AdminBreadcrumbs";
import CardFront from "@/components/cards/CardFront";
import CardStarter from "@/components/cards/CardStarter";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import { BTN } from "@/lib/styles";

export default function TradingCards() {
  const { items: cards, loading, reload } = useCollection("TradingCard", "-created_date");
  const { isAdmin } = useMembership();
  const live = cards.filter((card) => card.player);

  return (
    <div className="shell py-8 sm:py-10">
      <AdminBreadcrumbs
        items={[{ label: "My club", to: "/dashboard" }, { label: "Trading cards" }]}
      />

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-accent">Club archive</p>
          <h1 className="display mt-2 text-4xl leading-none sm:text-5xl">Trading cards</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Every card is built from a player's permanent record, their featured statistics and a
            photo from the club archive. Pick a player and the Trading Card Coach walks you through
            the photo, the numbers and the look.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CardStarter onCreated={reload} />
          {isAdmin ? (
            <Link to="/players" className={BTN.ghost}>
              Player records
            </Link>
          ) : null}
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Loading cards" />
      ) : live.length ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {live.map((card) => (
            <Link key={card.id} to={`/players/${card.player}`} className="lift block">
              <CardFront card={card} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyBlock>
            No cards yet. Choose a player above and the coach will build the first one.
          </EmptyBlock>
        </div>
      )}
    </div>
  );
}