"use client";

import Image from "next/image";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";

import { dismissSystemUpdate } from "@/actions/dismiss-system-update";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PendingSystemUpdate } from "@/data/get-pending-system-update";

import { SystemUpdateIcon } from "./system-update-icon";

interface SystemUpdateDialogProps {
  update: PendingSystemUpdate;
}

/**
 * Modal de novidades, exibido uma vez por atualização.
 *
 * Qualquer forma de fechar (botão, X, Esc, clique fora) conta como visto. O
 * modal some na hora; se a gravação falhar, ele volta no próximo carregamento.
 */
export function SystemUpdateDialog({ update }: SystemUpdateDialogProps) {
  const [open, setOpen] = useState(true);
  const { execute } = useAction(dismissSystemUpdate);

  const handleOpenChange = (next: boolean) => {
    if (next) return;
    setOpen(false);
    execute();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        overlayClassName="bg-transparent backdrop-blur-md"
        className="gap-6 rounded-2xl px-8 py-8 shadow-2xl sm:max-w-[500px] [&>[data-slot=dialog-close]]:top-5 [&>[data-slot=dialog-close]]:right-5 [&>[data-slot=dialog-close]_svg:not([class*='size-'])]:size-5"
      >
        <DialogHeader className="items-center gap-4 text-center sm:text-center">
          <Image
            src="/sidebar-light-logotipo.svg"
            alt="Logotipo Granja Barreto"
            width={176}
            height={36}
            className="dark:hidden"
            priority
          />
          <Image
            src="/sidebar-dark-logotipo.svg"
            alt="Logotipo Granja Barreto"
            width={176}
            height={36}
            className="hidden dark:block"
            priority
          />
          <DialogTitle className="text-xl font-normal">
            Novidades do sistema
          </DialogTitle>
          <DialogDescription className="sr-only">
            Resumo das últimas melhorias do sistema
          </DialogDescription>
        </DialogHeader>

        <ul className="max-h-[50vh] space-y-5 overflow-y-auto px-2">
          {update.description.map((item, index) => (
            <li key={index} className="flex items-start gap-5">
              <SystemUpdateIcon
                name={item.icon}
                className="text-foreground mt-0.5 h-5 w-5 shrink-0"
              />
              <span className="text-sm leading-relaxed">{item.text}</span>
            </li>
          ))}
        </ul>

        <div className="flex justify-center">
          <Button
            className="h-10 rounded-full px-6 font-semibold"
            onClick={() => handleOpenChange(false)}
          >
            Continuar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
