-- PostgreSQL integration test for identity RLS policies.
-- RUN ONLY against a disposable database named milmat_os_test.
-- Prerequisites: schema/tables and identity-rls-policies.draft.sql already applied
-- in that disposable database. Run with psql as the schema owner:
--   psql -v ON_ERROR_STOP=1 -d milmat_os_test -f identity-rls.integration-test.sql
-- All fixture data is rolled back at the end.

\set ON_ERROR_STOP on

DO $guard$
BEGIN
  IF current_database() <> 'milmat_os_test' THEN
    RAISE EXCEPTION 'Safety stop: expected database milmat_os_test, got %', current_database();
  END IF;
  IF current_user <> 'stephaneoge' THEN
    RAISE EXCEPTION 'Run this test as schema owner stephaneoge, current role is %', current_user;
  END IF;
END
$guard$;

BEGIN;

-- Stable fixture identifiers; all rows are rolled back.
INSERT INTO identity.users
  (id, auth_provider, auth_subject, email, email_verified, status)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'local', 'test-auth-a', 'rls-a@example.invalid', true, 'active'),
  ('10000000-0000-4000-8000-000000000002', 'local', 'test-auth-b', 'rls-b@example.invalid', true, 'active');

INSERT INTO identity.profiles (user_id, first_name, last_name)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Test', 'A'),
  ('10000000-0000-4000-8000-000000000002', 'Test', 'B');

INSERT INTO identity.organizations (id, name, organization_type, status)
VALUES
  ('20000000-0000-4000-8000-000000000001', 'RLS Test Org A', 'business', 'active'),
  ('20000000-0000-4000-8000-000000000002', 'RLS Test Org B', 'business', 'active');

INSERT INTO identity.memberships (id, user_id, organization_id, status)
VALUES
  ('30000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001', 'active'),
  ('30000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000002',
   '20000000-0000-4000-8000-000000000002', 'active');

INSERT INTO identity.roles (id, code, label)
VALUES ('40000000-0000-4000-8000-000000000001', 'rls_test_reader', 'RLS test reader');

INSERT INTO identity.permissions (id, code, description)
VALUES ('50000000-0000-4000-8000-000000000001', 'rls_test:read', 'RLS integration test permission');

INSERT INTO identity.membership_roles (membership_id, role_id)
VALUES ('30000000-0000-4000-8000-000000000001',
        '40000000-0000-4000-8000-000000000001');

INSERT INTO identity.role_permissions (role_id, permission_id)
VALUES ('40000000-0000-4000-8000-000000000001',
        '50000000-0000-4000-8000-000000000001');

-- User A context, as the real application role.
SET LOCAL ROLE milmat_app;
SELECT set_config('app.auth_subject', 'test-auth-a', true);
SELECT set_config('app.is_admin', 'false', true);

DO $test_a$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM identity.users;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: user A expected 1 visible user, got %', n; END IF;

  SELECT count(*) INTO n FROM identity.profiles;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: user A expected 1 visible profile, got %', n; END IF;

  SELECT count(*) INTO n FROM identity.organizations;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: user A expected 1 visible organization, got %', n; END IF;

  SELECT count(*) INTO n FROM identity.memberships;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: user A expected 1 visible membership, got %', n; END IF;

  SELECT count(*) INTO n FROM identity.membership_roles;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: user A expected 1 membership role, got %', n; END IF;

  IF EXISTS (SELECT 1 FROM identity.users WHERE auth_subject = 'test-auth-b') THEN
    RAISE EXCEPTION 'FAIL: user A can see user B';
  END IF;
  IF EXISTS (SELECT 1 FROM identity.organizations
             WHERE id = '20000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'FAIL: user A can see organization B';
  END IF;
END
$test_a$;

-- A normal authenticated user must not be able to provision another identity.
DO $test_denied_insert$
BEGIN
  BEGIN
    INSERT INTO identity.users
      (id, auth_provider, auth_subject, email, email_verified, status)
    VALUES
      ('10000000-0000-4000-8000-000000000004', 'local', 'test-auth-forbidden',
       'rls-forbidden@example.invalid', true, 'active');
    RAISE EXCEPTION 'FAIL: non-admin user unexpectedly inserted an identity';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Expected RLS rejection.
  END;
END
$test_denied_insert$;

-- Admin context can see both users and provision a third identity/profile.
SELECT set_config('app.is_admin', 'true', true);

DO $test_admin$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM identity.users;
  IF n <> 2 THEN RAISE EXCEPTION 'FAIL: admin expected 2 fixture users, got %', n; END IF;
END
$test_admin$;

INSERT INTO identity.users
  (id, auth_provider, auth_subject, email, email_verified, status)
VALUES
  ('10000000-0000-4000-8000-000000000003', 'local', 'test-auth-admin-created',
   'rls-admin-created@example.invalid', true, 'active');

INSERT INTO identity.profiles (user_id, first_name, last_name)
VALUES ('10000000-0000-4000-8000-000000000003', 'Created', 'By Admin');

DO $test_insert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM identity.profiles
    WHERE user_id = '10000000-0000-4000-8000-000000000003'
  ) THEN
    RAISE EXCEPTION 'FAIL: admin provisioning did not create profile';
  END IF;
END
$test_insert$;

ROLLBACK;

-- After rollback, fixture rows must not exist.
SELECT
  NOT EXISTS (SELECT 1 FROM identity.users WHERE auth_subject LIKE 'test-auth-%')
    AS fixtures_rolled_back;
