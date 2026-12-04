BEGIN;

ALTER TABLE finbuddy.expenses
    ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

COMMIT;
