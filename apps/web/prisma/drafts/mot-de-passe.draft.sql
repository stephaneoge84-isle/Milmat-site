-- BROUILLON — à appliquer uniquement sur une base d'essai jetable.
-- Marque les mots de passe provisoires. Les comptes déjà présents ne sont pas
-- concernés ; tout compte créé ensuite doit changer son mot de passe.

BEGIN;
ALTER TABLE public.auth_users ADD COLUMN "mustChangePassword" boolean NOT NULL DEFAULT false;
ALTER TABLE public.auth_users ALTER COLUMN "mustChangePassword" SET DEFAULT true;
COMMIT;
