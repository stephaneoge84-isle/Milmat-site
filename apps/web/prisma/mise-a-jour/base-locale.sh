#!/bin/bash
# Met à jour une base locale MILMAT OS (par défaut milmat_os) : règles de
# séparation, dossiers, administration, mots de passe provisoires.
# Sauvegarde d'abord, puis applique tout ou rien. Usage local uniquement.
set -euo pipefail
cd "$(dirname "$0")/../drafts"
base="${1:-milmat_os}"
lire() { psql -X -Atq -v ON_ERROR_STOP=1 -d "$base" -c "$1"; }
arret() { echo "ARRÊT : $1 Rien n'a été modifié." >&2; exit 1; }

case "${PGHOST:-local}" in local|localhost|127.0.0.1|/*) ;; *) arret "base distante refusée." ;; esac
[ "$(lire "SELECT count(*) FROM pg_roles WHERE rolname = 'milmat_app' AND NOT rolsuper AND NOT rolbypassrls")" = 1 ] ||
  arret "le rôle milmat_app est absent ou trop puissant."
[ "$(lire "SELECT count(*) FROM pg_policies WHERE schemaname IN ('identity', 'public')")" = 0 ] &&
[ "$(lire "SELECT to_regclass('public.\"Case\"') IS NULL")" = t ] ||
  arret "cette base semble déjà mise à jour, au moins en partie."
[ "$(lire "SELECT count(*) FROM pg_class WHERE relnamespace = 'identity'::regnamespace AND relkind = 'r' AND relrowsecurity")" = 8 ] ||
  arret "la structure du schéma identity n'est pas celle attendue."

umask 077
mkdir -p "$HOME/Sauvegardes-MILMAT"
sauvegarde="$HOME/Sauvegardes-MILMAT/${base}_$(date +%Y-%m-%d_%Hh%M%S).dump"
pg_dump -Fc -d "$base" -f "$sauvegarde"
pg_restore --list "$sauvegarde" > /dev/null
echo "Sauvegarde : $sauvegarde"

comptes="$(lire "SELECT count(*) FROM public.auth_users")"
{
  # Nécessaire à la connexion ; ces tables ne contiennent pas de dossiers.
  echo "GRANT USAGE ON SCHEMA public TO milmat_app;"
  echo "GRANT SELECT, INSERT, UPDATE, DELETE ON public.auth_users, public.auth_sessions, public.auth_accounts, public.auth_verifications TO milmat_app;"
  for fichier in identity-rls-policies cases administration mot-de-passe; do
    grep -vE '^(BEGIN|COMMIT);$' "$fichier.draft.sql"
  done
  # Contrôles avant validation : un échec annule toute la mise à jour.
  cat <<'SQL'
SET LOCAL ROLE milmat_app;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM identity.users) OR EXISTS (SELECT 1 FROM public."Case") THEN
    RAISE EXCEPTION 'Des données sont lisibles sans identité.';
  END IF;
  PERFORM count("mustChangePassword") FROM public.auth_users;
  PERFORM set_config('app.is_admin', 'true', true);
  IF (SELECT count(*) FROM identity.roles WHERE code IN ('client_dirigeant', 'client_lecteur')) <> 2 THEN
    RAISE EXCEPTION 'Les rôles attendus sont absents.';
  END IF;
END $$;
RESET ROLE;
SQL
} | psql -X -q -v ON_ERROR_STOP=1 --single-transaction -d "$base" -f - ||
  arret "la mise à jour a échoué et a été annulée."

[ "$(lire "SELECT count(*) FROM public.auth_users")" = "$comptes" ] || echo "ATTENTION : le nombre de comptes a changé."
echo "Mise à jour réussie."
lire "SELECT 'Comptes : ' || count(*) || ' | administrateurs : ' || count(*) FILTER (WHERE a.role = 'admin')
  || ' | reliés à une identité : ' || count(u.id)
  FROM public.auth_users a
  LEFT JOIN identity.users u ON u.auth_provider = 'local' AND u.auth_subject = a.id"
lire "SELECT 'Règles de protection : ' || count(*) FROM pg_policies WHERE schemaname IN ('identity', 'public')"
