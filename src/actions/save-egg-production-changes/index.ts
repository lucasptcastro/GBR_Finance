"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  eggProductionTable,
  productionItemUsageTable,
  stockMovementsTable,
} from "@/db/schema";
import { protectedActionClient } from "@/lib/next-safe-action";
import {
  assertNonNegativeStock,
  ensureEggTrayItem,
  toUtcDate,
} from "@/lib/stock";

import { saveEggProductionChangesSchema } from "./schema";

export const saveEggProductionChanges = protectedActionClient
  .schema(saveEggProductionChangesSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Tudo ou nada: se um dia falhar (ou faltar estoque), nada é salvo
    await db.transaction(async (tx) => {
      const touchedItemIds = new Set<string>();
      let eggTrayItemId: string | null = null;

      for (const change of data.changes) {
        const date = toUtcDate(change.date);
        const values = Object.fromEntries(
          Object.entries(change.values).filter(([, v]) => v !== undefined),
        ) as typeof change.values;

        if (Object.keys(values).length > 0) {
          // Cria o dia se não existir; senão atualiza só os campos alterados
          const [production] = await tx
            .insert(eggProductionTable)
            .values({ date, ...values })
            .onConflictDoUpdate({
              target: eggProductionTable.date,
              set: { ...values, updatedAt: new Date() },
            })
            .returning({
              id: eggProductionTable.id,
              traysProduced: eggProductionTable.traysProduced,
            });

          // Bandejas fabricadas entram no estoque (um movimento por dia)
          if (values.traysProduced !== undefined) {
            eggTrayItemId ??= await ensureEggTrayItem(tx);
            touchedItemIds.add(eggTrayItemId);
            await tx
              .insert(stockMovementsTable)
              .values({
                itemId: eggTrayItemId,
                date,
                quantity: production.traysProduced,
                source: "production",
                eggProductionId: production.id,
                createdBy: ctx.user.id,
              })
              .onConflictDoUpdate({
                target: stockMovementsTable.eggProductionId,
                set: { quantity: production.traysProduced },
              });
          }
        }

        // Consumo de itens do estoque (ração, bandeja vazia...) sai do estoque
        for (const [itemId, quantity] of Object.entries(change.items ?? {})) {
          touchedItemIds.add(itemId);

          const [usage] = await tx
            .insert(productionItemUsageTable)
            .values({ date, itemId, quantity })
            .onConflictDoUpdate({
              target: [
                productionItemUsageTable.date,
                productionItemUsageTable.itemId,
              ],
              set: { quantity, updatedAt: new Date() },
            })
            .returning({ id: productionItemUsageTable.id });

          await tx
            .insert(stockMovementsTable)
            .values({
              itemId,
              date,
              quantity: -quantity,
              source: "production",
              productionUsageId: usage.id,
              createdBy: ctx.user.id,
            })
            .onConflictDoUpdate({
              target: stockMovementsTable.productionUsageId,
              set: { quantity: -quantity },
            });
        }
      }

      await assertNonNegativeStock(tx, [...touchedItemIds]);
    });

    revalidatePath("/production");
    revalidatePath("/stock");
    revalidatePath("/dashboard");
  });
