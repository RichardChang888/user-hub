CREATE TABLE user_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  application_id UUID NOT NULL REFERENCES applications(id),
  refresh_token_hash VARCHAR(64) NOT NULL UNIQUE,
  device_information VARCHAR(500),
  ip_address VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_user_sessions_user_active ON user_sessions(user_id, revoked_at, expires_at);

