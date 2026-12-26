import { useEffect, useState } from "react";

export const GRID_GAP = 12;
// Web body has 15px margin on each side.
const BODY_MARGIN = 30;

// Use the client width so the grid fits when a scrollbar takes space.
const getAvailableWidth = () => {
  if (typeof document === "undefined") return 0;
  const width =
    document.documentElement.clientWidth ||
    (typeof window !== "undefined" ? window.innerWidth : 0);
  return Math.max(0, width - BODY_MARGIN);
};

export default function useGridLayout(maxColumns = 5) {
  const [available, setAvailable] = useState(getAvailableWidth);

  useEffect(() => {
    const update = () => {
      const next = getAvailableWidth();
      setAvailable((prev) => (prev === next ? prev : next));
    };
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(update)
        : null;
    if (observer) observer.observe(document.documentElement);
    update();
    return () => {
      window.removeEventListener("resize", update);
      if (observer) observer.disconnect();
    };
  }, []);

  const wide = available >= 600;
  const columns = wide
    ? Math.min(maxColumns, Math.max(3, Math.floor(available / 224)))
    : 2;
  const gridWidth = Math.min(available, maxColumns * 300);
  const cardWidth = (gridWidth - GRID_GAP * (columns + 1)) / columns;

  return { columns, cardWidth, wide, gridWidth };
}
