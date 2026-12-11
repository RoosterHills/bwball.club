import { useCallback, useEffect, useRef, useState } from "react";
import CardFront from "./CardFront";
import CardBack from "./CardBack";
import { cn } from "@/lib/utils";

const LONG_PRESS = 480;

// A card behaves like a real Topps card: tap it and it turns over. Hold it and
// it opens full screen. In a 5:7 binder grid, the landscape (7:5) back sits
// neatly rotated 90deg inside the back sleeve; when uprightBack is true (the
// full-screen viewer), the container expands to 7:5 so the back reads upright.
export default function FlipCard({
  card = {},
  stats = [],
  className = "",
  onOpen,
  flipped,
  onFlippedChange,
  uprightBack = false,
}) {
  const [local, setLocal] = useState(false);
  const showBack = flipped === undefined ? local : flipped;
  const setShowBack = onFlippedChange || setLocal;
  const timer = useRef(null);
  const held = useRef(false);

  const clear = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const press = () => {
    held.current = false;
    if (!onOpen) return;
    clear();
    timer.current = setTimeout(() => {
      held.current = true;
      onOpen();
    }, LONG_PRESS);
  };

  const flip = () => {
    if (held.current) {
      held.current = false;
      return;
    }
    setShowBack(!showBack);
  };

  const key = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      flip();
    }
  };

  if (uprightBack) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`${card.player_name || "Player"} card. Activate to flip.`}
        onClick={flip}
        onKeyDown={key}
        className={cn("w-full select-none cursor-pointer", className)}
      >
        {showBack ? <CardBack card={card} stats={stats} /> : <CardFront card={card} />}
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${card.player_name || "Player"} card. Activate to flip.`}
      onClick={flip}
      onKeyDown={key}
      onPointerDown={press}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      className={cn("flip-scene aspect-[5/7] w-full select-none", className)}
    >
      <div className={cn("flip-inner", showBack && "flip-inner-back")}>
        <div className="flip-face">
          <CardFront card={card} />
        </div>
        <div className="flip-face flip-face-back flex items-center justify-center overflow-hidden">
          <div style={{ width: "140%", transform: "rotate(90deg)" }}>
            <CardBack card={card} stats={stats} />
          </div>
        </div>
      </div>
    </div>
  );
}
