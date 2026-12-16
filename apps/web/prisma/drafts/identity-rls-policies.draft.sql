-- DRAFT ONLY — do not apply to a live database before integration tests and review.
-- Target: PostgreSQL 16, schema identity, runtime role milmat_app.
-- The backend must set app.auth_subject and app.is_admin transaction-locally
-- only after validating the Better Auth session. These GUCs are forgeable by
-- anyone who can open a direct SQL session as milmat_app; network/credential
-- isolation is therefore a prerequisite, not an optional hardening step.

BEGIN;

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

COMMIT;
