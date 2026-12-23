-- Socle MILMAT OS : comptes, identités, entreprises, dossiers et journal.
-- Reprend l'état de la base locale après prisma/mise-a-jour/base-locale.sh.
-- À appliquer avec le compte propriétaire. Le rôle milmat_app, utilisé par
-- l'application, doit exister avant (voir prisma/hebergement/README.md).

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "identity";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "identity"."users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "auth_provider" TEXT NOT NULL,
    "auth_subject" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."profiles" (
    "user_id" UUID NOT NULL,
    "first_name" TEXT,
    "last_name" TEXT,
    "phone" TEXT,
    "preferred_language" TEXT NOT NULL DEFAULT 'fr',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "identity"."organizations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "organization_type" TEXT NOT NULL,
    "legal_identifier" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."memberships" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "joined_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."membership_roles" (
    "membership_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_roles_pkey" PRIMARY KEY ("membership_id","role_id")
);

-- CreateTable
CREATE TABLE "identity"."role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "auth_users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "role" TEXT NOT NULL DEFAULT 'user',
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "banReason" TEXT,
    "banExpires" TIMESTAMP(3),
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_sessions" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,
    "impersonatedBy" TEXT,

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_accounts" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_verifications" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "users_email_idx" ON "identity"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_auth_provider_auth_subject_key" ON "identity"."users"("auth_provider", "auth_subject");

