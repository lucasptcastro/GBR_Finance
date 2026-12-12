import { desc, eq, gt } from "drizzle-orm";

import { db } from "@/db";
import { systemUpdatesTable, userTable } from "@/db/schema";
import type { SystemUpdateItem } from "@/lib/system-update-content";

export type PendingSystemUpdate = {
  id: string;
  description: SystemUpdateItem[];
};

/**
 * Atualização que o usuário ainda não viu, se houver.
 *
 * Só a mais recente conta: versões intermediárias que o usuário perdeu não se
 * acumulam no modal. O marco é o último "Continuar"; sem ele, a data de
 * cadastro, para que um usuário novo não receba como novidade o que já
 * existia quando entrou.
 */
export async function getPendingSystemUpdate(
  userId: string,
): Promise<PendingSystemUpdate | null> {
  const user = await db.query.userTable.findFirst({
    where: eq(userTable.id, userId),
    columns: { lastSeenSystemUpdateAt: true, createdAt: true },
  });

  if (!user) return null;

  const seenUntil = user.lastSeenSystemUpdateAt ?? user.createdAt;

  const [update] = await db
    .select({
      id: systemUpdatesTable.id,
      description: systemUpdatesTable.description,
    })
    .from(systemUpdatesTable)
    .where(gt(systemUpdatesTable.createdAt, seenUntil))
    .orderBy(desc(systemUpdatesTable.createdAt))
    .limit(1);

  return update ?? null;
}
