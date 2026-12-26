import { useEffect, useSyncExternalStore } from "react";

const SCREENS = ["home", "visit", "questions", "prescription", "print"] as const;

export type Screen = (typeof SCREENS)[number];

function readScreen(): Screen {
  const name = window.location.hash.slice(1);
  return SCREENS.find((screen) => screen === name) ?? "home";
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** Kept in the address, so the browser's Back button moves between screens. */
export function goTo(screen: Screen): void {
  window.location.hash = screen;
}

export function useRequestedScreen(): Screen {
  return useSyncExternalStore(subscribe, readScreen, () => "home");
}

export function useScrollToTop(screen: Screen): void {
  useEffect(() => {
    // Braces matter: newer browsers return a value here, which React would call as a cleanup.
    window.scrollTo(0, 0);
  }, [screen]);
}
