import MascotArt from "./MascotArt";
import SportMark from "@/components/sport/SportMark";

// Dark club banner led by division artwork, used on enrollment and other
// club-branded surfaces that need their own page header.
export default function MascotBanner({ eyebrow, title, intro, art, crest = null, children }) {
  return (
    <section className="relative overflow-hidden">
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(150deg,#8C1D40 0%,#4d0f1f 46%,#0a0a0c 100%)" }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 84% 26%, rgba(201,162,39,0.24), transparent 50%)",
        }}
      />
      <div className="stitch absolute inset-0 opacity-25" />

      <div className="shell relative grid gap-6 py-12 sm:py-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div>
          {eyebrow ? <p className="eyebrow text-[#C9A227]">{eyebrow}</p> : null}
          <h1 className="display mt-3 text-3xl leading-[0.95] text-white sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          {intro ? (
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65">{intro}</p>
          ) : null}
          {children}
        </div>

        <MascotArt
          src={art}
          alt=""
          glow
          glowColor="rgba(201,162,39,0.4)"
          className="mx-auto h-40 w-full max-w-[240px] sm:h-52 lg:h-64"
        />
      </div>

      {crest ? (
        <SportMark
          mark={crest}
          alt="BW Baseball crest"
          className="absolute bottom-5 right-5 hidden h-20 w-20 border border-white/20 sm:flex"
        />
      ) : null}
    </section>
  );
}