-- CreateIndex
CREATE INDEX "memberships_organization_id_status_idx" ON "identity"."memberships"("organization_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_user_id_organization_id_key" ON "identity"."memberships"("user_id", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "identity"."roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "identity"."permissions"("code");

-- CreateIndex
CREATE INDEX "membership_roles_role_id_idx" ON "identity"."membership_roles"("role_id");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "identity"."role_permissions"("permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "auth_users_email_key" ON "auth_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_token_key" ON "auth_sessions"("token");

-- CreateIndex
CREATE INDEX "auth_sessions_userId_idx" ON "auth_sessions"("userId");

-- CreateIndex
CREATE INDEX "auth_accounts_userId_idx" ON "auth_accounts"("userId");

-- CreateIndex
CREATE INDEX "auth_verifications_identifier_idx" ON "auth_verifications"("identifier");

-- AddForeignKey
ALTER TABLE "identity"."profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."memberships" ADD CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."memberships" ADD CONSTRAINT "memberships_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "identity"."organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."membership_roles" ADD CONSTRAINT "membership_roles_membership_id_fkey" FOREIGN KEY ("membership_id") REFERENCES "identity"."memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."membership_roles" ADD CONSTRAINT "membership_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "identity"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "identity"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "identity"."permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_accounts" ADD CONSTRAINT "auth_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Valeurs autorisées
ALTER TABLE identity.users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'suspended', 'deleted'));
ALTER TABLE identity.organizations ADD CONSTRAINT organizations_organization_type_check
  CHECK (organization_type IN ('individual', 'business', 'training_provider', 'partner', 'other'));
ALTER TABLE identity.organizations ADD CONSTRAINT organizations_status_check CHECK (status IN ('active', 'suspended', 'closed'));
ALTER TABLE identity.memberships ADD CONSTRAINT memberships_status_check CHECK (status IN ('invited', 'active', 'suspended', 'left'));

-- Tout est fermé par défaut ; les règles ci-dessous ouvrent le nécessaire.
ALTER TABLE identity.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.membership_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.role_permissions ENABLE ROW LEVEL SECURITY;

-- Tables de connexion
GRANT USAGE ON SCHEMA public TO milmat_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.auth_users, public.auth_sessions, public.auth_accounts, public.auth_verifications
TO milmat_app;

-- ===== Identités =====
-- Runtime role gets only the operations currently required by identity.ts.
GRANT USAGE ON SCHEMA identity TO milmat_app;
GRANT SELECT, INSERT, UPDATE ON identity.users, identity.profiles TO milmat_app;
GRANT SELECT ON
  identity.organizations,
  identity.memberships,
  identity.roles,
  identity.permissions,
  identity.membership_roles,
  identity.role_permissions
TO milmat_app;

-- Reusable predicates. STABLE SQL functions run with invoker rights.
CREATE OR REPLACE FUNCTION identity.current_auth_subject()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.auth_subject', true), '')
$$;

CREATE OR REPLACE FUNCTION identity.is_backend_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.is_admin', true), '')::boolean, false)
$$;

-- users: a normal session sees only its own mapping; admin provisioning can
-- resolve any Better Auth user. Writes are restricted to admin context.
CREATE POLICY users_select_self_or_admin ON identity.users
  FOR SELECT TO milmat_app
  USING (auth_subject = identity.current_auth_subject() OR identity.is_backend_admin());

CREATE POLICY users_insert_admin ON identity.users
  FOR INSERT TO milmat_app
  WITH CHECK (identity.is_backend_admin());

CREATE POLICY users_update_admin ON identity.users
  FOR UPDATE TO milmat_app
  USING (identity.is_backend_admin())
  WITH CHECK (identity.is_backend_admin());

-- profiles: user sees own profile; admin provisioning may create/update.
CREATE POLICY profiles_select_self_or_admin ON identity.profiles
  FOR SELECT TO milmat_app
  USING (
    identity.is_backend_admin()
    OR EXISTS (
      SELECT 1 FROM identity.users u
      WHERE u.id = profiles.user_id
        AND u.auth_subject = identity.current_auth_subject()
    )
  );

CREATE POLICY profiles_insert_admin ON identity.profiles
  FOR INSERT TO milmat_app
  WITH CHECK (identity.is_backend_admin());

CREATE POLICY profiles_update_admin ON identity.profiles
  FOR UPDATE TO milmat_app
  USING (identity.is_backend_admin())
  WITH CHECK (identity.is_backend_admin());

-- Memberships and organizations: expose only active membership context.
CREATE POLICY memberships_select_self_or_admin ON identity.memberships
  FOR SELECT TO milmat_app
  USING (
    identity.is_backend_admin()
    OR EXISTS (
      SELECT 1 FROM identity.users u
      WHERE u.id = memberships.user_id
        AND u.auth_subject = identity.current_auth_subject()
    )
  );

CREATE POLICY organizations_select_member_or_admin ON identity.organizations
  FOR SELECT TO milmat_app
  USING (
    identity.is_backend_admin()
    OR EXISTS (
      SELECT 1
      FROM identity.memberships m
      JOIN identity.users u ON u.id = m.user_id
      WHERE m.organization_id = organizations.id
        AND m.status = 'active'
        AND u.auth_subject = identity.current_auth_subject()
    )
  );

-- Authorization catalogue is readable to an authenticated backend context.
CREATE POLICY roles_select_authenticated ON identity.roles
  FOR SELECT TO milmat_app
  USING (identity.current_auth_subject() IS NOT NULL OR identity.is_backend_admin());

CREATE POLICY permissions_select_authenticated ON identity.permissions
  FOR SELECT TO milmat_app
  USING (identity.current_auth_subject() IS NOT NULL OR identity.is_backend_admin());

CREATE POLICY membership_roles_select_self_or_admin ON identity.membership_roles
  FOR SELECT TO milmat_app
  USING (
    identity.is_backend_admin()
    OR EXISTS (
      SELECT 1
      FROM identity.memberships m
      JOIN identity.users u ON u.id = m.user_id
      WHERE m.id = membership_roles.membership_id
        AND m.status = 'active'
        AND u.auth_subject = identity.current_auth_subject()
    )
  );

CREATE POLICY role_permissions_select_authenticated ON identity.role_permissions
  FOR SELECT TO milmat_app
  USING (identity.current_auth_subject() IS NOT NULL OR identity.is_backend_admin());

-- ===== Dossiers =====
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

-- ===== Administration et journal =====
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
