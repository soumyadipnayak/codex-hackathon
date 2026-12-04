BEGIN;

CREATE SCHEMA IF NOT EXISTS finbuddy;

CREATE TABLE finbuddy.users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_issuer text NOT NULL,
    auth_subject text NOT NULL,
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    time_zone text NOT NULL,
    monthly_income_minor bigint CHECK (monthly_income_minor BETWEEN 0 AND 9007199254740991),
    user_category text,
    onboarding_complete timestamptz,
    deletion_requested_at timestamptz,
    deleted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (auth_issuer, auth_subject)
);

CREATE TABLE finbuddy.categories (
    id text PRIMARY KEY,
    label text NOT NULL
);

INSERT INTO finbuddy.categories (id, label) VALUES
    ('food', 'Food'), ('bills', 'Bills'), ('rent', 'Rent'), ('misc', 'Misc'),
    ('monthly_expense', 'Monthly expense');

CREATE TABLE finbuddy.expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES finbuddy.users(id) ON DELETE CASCADE,
    category_id text NOT NULL REFERENCES finbuddy.categories(id),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
    amount_minor bigint,
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    occurred_on date NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (
        (category_id = 'monthly_expense' AND extract(day FROM occurred_on) = 1
            AND (amount_minor IS NULL OR amount_minor BETWEEN 0 AND 9007199254740991))
        OR
        (category_id <> 'monthly_expense' AND amount_minor IS NOT NULL
            AND amount_minor BETWEEN 1 AND 9007199254740991)
    )
);

CREATE INDEX expenses_user_date_idx
    ON finbuddy.expenses (user_id, occurred_on DESC, id DESC);

CREATE UNIQUE INDEX expenses_onboarding_month_idx
    ON finbuddy.expenses (user_id, occurred_on)
    WHERE category_id = 'monthly_expense';

GRANT USAGE ON SCHEMA finbuddy TO finbuddy_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON finbuddy.users, finbuddy.expenses TO finbuddy_api;
GRANT SELECT ON finbuddy.categories TO finbuddy_api;

COMMIT;
