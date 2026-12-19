import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MatchResult } from "@/lib/catalog";

type AppState = {
  /** Latest Smart Match result, kept for this browser tab only. */
  match: MatchResult | null;
  setMatch: (match: MatchResult | null) => void;
  /** False until saved choices have been read from the browser. */
  ready: boolean;
};

const AppStateContext = createContext<AppState | null>(null);
const MATCH_KEY = "medbridge.match";

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [match, setMatchState] = useState<MatchResult | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(MATCH_KEY);
      if (saved) setMatchState(JSON.parse(saved) as MatchResult);
    } catch {
      // Storage can be unavailable; the defaults still work.
    }
    setReady(true);
  }, []);

  const setMatch = useCallback((next: MatchResult | null) => {
    setMatchState(next);
    try {
      if (next) window.sessionStorage.setItem(MATCH_KEY, JSON.stringify(next));
      else window.sessionStorage.removeItem(MATCH_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(
    () => ({ match, setMatch, ready }),
    [match, setMatch, ready],
  );
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppState {
  const state = useContext(AppStateContext);
  if (!state) throw new Error("useAppState must be used inside AppStateProvider");
  return state;
}
