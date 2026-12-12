"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getRole } from "@/data/get-role";
import { db } from "@/db";
import { systemUpdatesTable } from "@/db/schema";
import { protectedActionClient } from "@/lib/next-safe-action";

import { deleteSystemUpdateSchema } from "./schema";

export const deleteSystemUpdate = protectedActionClient
  .inputSchema(deleteSystemUpdateSchema)
  .action(async ({ parsedInput: { id } }) => {
    const { role } = await getRole();

    if (role?.slug !== "admin") {
      throw new Error(
        "Unauthorized: You do not have permission to perform this action.",
      );
    }

    await db.delete(systemUpdatesTable).where(eq(systemUpdatesTable.id, id));

    revalidatePath("/updates");
  });
