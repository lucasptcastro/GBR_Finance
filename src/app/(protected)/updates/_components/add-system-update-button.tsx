"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";

import { UpsertSystemUpdateDialog } from "./upsert-system-update-dialog";

export const AddSystemUpdateButton = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-md font-medium">
          Adicionar atualização
          <PlusIcon />
        </Button>
      </DialogTrigger>
      <UpsertSystemUpdateDialog
        isOpen={isOpen}
        onSuccess={() => setIsOpen(false)}
      />
    </Dialog>
  );
};
