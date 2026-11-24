-- M5: each organization picks a sector pack (packs/<id>.yaml). Defaults to
-- 'lending' since that's every org created before this migration, and the
-- only pack the founder's company uses today.
alter table organizations
  add column pack_id text not null default 'lending';
