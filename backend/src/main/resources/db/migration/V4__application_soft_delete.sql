ALTER TABLE applications
  ADD COLUMN deleted_at TIMESTAMPTZ,
  ADD COLUMN deleted_by VARCHAR(160);

CREATE INDEX idx_applications_active ON applications(name) WHERE deleted_at IS NULL;
