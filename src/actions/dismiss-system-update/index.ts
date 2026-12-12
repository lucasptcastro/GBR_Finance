"use server";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { userTable } from "@/db/schema";
import { protectedActionClient } from "@/lib/next-safe-action";

/** Marca o modal de novidades como visto pelo usuário da sessão. */
export const dismissSystemUpdate = protectedActionClient.action(
  async ({ ctx }) => {
    await db
      .update(userTable)
      .set({ lastSeenSystemUpdateAt: new Date() })
      .where(eq(userTable.id, ctx.user.id));
  },
);
