alter table padaasih.posts add column details jsonb not null default '{}'::jsonb;
create unique index population_snapshot on padaasih.posts(area,day) where published and details ? 'female';
alter table padaasih.tickets add column rating smallint check (rating between 1 and 5);
grant update(rating) on padaasih.tickets to padaasih_app;
create policy feedback_by_owner on padaasih.tickets for update to padaasih_app
 using (owner=padaasih.actor() and status='Selesai' and rating is null)
 with check (owner=padaasih.actor() and status='Selesai' and rating is not null);
