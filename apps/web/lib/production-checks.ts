import { prisma } from "@/lib/prisma";

async function assertProductionSettings() {
  const problems: string[] = [];
  const url = URL.parse(process.env.BETTER_AUTH_URL ?? "");
  const local = url !== null && ["localhost", "127.0.0.1"].includes(url.hostname);
  if (!url || (url.protocol !== "https:" && !local)) problems.push("BETTER_AUTH_URL doit être une adresse https.");
  const secret = process.env.BETTER_AUTH_SECRET ?? "";
  if (secret.length < 32 || secret.startsWith("REPLACE_")) problems.push("BETTER_AUTH_SECRET doit contenir au moins 32 caractères aléatoires.");
  if (!process.env.DATABASE_URL) problems.push("DATABASE_URL est absent.");

  if (problems.length === 0) {
    // Un compte propriétaire ou trop puissant ignorerait la séparation des clients.
    const [role] = await prisma.$queryRaw<{ privileged: boolean; owner: boolean; closed: boolean }[]>`
      SELECT
        (SELECT rolsuper OR rolbypassrls FROM pg_roles WHERE rolname = current_user) AS privileged,
        EXISTS (
          SELECT 1 FROM pg_class
          WHERE relnamespace IN ('public'::regnamespace, 'identity'::regnamespace)
            AND relkind = 'r' AND pg_has_role(current_user, relowner, 'MEMBER')
        ) AS owner,
        NOT EXISTS (
          SELECT 1 FROM pg_class
          WHERE relkind = 'r' AND NOT relrowsecurity
            AND (relnamespace = 'identity'::regnamespace OR (relnamespace = 'public'::regnamespace AND relname IN ('Case', 'CaseAnswer', 'AuditEvent')))
        ) AS closed`;
    if (role.privileged || role.owner) problems.push("DATABASE_URL utilise un compte trop puissant ; utilisez milmat_app.");
    if (!role.closed) problems.push("La séparation des clients n'est pas active sur toutes les tables.");
  }
  if (problems.length > 0) throw new Error(`Démarrage refusé. ${problems.join(" ")}`);
}

/** Refuse de servir l'application si un réglage affaiblit la protection des données. */
export async function enforceProductionSettings() {
  try {
    await assertProductionSettings();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Démarrage refusé.");
    process.exit(1);
  }
}
