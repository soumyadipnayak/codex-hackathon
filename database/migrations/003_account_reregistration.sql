BEGIN;

ALTER TABLE finbuddy.users
    ADD COLUMN IF NOT EXISTS sign_in_after timestamptz;

COMMIT;
