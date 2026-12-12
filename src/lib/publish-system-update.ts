import { eq } from "drizzle-orm";

import { db } from "@/db";
import { systemUpdatesTable } from "@/db/schema";

import type { SystemUpdatePayload } from "./system-update-content";

export type PublishSystemUpdateResult = {
  status: "created" | "updated";
  id: string;
};

export class SystemUpdateAlreadyPublishedError extends Error {
  constructor(version: string) {
    super(
      `A versão ${version} já está publicada. Use --update para substituir o conteúdo dela.`,
    );
    this.name = "SystemUpdateAlreadyPublishedError";
  }
}

/**
 * Grava uma atualização vinda do arquivo gerado pela IA.
 *
 * A versão é a chave: publicar de novo a mesma versão só é permitido com
 * `allowUpdate`, para que um número de versão errado não sobrescreva o
 * conteúdo de outra atualização. Atualizar não reabre o modal para quem já
 * viu, porque a data de criação não muda.
 */
export async function publishSystemUpdate(
  payload: SystemUpdatePayload,
  { allowUpdate = false }: { allowUpdate?: boolean } = {},
): Promise<PublishSystemUpdateResult> {
  const existing = await db.query.systemUpdatesTable.findFirst({
    where: eq(systemUpdatesTable.version, payload.version),
    columns: { id: true },
  });

  if (existing) {
    if (!allowUpdate) {
      throw new SystemUpdateAlreadyPublishedError(payload.version);
    }

    await db
      .update(systemUpdatesTable)
      .set({ description: payload.items })
      .where(eq(systemUpdatesTable.id, existing.id));

    return { status: "updated", id: existing.id };
  }

  const [created] = await db
    .insert(systemUpdatesTable)
    .values({
      version: payload.version,
      description: payload.items,
    })
    .returning({ id: systemUpdatesTable.id });

  return { status: "created", id: created.id };
}
