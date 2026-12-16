import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type IdentityTransaction = Prisma.TransactionClient;

type DatabaseContext = {
  /** Better Auth user ID obtained only from a verified server-side session. */
  authSubject: string;
  /** True only after a server-side admin session has been verified. */
  isAdmin?: boolean;
};

/**
 * Sets transaction-local context for RLS.
 * These custom settings are not cryptographic credentials: DATABASE_URL must
 * remain private to the trusted backend; untrusted actors must not connect as
 * milmat_app directly.
 */
export async function withDatabaseContext<T>(
  context: DatabaseContext,
  operation: (tx: IdentityTransaction) => Promise<T>,
): Promise<T> {
  if (!context.authSubject || context.authSubject.length > 128) {
    throw new Error("Invalid authenticated database subject.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw<Array<{ auth_subject: string; is_admin: string }>>`
      SELECT
        set_config('app.auth_subject', ${context.authSubject}, true) AS auth_subject,
        set_config('app.is_admin', ${context.isAdmin ? "true" : "false"}, true) AS is_admin
    `;
    return operation(tx);
  });
}

export async function setDatabaseIdentity(
  tx: IdentityTransaction,
  identityUserId: string,
): Promise<void> {
  await tx.$queryRaw<Array<{ user_id: string }>>`
    SELECT set_config('app.user_id', ${identityUserId}, true) AS user_id
  `;
}
