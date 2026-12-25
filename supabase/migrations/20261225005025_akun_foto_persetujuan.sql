-- Kolom rahasia tidak termasuk hak SELECT padaasih_app.
alter table padaasih.accounts add column otp_secret text, add column otp_step bigint;
alter table padaasih.posts add column photo text not null default '' check(length(photo)<=750000);
alter table padaasih.tickets add column reviewed_at timestamptz;
grant update(reviewed_at) on padaasih.tickets to padaasih_app;
create index posts_updated on padaasih.posts(updated desc);
