import { useEffect, useState } from "react";

export const GRID_GAP = 12;
// Web body has 15px margin on each side.
const BODY_MARGIN = 30;

const getAvailableWidth = () =>
  typeof window === "undefined"
    ? 0
    : Math.max(0, window.innerWidth - BODY_MARGIN);

export default function useGridLayout(maxColumns = 5) {
  const [available, setAvailable] = useState(getAvailableWidth);

  useEffect(() => {
    const handleResize = () => setAvailable(getAvailableWidth());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const wide = available >= 600;
  const columns = wide
    ? Math.min(maxColumns, Math.max(3, Math.floor(available / 224)))
    : 2;
  const gridWidth = Math.min(available, maxColumns * 300);
  const cardWidth = (gridWidth - GRID_GAP * (columns + 1)) / columns;

  return { columns, cardWidth, wide, gridWidth };
}
