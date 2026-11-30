import ClubWatermarks from "@/components/sport/ClubWatermarks";
import SportWatermark from "@/components/sport/SportWatermark";

// Page header. With `art` it becomes a dark club band with the division artwork
// woven into it; without it, the light editorial header stays as before.
export default function PageHeader({ eyebrow, title, intro, children, art = null }) {
  if (!art) {
    return (
      <div className="border-b border-border bg-secondary/30">
        <div className="shell py-10 sm:py-14">
          {eyebrow ? <p className="eyebrow text-accent">{eyebrow}</p> : null}
          <h1 className="display mt-3 text-4xl sm:text-5xl lg:text-[3.6rem]">{title}</h1>
          {intro ? (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {intro}
            </p>
          ) : null}
          {children ? <div className="mt-6">{children}</div> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
      <div className="stitch absolute inset-0 opacity-40" aria-hidden="true" />
      {art === "club" ? (
        <ClubWatermarks opacity={0.14} />
      ) : (
        <SportWatermark
          sport={art}
          art="hero"
          opacity={0.16}
          blend="screen"
          className="-right-10 -top-16 h-[360px] w-[360px]"
        />
      )}
      <div className="shell relative py-10 sm:py-14">
        {eyebrow ? <p className="eyebrow text-accent">{eyebrow}</p> : null}
        <h1 className="display mt-3 text-4xl sm:text-5xl lg:text-[3.6rem]">{title}</h1>
        {intro ? (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-primary-foreground/60 sm:text-[15px]">
            {intro}
          </p>
        ) : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </div>
  );
}