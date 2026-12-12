"use client";

import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import * as React from "react";

import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Tema claro", icon: SunIcon },
  { value: "dark", label: "Tema escuro", icon: MoonIcon },
  { value: "system", label: "Tema do sistema", icon: DesktopIcon },
] as const;

export function ThemeToggle() {
  const { theme, setTheme, mounted } = useTheme();

  return (
    <div role="group" aria-label="Tema" className="flex items-center gap-0.5">
      {OPTIONS.map((option) => {
        // `theme` só tem valor no cliente. Marcar o ativo já na primeira render
        // divergiria do HTML do servidor, que não sabe a preferência salva.
        const isActive = mounted && theme === option.value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={isActive}
            title={option.label}
            className={cn(
              "text-muted-foreground hover:text-foreground flex size-7 items-center justify-center rounded-md transition-colors",
              isActive && "bg-muted text-foreground",
            )}
          >
            <option.icon className="size-4" />
            <span className="sr-only">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
