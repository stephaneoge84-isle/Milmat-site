import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { prisma } from "./prisma";

const trustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Adresses du répartiteur de l'hébergeur : nécessaires pour limiter les essais de connexion par visiteur.
const trustedProxies = (process.env.BETTER_AUTH_TRUSTED_PROXIES ?? "")
  .split(",")
  .map((proxy) => proxy.trim())
  .filter(Boolean);

export const auth = betterAuth({
  appName: "MILMAT OS",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  user: {
    modelName: "AuthUser",
    additionalFields: {
      // Vrai pour tout compte créé par un administrateur ; jamais modifiable par une requête.
      mustChangePassword: { type: "boolean", required: false, defaultValue: true, input: false },
    },
  },
  session: {
    modelName: "AuthSession",
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  account: {
    modelName: "AuthAccount",
  },
  verification: {
    modelName: "AuthVerification",
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/change-password") {
        if (ctx.body?.newPassword === ctx.body?.currentPassword) {
          throw new APIError("BAD_REQUEST", { code: "SAME_PASSWORD", message: "Le nouveau mot de passe doit être différent." });
        }
        return { context: { body: { ...ctx.body, revokeOtherSessions: true } } };
      }
      if (ctx.path?.startsWith("/admin/")) {
        const session = await getSessionFromCtx(ctx);
        if (session?.user.mustChangePassword) {
          throw new APIError("FORBIDDEN", { code: "PASSWORD_CHANGE_REQUIRED", message: "Changez d'abord votre mot de passe provisoire." });
        }
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      const { returned } = ctx.context;
      if (returned instanceof Error) return;
      if (ctx.path === "/change-password") {
        const { user } = returned as { user: { id: string } };
        await prisma.authUser.update({ where: { id: user.id }, data: { mustChangePassword: false } });
      }
      if (ctx.path === "/admin/set-user-password") {
        const id = String(ctx.body.userId);
        await prisma.authUser.update({ where: { id }, data: { mustChangePassword: true } });
        await prisma.authSession.deleteMany({ where: { userId: id } });
      }
    }),
  },
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
  ],
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    ipAddress: { trustedProxies },
  },
});
