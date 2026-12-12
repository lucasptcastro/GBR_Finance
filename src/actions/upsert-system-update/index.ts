"use server";

import { revalidatePath } from "next/cache";

import { getRole } from "@/data/get-role";
import { db } from "@/db";
import { systemUpdatesTable } from "@/db/schema";
import { protectedActionClient } from "@/lib/next-safe-action";

import { upsertSystemUpdateSchema } from "./schema";

export const upsertSystemUpdate = protectedActionClient
  .inputSchema(upsertSystemUpdateSchema)
  .action(async ({ parsedInput }) => {
    const { role } = await getRole();

    if (role?.slug !== "admin") {
      throw new Error(
        "Unauthorized: You do not have permission to perform this action.",
      );
    }

    await db
      .insert(systemUpdatesTable)
      .values({ ...parsedInput })
      .onConflictDoUpdate({
        target: [systemUpdatesTable.id],
        set: {
          ...parsedInput,
        },
      });

    revalidatePath("/updates");
  });
