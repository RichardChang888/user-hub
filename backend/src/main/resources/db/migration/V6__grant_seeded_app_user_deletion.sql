INSERT INTO application_permissions(application_id, permission)
SELECT id, 'users:delete' FROM applications
WHERE code IN ('invoiceZen', 'bookingZen') AND deleted_at IS NULL
ON CONFLICT DO NOTHING;
