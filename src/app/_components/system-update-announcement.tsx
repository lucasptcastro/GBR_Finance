import { getPendingSystemUpdate } from "@/data/get-pending-system-update";

import { SystemUpdateDialog } from "./system-update-dialog";

interface SystemUpdateAnnouncementProps {
  userId: string;
}

/** Busca a novidade pendente do usuário e abre o modal, se houver. */
export async function SystemUpdateAnnouncement({
  userId,
}: SystemUpdateAnnouncementProps) {
  const update = await getPendingSystemUpdate(userId);

  if (!update) return null;

  // key: uma versão nova reabre o modal mesmo sem remontar o layout.
  return <SystemUpdateDialog key={update.id} update={update} />;
}
