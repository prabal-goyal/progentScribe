import { useSyncExternalStore } from "react";

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const neverChanges = () => () => {};

/** Empty in the prebuilt page, which would otherwise show the day it was built. */
export function useToday(): string {
  return useSyncExternalStore(neverChanges, () => formatDate(new Date()), () => "");
}
