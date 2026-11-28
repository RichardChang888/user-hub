CREATE TABLE service_credentials (
  id UUID PRIMARY KEY,
  application_id UUID NOT NULL REFERENCES applications(id),
  client_id VARCHAR(160) NOT NULL UNIQUE,
  client_secret_hash VARCHAR(255) NOT NULL,
  status VARCHAR(30) NOT NULL,
  secret_expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  version BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE application_permissions (
  application_id UUID NOT NULL REFERENCES applications(id),
  permission VARCHAR(120) NOT NULL,
  PRIMARY KEY(application_id, permission)
);

INSERT INTO application_permissions(application_id, permission) VALUES
 ('00000000-0000-0000-0000-000000000002', 'users:create'),
 ('00000000-0000-0000-0000-000000000002', 'users:authenticate'),
 ('00000000-0000-0000-0000-000000000002', 'users:read'),
 ('00000000-0000-0000-0000-000000000002', 'memberships:create'),
 ('00000000-0000-0000-0000-000000000003', 'users:create'),
 ('00000000-0000-0000-0000-000000000003', 'users:authenticate'),
 ('00000000-0000-0000-0000-000000000003', 'users:read'),
 ('00000000-0000-0000-0000-000000000003', 'memberships:create');

