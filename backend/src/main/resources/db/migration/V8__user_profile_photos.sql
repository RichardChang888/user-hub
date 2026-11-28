alter table users add column if not exists profile_photo bytea;
alter table users add column if not exists profile_photo_content_type varchar(80);
