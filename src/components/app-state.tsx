import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Currency } from "@/lib/currency";
import type { MatchResult } from "@/lib/catalog";

type AppState = {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  /** Latest Smart Match result, kept for this browser tab only. */
  match: MatchResult | null;
  setMatch: (match: MatchResult | null) => void;
  /** False until saved choices have been read from the browser. */
  ready: boolean;
};

const AppStateContext = createContext<AppState | null>(null);
const CURRENCY_KEY = "medbridge.currency";
const MATCH_KEY = "medbridge.match";

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [match, setMatchState] = useState<MatchResult | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(CURRENCY_KEY) === "PKR") setCurrencyState("PKR");
      const saved = window.sessionStorage.getItem(MATCH_KEY);
      if (saved) setMatchState(JSON.parse(saved) as MatchResult);
    } catch {
      // Storage can be unavailable; the defaults still work.
    }
    setReady(true);
  }, []);

  const setCurrency = useCallback((next: Currency) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_KEY, next);
    } catch {
      // ignore
    }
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
    () => ({ currency, setCurrency, match, setMatch, ready }),
    [currency, setCurrency, match, setMatch, ready],
  );
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppState {
  const state = useContext(AppStateContext);
  if (!state) throw new Error("useAppState must be used inside AppStateProvider");
  return state;
}
