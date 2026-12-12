import { headers } from "next/headers";
import {
  createSafeActionClient,
  DEFAULT_SERVER_ERROR_MESSAGE,
} from "next-safe-action";

import { auth } from "./auth";

/**
 * Erro de regra de negócio cuja mensagem pode ser exibida ao usuário
 * (ex.: "Estoque insuficiente"). Outros erros continuam com a mensagem genérica.
 */
export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActionError";
  }
}

function handleServerError(error: Error): string {
  if (error instanceof ActionError) return error.message;
  console.error("Action error:", error.message);
  return DEFAULT_SERVER_ERROR_MESSAGE;
}

export const actionClient = createSafeActionClient({ handleServerError });

// middleware para verificar se o usuário está autenticado
export const protectedActionClient = createSafeActionClient({
  handleServerError,
}).use(async ({ next }) => {
  // Obtém a sessão do usuário
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Verifica se o usuário está autenticado
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  // Se estiver autenticado, permite continuar com a ação e passa a sessão do usuário para o contexto
  return next({ ctx: { user: session.user } });
});
