INSERT INTO audit_events(id,event_type,actor,source_application,occurred_at,correlation_id,context)
VALUES (gen_random_uuid(),'AUDIT_LOGGING_ENABLED','system','userHub',now(),gen_random_uuid()::text,'{"message":"Audit activity tracking enabled"}'::jsonb);
