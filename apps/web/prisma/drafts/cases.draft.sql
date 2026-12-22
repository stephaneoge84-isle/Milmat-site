-- BROUILLON — à appliquer uniquement sur une base d'essai jetable.
-- Prérequis : schéma identity, puis identity-rls-policies.draft.sql.
-- Crée les dossiers et leurs réponses, puis les règles de séparation :
-- une organisation n'est lisible que par ses membres actifs qui disposent
-- de la permission case:read, et modifiable qu'avec case:write.
-- Même limite que le brouillon identity : ces règles supposent que seul le
-- serveur MILMAT OS peut ouvrir une connexion SQL (voir ADR-002).

BEGIN;

CREATE TYPE public."CaseStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING', 'CLOSED', 'ARCHIVED');

CREATE TABLE public."Case" (
  id uuid NOT NULL,
  organization_id uuid NOT NULL,
  created_by_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL,
  status public."CaseStatus" NOT NULL DEFAULT 'OPEN',
  qualified_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz(6) NOT NULL,
  CONSTRAINT "Case_pkey" PRIMARY KEY (id),
  CONSTRAINT "Case_organization_id_fkey" FOREIGN KEY (organization_id)
    REFERENCES identity.organizations(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Case_created_by_id_fkey" FOREIGN KEY (created_by_id)
    REFERENCES identity.users(id) ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "Case_organization_id_status_updated_at_idx" ON public."Case" (organization_id, status, updated_at);
CREATE INDEX "Case_created_by_id_idx" ON public."Case" (created_by_id);

CREATE TABLE public."CaseAnswer" (
  case_id uuid NOT NULL,
  question_id text NOT NULL,
  position integer NOT NULL,
  question text NOT NULL,
  reason text NOT NULL,
  answer text NOT NULL DEFAULT '',
  updated_at timestamptz(6) NOT NULL,
  CONSTRAINT "CaseAnswer_pkey" PRIMARY KEY (case_id, question_id),
  CONSTRAINT "CaseAnswer_case_id_fkey" FOREIGN KEY (case_id)
    REFERENCES public."Case"(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Droits minimaux : aucune suppression, et l'organisation, l'auteur et le
-- texte des questions ne sont plus modifiables après création.
GRANT SELECT, INSERT ON public."Case", public."CaseAnswer" TO milmat_app;
GRANT UPDATE (title, description, status, qualified_at, updated_at) ON public."Case" TO milmat_app;
GRANT UPDATE (answer, updated_at) ON public."CaseAnswer" TO milmat_app;

CREATE FUNCTION identity.has_organization_permission(target_organization uuid, permission_code text)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM identity.users u
    JOIN identity.memberships m ON m.user_id = u.id AND m.status = 'active'
    JOIN identity.organizations o ON o.id = m.organization_id AND o.status = 'active'
    JOIN identity.membership_roles mr ON mr.membership_id = m.id
    JOIN identity.role_permissions rp ON rp.role_id = mr.role_id
    JOIN identity.permissions p ON p.id = rp.permission_id
    WHERE u.auth_provider = 'local'
      AND u.auth_subject = identity.current_auth_subject()
      AND u.status = 'active'
      AND m.organization_id = target_organization
      AND p.code = permission_code
  )
$$;

ALTER TABLE public."Case" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CaseAnswer" ENABLE ROW LEVEL SECURITY;

CREATE POLICY case_select ON public."Case" FOR SELECT TO milmat_app
  USING (identity.has_organization_permission(organization_id, 'case:read'));

CREATE POLICY case_insert ON public."Case" FOR INSERT TO milmat_app
  WITH CHECK (
    identity.has_organization_permission(organization_id, 'case:write')
    AND EXISTS (
      SELECT 1 FROM identity.users u
      WHERE u.id = created_by_id
        AND u.auth_provider = 'local'
        AND u.auth_subject = identity.current_auth_subject()
    )
  );

CREATE POLICY case_update ON public."Case" FOR UPDATE TO milmat_app
  USING (identity.has_organization_permission(organization_id, 'case:write'))
  WITH CHECK (identity.has_organization_permission(organization_id, 'case:write'));

CREATE POLICY case_answer_select ON public."CaseAnswer" FOR SELECT TO milmat_app
  USING (EXISTS (
    SELECT 1 FROM public."Case" c
    WHERE c.id = case_id AND identity.has_organization_permission(c.organization_id, 'case:read')
  ));

CREATE POLICY case_answer_insert ON public."CaseAnswer" FOR INSERT TO milmat_app
  WITH CHECK (EXISTS (
    SELECT 1 FROM public."Case" c
    WHERE c.id = case_id AND c.qualified_at IS NULL
      AND identity.has_organization_permission(c.organization_id, 'case:write')
  ));

-- Une fois la qualification terminée, les réponses sont figées.
CREATE POLICY case_answer_update ON public."CaseAnswer" FOR UPDATE TO milmat_app
  USING (EXISTS (
    SELECT 1 FROM public."Case" c
    WHERE c.id = case_id AND c.qualified_at IS NULL
      AND identity.has_organization_permission(c.organization_id, 'case:write')
  ));

COMMIT;
