create sequence padaasih.loket_seq as integer;
grant usage on sequence padaasih.loket_seq to padaasih_app;
alter table padaasih.tickets
  add column loket integer unique,
  add column bukti text not null default '' check (bukti='' or (kind='Aduan' and length(bukti)<750000));
grant insert(loket,bukti) on padaasih.tickets to padaasih_app;
create index tickets_open_time on padaasih.tickets(created) where status in ('Diterima','Diproses');
create unique index loket_active_owner on padaasih.tickets(owner) where loket is not null and status not in ('Selesai','Ditolak');
