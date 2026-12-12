/**
 * Publica uma atualização do sistema (modal de novidades) a partir de um JSON.
 *
 * Uso:
 *   npm run updates:publish -- system-updates/1.1.0.json --dry-run
 *   npm run updates:publish -- system-updates/1.1.0.json
 *   npm run updates:publish -- system-updates/1.1.0.json --yes      (banco remoto)
 *   npm run updates:publish -- system-updates/1.1.0.json --update   (substitui versão já publicada)
 *
 * O banco é o do DATABASE_URL (.env.local, depois .env, ou variável de ambiente).
 * Fora do localhost, o script exige --yes: o destino aparece antes de gravar.
 *
 * Formato do arquivo: ver `systemUpdatePayloadSchema` em
 * src/lib/system-update-content.ts e a skill `registrar-atualizacao`.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import dotenv from "dotenv";

import {
  SYSTEM_UPDATE_ICONS,
  systemUpdatePayloadSchema,
} from "@/lib/system-update-content";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function fail(message: string): never {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

function describeTarget(databaseUrl: string | undefined) {
  if (!databaseUrl) fail("DATABASE_URL não definida.");
  try {
    const url = new URL(databaseUrl);
    return {
      label: `${url.hostname}:${url.port || "5432"}${url.pathname}`,
      isLocal: LOCAL_HOSTS.has(url.hostname),
    };
  } catch {
    fail("DATABASE_URL inválida.");
  }
}

async function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((arg) => arg.startsWith("--")));
  const [filePath] = args.filter((arg) => !arg.startsWith("--"));

  if (!filePath) {
    fail(
      "Informe o arquivo. Ex.: npm run updates:publish -- system-updates/1.1.0.json",
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(resolve(filePath), "utf-8"));
  } catch (error) {
    fail(`Não foi possível ler ${filePath}: ${(error as Error).message}`);
  }

  const parsed = systemUpdatePayloadSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(raiz)"}: ${issue.message}`)
      .join("\n");
    fail(
      `Arquivo inválido:\n${issues}\n\nÍcones aceitos: ${SYSTEM_UPDATE_ICONS.join(", ")}`,
    );
  }

  const payload = parsed.data;
  const target = describeTarget(process.env.DATABASE_URL);

  console.log(`Versão:  ${payload.version}`);
  console.log("Itens:");
  for (const item of payload.items) {
    console.log(`  [${item.icon}] ${item.text}`);
  }
  console.log(`Banco:   ${target.label}${target.isLocal ? " (local)" : " (REMOTO)"}`);

  if (flags.has("--dry-run")) {
    console.log("\n✓ Arquivo válido. Nada foi gravado (--dry-run).");
    process.exit(0);
  }

  if (!target.isLocal && !flags.has("--yes")) {
    fail("Banco remoto: confira o destino acima e rode de novo com --yes.");
  }

  // Import tardio: o cliente do banco lê DATABASE_URL ao carregar.
  const { publishSystemUpdate } = await import("@/lib/publish-system-update");

  const result = await publishSystemUpdate(payload, {
    allowUpdate: flags.has("--update"),
  });

  console.log(
    result.status === "created"
      ? `\n✓ Atualização ${payload.version} publicada (id ${result.id}).`
      : `\n✓ Atualização ${payload.version} substituída (id ${result.id}). Quem já viu não recebe de novo.`,
  );
  process.exit(0);
}

main().catch((error: Error) => fail(error.message));
