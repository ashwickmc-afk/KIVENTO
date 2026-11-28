-- OrderDesk Cloud workspace payload safety limits.
-- The Cloud edition is beta; run this after 202611080001_orderdesk_cloud.sql.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'orderdesk_workspaces_data_size_limit'
      and conrelid = 'public.orderdesk_workspaces'::regclass
  ) then
    alter table public.orderdesk_workspaces
      add constraint orderdesk_workspaces_data_size_limit
      check (octet_length(data::text) <= 5242880);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'orderdesk_backups_data_size_limit'
      and conrelid = 'public.orderdesk_backups'::regclass
  ) then
    alter table public.orderdesk_backups
      add constraint orderdesk_backups_data_size_limit
      check (octet_length(data::text) <= 5242880);
  end if;
end $$;

create or replace function public.orderdesk_save_workspace(p_data jsonb, p_expected_revision bigint)
returns bigint language plpgsql security definer set search_path = public
as $$
declare
  v_owner uuid := auth.uid();
  v_revision bigint;
begin
  if v_owner is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'INVALID_WORKSPACE'; end if;
  if octet_length(p_data::text) > 5242880 then raise exception 'WORKSPACE_TOO_LARGE'; end if;
  select revision into v_revision from public.orderdesk_workspaces where owner_id = v_owner for update;
  if not found then
    if coalesce(p_expected_revision, 0) <> 0 then raise exception 'CONFLICT'; end if;
    insert into public.orderdesk_workspaces(owner_id,data,revision,updated_at)
    values(v_owner,p_data,1,now()) on conflict(owner_id) do nothing;
    if not found then raise exception 'CONFLICT'; end if;
    return 1;
  end if;
  if v_revision <> p_expected_revision then raise exception 'CONFLICT'; end if;
  update public.orderdesk_workspaces set data=p_data,revision=v_revision+1,updated_at=now() where owner_id=v_owner;
  return v_revision+1;
end;
$$;
