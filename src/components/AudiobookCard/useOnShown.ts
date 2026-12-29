import { useContext, useEffect, useRef } from "preact/hooks";
import { CardContext } from "@components/CardContext";
import { CARD_CONNECTED_EVENT } from "@constants";

/**
 * Runs when the card is back on screen. Home Assistant takes cards out of the
 * page when you leave a view, which sends everything in them back to the top.
 */
export const useOnShown = (callback: () => void) => {
  const { rootElement } = useContext(CardContext);
  const latest = useRef(callback);
  latest.current = callback;

  useEffect(() => {
    const run = () => latest.current();
    let wasShown = false;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const isShown = contentRect.height > 0;
      if (isShown && !wasShown) run();
      wasShown = isShown;
    });
    const card = rootElement.querySelector("ha-card");
    if (card) observer.observe(card);
    // Moving a card doesn't change its size
    rootElement.addEventListener(CARD_CONNECTED_EVENT, run);
    return () => {
      observer.disconnect();
      rootElement.removeEventListener(CARD_CONNECTED_EVENT, run);
    };
  }, [rootElement]);
};
