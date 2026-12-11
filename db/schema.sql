-- Source of truth for the database. prisma/schema.prisma mirrors it.

BEGIN;

CREATE TYPE transfer_status AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELLED');

CREATE TABLE customers (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name  VARCHAR(120) NOT NULL CHECK (btrim(full_name) <> ''),
  email      VARCHAR(255) NOT NULL UNIQUE CHECK (email = lower(email)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE recipients (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
  full_name   VARCHAR(120) NOT NULL CHECK (btrim(full_name) <> ''),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Needed as the target of the composite foreign key on transfers.
  UNIQUE (customer_id, id)
);

CREATE TABLE transfers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
  recipient_id UUID NOT NULL,
  -- NUMERIC keeps money exact. Floats don't.
  amount       NUMERIC(10, 2) NOT NULL CHECK (amount BETWEEN 10 AND 1000),
  fee          NUMERIC(10, 2) NOT NULL CHECK (fee >= 0),
  total        NUMERIC(10, 2) NOT NULL,
  status       transfer_status NOT NULL DEFAULT 'PENDING',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT transfers_total_check CHECK (total = amount + fee),
  -- A customer can only send to their own recipients.
  CONSTRAINT transfers_recipient_owner_fkey
    FOREIGN KEY (customer_id, recipient_id)
    REFERENCES recipients (customer_id, id) ON DELETE RESTRICT
);

-- Customer history, newest first.
CREATE INDEX transfers_customer_created_idx ON transfers (customer_id, created_at DESC);
-- Stale PENDING lookups.
CREATE INDEX transfers_status_created_idx ON transfers (status, created_at);

COMMIT;
