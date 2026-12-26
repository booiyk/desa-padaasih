-- Hanya untuk DBA pada instance desa khusus setelah semua migrasi.
-- Peran tidak bisa login sampai operator mengaktifkannya melalui kanal rahasia.
begin;
create role padaasih_backend nologin noinherit nosuperuser nocreatedb nocreaterole nobypassrls;
grant padaasih_app to padaasih_backend;
grant usage on schema padaasih to padaasih_backend;
grant select(id,username,access,password_hash,otp_secret,otp_step),
      insert(username,password_hash),update(otp_secret,otp_step) on padaasih.accounts to padaasih_backend;
create policy backend_lookup on padaasih.accounts for select to padaasih_backend using(true);
create policy backend_register on padaasih.accounts for insert to padaasih_backend with check(access='warga');
create policy backend_factor on padaasih.accounts for update to padaasih_backend using(true) with check(true);
commit;
