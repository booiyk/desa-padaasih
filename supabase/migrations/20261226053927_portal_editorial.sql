create table padaasih.editorial (
 slot text primary key check(slot ~ '^[a-z0-9_-]{1,64}$'),
 draft text not null check(length(draft)<=1800),
 live text not null default '' check(length(live)<=1800),
 version integer not null default 1,
 updated timestamptz not null default now()
);
alter table padaasih.editorial enable row level security;
grant select,insert,update on padaasih.editorial to padaasih_app;
create policy editor_admin on padaasih.editorial for all to padaasih_app
 using (padaasih.level()='admin') with check (padaasih.level()='admin');
create table padaasih.public_copy (
 slot text primary key references padaasih.editorial(slot),
 content text not null, updated timestamptz not null default now()
);
alter table padaasih.public_copy enable row level security;
grant select,insert,update,delete on padaasih.public_copy to padaasih_app;
create policy copy_read on padaasih.public_copy for select to padaasih_app using(true);
create policy copy_admin on padaasih.public_copy for all to padaasih_app
 using (padaasih.level()='admin') with check (padaasih.level()='admin');
alter table padaasih.tickets add column letter_type text not null default '';
grant insert(letter_type) on padaasih.tickets to padaasih_app;
create index tickets_queue on padaasih.tickets(status,created desc);
create index posts_public_area on padaasih.posts(kind,area,updated desc) where published;
create index log_latest on padaasih.audit(at desc);
