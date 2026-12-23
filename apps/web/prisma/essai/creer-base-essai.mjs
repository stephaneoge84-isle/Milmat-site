/**
 * Crée une base d'essai jetable, avec deux entreprises fictives.
 * Ne touche jamais à une base existante : s'arrête si milmat_os_essai ou
 * .env.local existe déjà. Voir prisma/essai/README.md.
 */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";

const DATABASE = "milmat_os_essai";
const APP_ROLE = "milmat_essai_app";
const secret = (bytes) => randomBytes(bytes).toString("hex");

const adminUrl = new URL(process.env.ESSAI_ADMIN_URL ?? `postgresql://${userInfo().username}@localhost:5432/postgres`);
if (!["localhost", "127.0.0.1"].includes(adminUrl.hostname)) throw new Error("Base locale uniquement.");
if (existsSync(".env.local")) throw new Error(".env.local existe déjà : rien n'a été modifié.");

const ownerUrl = new URL(adminUrl);
ownerUrl.pathname = `/${DATABASE}`;
const connect = (url) => new PrismaClient({ datasourceUrl: String(url), log: [] });
const prismaCli = (args, input) =>
  execFileSync("npx", ["prisma", ...args], {
    input,
    env: { ...process.env, DATABASE_URL: String(ownerUrl) },
    stdio: ["pipe", "ignore", "inherit"],
  });
const runSql = (sql) => prismaCli(["db", "execute", "--stdin", "--url", String(ownerUrl)], sql);
const runFile = (file) => prismaCli(["db", "execute", "--file", file, "--url", String(ownerUrl)]);

const appPassword = secret(18);
const admin = connect(adminUrl);
try {
  const [{ found }] = await admin.$queryRaw`SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = ${DATABASE}) AS found`;
  if (found) throw new Error(`La base ${DATABASE} existe déjà : rien n'a été modifié.`);
  const roles = (await admin.$queryRaw`SELECT rolname::text AS name FROM pg_roles WHERE rolname IN ('milmat_app', ${APP_ROLE})`).map((r) => r.name);
  if (!roles.includes("milmat_app")) await admin.$executeRawUnsafe("CREATE ROLE milmat_app NOLOGIN");
  // Compte propre à l'essai : le mot de passe de milmat_app n'est ni lu ni changé.
  await admin.$executeRawUnsafe(`${roles.includes(APP_ROLE) ? "ALTER" : "CREATE"} ROLE ${APP_ROLE} LOGIN PASSWORD '${appPassword}'`);
  await admin.$executeRawUnsafe(`GRANT milmat_app TO ${APP_ROLE}`);
  await admin.$executeRawUnsafe(`CREATE DATABASE ${DATABASE}`);
} finally {
  await admin.$disconnect();
}

// Reproduit l'état attendu de milmat_os (identity et Better Auth, sans table
// de dossiers), puis applique les brouillons SQL dans l'ordre.
prismaCli(["db", "push", "--skip-generate"]);
runSql(`
  DROP TABLE public."CaseAnswer", public."CaseParticipant", public."DocumentVersion", public."Document",
    public."Case", public."Consent", public."AuditEvent";
  DROP TYPE public."CaseStatus", public."ParticipantRole", public."DocumentStatus";
  ALTER TABLE public.auth_users DROP COLUMN "mustChangePassword";
  ALTER TABLE identity.users ENABLE ROW LEVEL SECURITY;
  ALTER TABLE identity.profiles ENABLE ROW LEVEL SECURITY;
  ALTER TABLE identity.organizations ENABLE ROW LEVEL SECURITY;
  ALTER TABLE identity.memberships ENABLE ROW LEVEL SECURITY;
  ALTER TABLE identity.roles ENABLE ROW LEVEL SECURITY;
  ALTER TABLE identity.permissions ENABLE ROW LEVEL SECURITY;
  ALTER TABLE identity.membership_roles ENABLE ROW LEVEL SECURITY;
  ALTER TABLE identity.role_permissions ENABLE ROW LEVEL SECURITY;
  GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.auth_users, public.auth_sessions, public.auth_accounts, public.auth_verifications TO milmat_app;
`);
runFile("prisma/drafts/identity-rls-policies.draft.sql");
runFile("prisma/drafts/cases.draft.sql");
runFile("prisma/drafts/administration.draft.sql");
runFile("prisma/drafts/mot-de-passe.draft.sql");

const accounts = [
  { key: "a", name: "Artisan Exemple", organization: "Menuiserie Exemple (fictive)" },
  { key: "b", name: "Commerce Exemple", organization: "Boutique Exemple (fictive)" },
  { key: "admin", name: "Admin Essai", admin: true },
].map((account) => ({ ...account, email: `essai-${account.key}@example.com`, password: secret(8) }));

const owner = connect(ownerUrl);
try {
  const role = await owner.role.findUniqueOrThrow({ where: { code: "client_dirigeant" } });
  for (const { key, name, email, password, organization, admin: isAdmin } of accounts) {
    const id = `essai-${key}`;
    await owner.authUser.create({
      data: {
        id, name, email, emailVerified: true, role: isAdmin ? "admin" : "user", mustChangePassword: false,
        accounts: { create: { id: `${id}-compte`, accountId: id, providerId: "credential", password: await hashPassword(password) } },
      },
    });
    await owner.identityUser.create({
      data: {
        authProvider: "local", authSubject: id, email, emailVerified: true, status: "active",
        profile: { create: { firstName: name.split(" ")[0], lastName: name.split(" ")[1] } },
        ...(organization && {
          memberships: {
            create: {
              organization: { create: { name: organization, organizationType: "business" } },
              roles: { create: { roleId: role.id } },
            },
          },
        }),
      },
    });
  }
} finally {
  await owner.$disconnect();
}

const appUrl = new URL(ownerUrl);
appUrl.username = APP_ROLE;
appUrl.password = appPassword;
writeFileSync(".env.local", [
  "# Base d'essai jetable, créée par npm run essai:base. Ne pas envoyer sur GitHub.",
  `DATABASE_URL="${appUrl}"`,
  'BETTER_AUTH_URL="http://localhost:3000"',
  `BETTER_AUTH_SECRET="${secret(32)}"`,
  'BETTER_AUTH_TRUSTED_ORIGINS="http://localhost:3000,http://localhost:3001"',
  "",
].join("\n"), { mode: 0o600 });

console.log(`\nBase d'essai ${DATABASE} prête. Comptes fictifs :\n`);
for (const { organization, email, password } of accounts) console.log(`  ${organization ?? "Administrateur MILMAT (essai)"}\n    e-mail : ${email}\n    mot de passe : ${password}\n`);
console.log("Lancez « npm run dev », puis ouvrez l'adresse affichée, suivie de /connexion\n");
