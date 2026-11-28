insert into application_permissions(application_id, permission)
select id, 'users:update' from applications where code = 'invoiceZen'
on conflict do nothing;
