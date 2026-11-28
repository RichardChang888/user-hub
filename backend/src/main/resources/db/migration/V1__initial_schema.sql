CREATE TABLE applications (
  id UUID PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  client_id VARCHAR(160) NOT NULL UNIQUE,
  description TEXT,
  status VARCHAR(30) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE users (
  id UUID PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(320) NOT NULL UNIQUE,
  first_name VARCHAR(100), middle_name VARCHAR(100), last_name VARCHAR(100), mobile_number VARCHAR(40),
  status VARCHAR(30) NOT NULL, enabled BOOLEAN NOT NULL,
  email_verified BOOLEAN NOT NULL, mobile_verified BOOLEAN NOT NULL,
  origin_application_id UUID NOT NULL REFERENCES applications(id),
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL, created_by VARCHAR(160) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL, updated_by VARCHAR(160) NOT NULL,
  deleted_at TIMESTAMPTZ, deleted_by VARCHAR(160), version BIGINT NOT NULL DEFAULT 0,
  metadata_extensions JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE user_credentials (
  id UUID PRIMARY KEY, user_id UUID NOT NULL UNIQUE REFERENCES users(id),
  password_hash VARCHAR(255) NOT NULL, password_algorithm VARCHAR(40) NOT NULL,
  password_changed_at TIMESTAMPTZ NOT NULL, failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL,
  version BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE user_applications (
  id UUID PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id), application_id UUID NOT NULL REFERENCES applications(id),
  status VARCHAR(30) NOT NULL, registered_at TIMESTAMPTZ NOT NULL, last_accessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL, created_by VARCHAR(160) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL, updated_by VARCHAR(160) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
  CONSTRAINT uq_user_application UNIQUE(user_id, application_id)
);

CREATE TABLE audit_events (
  id UUID PRIMARY KEY, event_type VARCHAR(80) NOT NULL, target_user_id UUID,
  actor VARCHAR(160) NOT NULL, source_application VARCHAR(80), occurred_at TIMESTAMPTZ NOT NULL,
  correlation_id VARCHAR(100) NOT NULL, source_ip VARCHAR(80), context JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_audit_target_time ON audit_events(target_user_id, occurred_at DESC);

INSERT INTO applications(id, code, name, client_id, description, status, created_at, updated_at)
VALUES ('00000000-0000-0000-0000-000000000001', 'userHub', 'userHub Admin', 'userhub-admin', 'Administrative frontend', 'ACTIVE', now(), now()),
       ('00000000-0000-0000-0000-000000000002', 'invoiceZen', 'invoiceZen', 'invoicezen-service', 'Invoice product', 'ACTIVE', now(), now()),
       ('00000000-0000-0000-0000-000000000003', 'bookingZen', 'bookingZen', 'bookingzen-service', 'Booking product', 'ACTIVE', now(), now());

