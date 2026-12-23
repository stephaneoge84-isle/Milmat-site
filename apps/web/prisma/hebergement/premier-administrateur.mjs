/**
 * Crée le tout premier compte administrateur d'une base neuve.
 * À lancer une fois, avec le compte propriétaire de la base :
 *   DATABASE_URL=… node prisma/hebergement/premier-administrateur.mjs adresse@exemple.fr "Prénom Nom"
 */
import { randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";

const [email = "", name = ""] = process.argv.slice(2).map((value) => value.trim());
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
  console.error('Usage : node prisma/hebergement/premier-administrateur.mjs adresse@exemple.fr "Prénom Nom"');
  process.exit(1);
}

const prisma = new PrismaClient({ log: [] });
try {
  if ((await prisma.authUser.count()) > 0) {
    console.error("Cette base contient déjà un compte : rien n'a été créé.");
    process.exitCode = 1;
  } else {
    const id = randomUUID();
    const password = randomBytes(12).toString("base64url");
    await prisma.authUser.create({
      data: {
        id,
        name,
        email: email.toLowerCase(),
        role: "admin",
        mustChangePassword: true,
        accounts: {
          create: { id: randomUUID(), accountId: id, providerId: "credential", password: await hashPassword(password) },
        },
      },
    });
    console.log(`Compte administrateur créé : ${email.toLowerCase()}`);
    console.log(`Mot de passe provisoire (affiché une seule fois) : ${password}`);
  }
} finally {
  await prisma.$disconnect();
}
