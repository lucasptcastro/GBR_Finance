"use client";

import { useTheme as useNextTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function useTheme() {
  const { theme, setTheme, systemTheme, resolvedTheme } = useNextTheme();
  // true só no cliente após a hidratação; no servidor (e na hidratação) é false
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return {
    theme,
    setTheme,
    systemTheme,
    resolvedTheme: resolvedTheme || "dark", // Fallback para dark se ainda não resolvido
    mounted,
  };
}
