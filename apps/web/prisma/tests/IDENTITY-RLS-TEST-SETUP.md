# Identity RLS test environment

This procedure creates a disposable PostgreSQL database and never targets `milmat_os` for writes.

## Important scope

The integration test is not a production migration. It is an experiment against a disposable database only. Do not run the policy draft against the real `milmat_os` database.

## Prerequisites

- PostgreSQL 16 client tools (`createdb`, `pg_dump`, `psql`).
- Local source database `milmat_os`.
- PostgreSQL roles `stephaneoge` and `milmat_app` already exist at cluster level.
- Execute as the database owner/admin `stephaneoge`.

## 1. Create a fresh disposable database

```bash
createdb -U stephaneoge milmat_os_test
```

If it already exists and contains anything you want to keep, STOP. Do not drop or overwrite it. Choose a new test database name and update the database-name guard in the test SQL before continuing.

## 2. Copy only the identity schema definition

This exports schema objects only, not rows:

```bash
pg_dump -U stephaneoge -d milmat_os \
  --schema=identity --schema-only --no-owner \
  > /tmp/milmat_identity_schema_test.sql

psql -v ON_ERROR_STOP=1 -U stephaneoge -d milmat_os_test \
  -f /tmp/milmat_identity_schema_test.sql
```

Review the dump before applying if it contains unexpected extensions, functions, grants, or objects. The source schema should have no RLS policies yet; the export must not contain production data.

## 3. Apply the draft policies only to the test database

```bash
psql -v ON_ERROR_STOP=1 -U stephaneoge -d milmat_os_test \
  -f apps/web/prisma/drafts/identity-rls-policies.draft.sql
```

The draft is expected to create the functions and policies and grant the narrow privileges listed in that file. If it errors, stop and inspect the first error; do not retry blindly.

## 4. Run the integration scenario

```bash
psql -v ON_ERROR_STOP=1 -U stephaneoge -d milmat_os_test \
  -f apps/web/prisma/tests/identity-rls.integration-test.sql
```

Expected final output includes `fixtures_rolled_back = t`. Any raised `FAIL:` exception means the scenario did not pass.

## 5. Verify cleanup

```bash
psql -U stephaneoge -d milmat_os_test -c \
  "SELECT count(*) AS remaining_test_users FROM identity.users WHERE auth_subject LIKE 'test-auth-%';"
```

Expected count: 0.

## Critical limitation of the current draft

The draft uses transaction-local custom settings `app.auth_subject` and `app.is_admin`. PostgreSQL custom settings are not cryptographically protected. A holder of the database credentials for `milmat_app` can set them in a direct SQL session. The test therefore validates row-filter behavior under trusted backend context, not resistance to an attacker who has stolen the application's database credentials.

Before production:
- PostgreSQL must be network-private and reachable only from the backend.
- Database credentials must never reach browser/client code.
- A stronger administrative capability boundary must be designed; do not treat `app.is_admin` alone as proof of administrator identity.
- Add a negative test showing that an untrusted SQL client cannot reach PostgreSQL.
- Test using actual application transactions and connection-pool reuse.
- Review whether the policies should use a signed/validated context or a distinct, tightly controlled database role for administrative provisioning.

## Cleanup

Only after all test output has been reviewed and there is no data to retain, remove the disposable database manually:

```bash
dropdb -U stephaneoge milmat_os_test
```

Never substitute `milmat_os` for `milmat_os_test`.
