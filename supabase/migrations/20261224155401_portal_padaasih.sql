-- Aplikasi lokal. Hanya backend tepercaya boleh mengatur identitas transaksi.
create role padaasih_app nologin noinherit;
create schema padaasih;
revoke all on schema padaasih from public;
grant usage on schema padaasih to padaasih_app;

create table padaasih.accounts (
  id uuid primary key default gen_random_uuid(),
  username text unique not null check(username ~ '^[a-z0-9_]{4,32}$'),
  password_hash text not null,
  access text not null default 'warga' check(access in ('warga','petugas','admin'))
);
-- Autentikasi dilakukan backend sebelum turun hak akses. Tidak ada akses sandi oleh peran aplikasi.
alter table padaasih.accounts enable row level security;
grant select (id,username,access), update (access) on padaasih.accounts to padaasih_app;
create function padaasih.actor() returns uuid language sql stable security invoker
  set search_path='' as $$select nullif(current_setting('padaasih.uid',true),'')::uuid$$;
create function padaasih.level() returns text language sql stable security invoker
  set search_path='' as $$select current_setting('padaasih.access',true)$$;
create function padaasih.staff() returns boolean language sql stable security invoker
  set search_path='' as $$select padaasih.level() in ('petugas','admin')$$;
create policy account_read on padaasih.accounts for select to padaasih_app
  using (id=padaasih.actor() or padaasih.level()='admin');
create policy account_role on padaasih.accounts for update to padaasih_app
  using (padaasih.level()='admin' and id<>padaasih.actor() and access<>'admin')
  with check (access in ('warga','petugas'));

create table padaasih.posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('Berita','Agenda','Pengumuman','Darurat','Galeri','Data desa','Perangkat','Anggaran','Pembangunan','Peraturan','Formulir','UMKM','Wisata')),
  title text not null check (length(title) between 3 and 110),
  body text not null check (length(body) between 5 and 2200),
  url text not null default '' check(url='' or url like 'https://%'),
  area text not null default '' check(area in ('','Tenjolaut','Hambawang','Pendeuy')),
  category text not null default '', price integer check(price>=0),
  day date, published boolean not null default false,
  version integer not null default 1, updated timestamptz not null default now()
);
alter table padaasih.posts enable row level security;
grant select,insert,update,delete on padaasih.posts to padaasih_app;
create policy post_read on padaasih.posts for select to padaasih_app using (published or padaasih.staff());
create policy post_manage on padaasih.posts for all to padaasih_app
  using (padaasih.staff()) with check (padaasih.staff());

create table padaasih.tickets (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default ('PA-'||upper(left(replace(gen_random_uuid()::text,'-',''),12))),
  owner uuid not null default padaasih.actor() references padaasih.accounts,
  kind text not null check (kind in ('Surat','Aduan','Informasi','Usaha')),
  title text not null check (length(title) between 3 and 110),
  body text not null check (length(body) between 10 and 1500),
  area text not null check(area in ('Tenjolaut','Hambawang','Pendeuy','Lainnya')),
  created timestamptz not null default now(),
  status text not null default 'Diterima' check(status in ('Diterima','Diproses','Perlu perbaikan','Selesai','Ditolak')),
  history jsonb not null default '[]'::jsonb, version integer not null default 1
);
create index tickets_owner on padaasih.tickets(owner,created desc);
alter table padaasih.tickets enable row level security;
grant select,insert(kind,title,body,area),update(status,history,version) on padaasih.tickets to padaasih_app;
create policy ticket_read on padaasih.tickets for select to padaasih_app
  using (owner=padaasih.actor() or padaasih.staff());
create policy ticket_create on padaasih.tickets for insert to padaasih_app
  with check (owner=padaasih.actor());
create policy ticket_update on padaasih.tickets for update to padaasih_app
  using (padaasih.staff() or (owner=padaasih.actor() and status='Perlu perbaikan'))
  with check (padaasih.staff() or (owner=padaasih.actor() and status='Diterima'));

create table padaasih.audit (
  at timestamptz not null default now(), actor uuid not null default padaasih.actor(),
  action text not null, target text not null
);
alter table padaasih.audit enable row level security;
grant select, insert(action,target) on padaasih.audit to padaasih_app;
create policy log_add on padaasih.audit for insert to padaasih_app with check (actor=padaasih.actor());
create policy log_read on padaasih.audit for select to padaasih_app using (padaasih.level()='admin');
