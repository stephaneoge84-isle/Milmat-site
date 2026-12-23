-- BROUILLON — à appliquer uniquement sur une base d'essai jetable.
-- Prérequis : identity-rls-policies.draft.sql, puis cases.draft.sql.
-- Permet à un administrateur MILMAT de créer une entreprise et d'y rattacher
-- des utilisateurs, avec un journal que l'application ne peut ni modifier ni
-- effacer. Être administrateur ne donne aucun accès au contenu des dossiers.

BEGIN;

-- Rôles proposés dans l'écran d'administration.
INSERT INTO identity.permissions (code, description) VALUES
  ('case:read', 'Lire les dossiers de son organisation'),
  ('case:write', 'Créer un dossier et enregistrer des réponses')
ON CONFLICT (code) DO NOTHING;
INSERT INTO identity.roles (code, label, description) VALUES
  ('client_dirigeant', 'Lecture et modification', 'Lit les dossiers, en crée et répond aux questions'),
  ('client_lecteur', 'Lecture seule', 'Lit les dossiers sans pouvoir les modifier')
ON CONFLICT (code) DO NOTHING;
INSERT INTO identity.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM (VALUES
  ('client_dirigeant', 'case:read'),
  ('client_dirigeant', 'case:write'),
  ('client_lecteur', 'case:read')
) AS wanted(role_code, permission_code)
JOIN identity.roles r ON r.code = wanted.role_code
JOIN identity.permissions p ON p.code = wanted.permission_code
ON CONFLICT DO NOTHING;

GRANT INSERT ON identity.organizations, identity.memberships, identity.membership_roles TO milmat_app;
GRANT UPDATE (status, joined_at) ON identity.memberships TO milmat_app;
GRANT DELETE ON identity.membership_roles TO milmat_app;

CREATE POLICY organizations_insert_admin ON identity.organizations
  FOR INSERT TO milmat_app WITH CHECK (identity.is_backend_admin());
CREATE POLICY memberships_insert_admin ON identity.memberships
  FOR INSERT TO milmat_app WITH CHECK (identity.is_backend_admin());
CREATE POLICY memberships_update_admin ON identity.memberships
  FOR UPDATE TO milmat_app USING (identity.is_backend_admin()) WITH CHECK (identity.is_backend_admin());
CREATE POLICY membership_roles_insert_admin ON identity.membership_roles
  FOR INSERT TO milmat_app WITH CHECK (identity.is_backend_admin());
CREATE POLICY membership_roles_delete_admin ON identity.membership_roles
  FOR DELETE TO milmat_app USING (identity.is_backend_admin());

CREATE TABLE public."AuditEvent" (
  id uuid NOT NULL,
  organization_id uuid,
  actor_id uuid,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  metadata jsonb,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY (id),
  CONSTRAINT "AuditEvent_organization_id_fkey" FOREIGN KEY (organization_id)
    REFERENCES identity.organizations(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "AuditEvent_actor_id_fkey" FOREIGN KEY (actor_id)
    REFERENCES identity.users(id) ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "AuditEvent_organization_id_created_at_idx" ON public."AuditEvent" (organization_id, created_at);
CREATE INDEX "AuditEvent_actor_id_created_at_idx" ON public."AuditEvent" (actor_id, created_at);
CREATE INDEX "AuditEvent_resource_type_resource_id_idx" ON public."AuditEvent" (resource_type, resource_id);

-- Ajout et lecture seulement : ni UPDATE, ni DELETE.
GRANT SELECT, INSERT ON public."AuditEvent" TO milmat_app;
ALTER TABLE public."AuditEvent" ENABLE ROW LEVEL SECURITY;
CREATE POLICY audit_select_admin ON public."AuditEvent"
  FOR SELECT TO milmat_app USING (identity.is_backend_admin());
CREATE POLICY audit_insert_admin ON public."AuditEvent"
  FOR INSERT TO milmat_app WITH CHECK (
    identity.is_backend_admin()
    AND EXISTS (
      SELECT 1 FROM identity.users u
      WHERE u.id = actor_id
        AND u.auth_provider = 'local'
        AND u.auth_subject = identity.current_auth_subject()
    )
  );

COMMIT;
