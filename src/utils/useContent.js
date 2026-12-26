import { useEffect, useState } from "react";
import { loadContent, preFetcher } from "./dataUtils.jsx";

export default function useContent(title, path, screen, nextScreen) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let active = true;
    setState({ loading: true });
    const showCached = (data) => {
      if (active) setState({ data });
    };
    loadContent(title, path, screen, showCached)
      .then((result) => {
        if (!active) return;
        setState(result);
        if (nextScreen && result.data && !result.offline) {
          preFetcher(result.data.data, nextScreen);
        }
      })
      .catch((error) => {
        console.warn("Unable to load content", error);
        if (active) setState({ data: null });
      });
    return () => {
      active = false;
    };
  }, [title, path, screen, nextScreen, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
