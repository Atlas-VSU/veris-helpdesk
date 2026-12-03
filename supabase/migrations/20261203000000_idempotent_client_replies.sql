-- Serialize retries with their original insert, including when the first response
-- was lost before commit. Keys are scoped to the owned ticket, never to the body.
alter table public.messages add column client_request_id uuid;
create unique index messages_client_request_key
  on public.messages(ticket_id, client_request_id)
  where client_request_id is not null;

drop function public.create_client_ticket_reply(text, text, text);
create function public.create_client_ticket_reply(
  p_ticket_number text, p_email text, p_body text, p_request_id uuid default null
)
returns table(id uuid, ticket_id uuid, body text, created_at timestamptz, replayed boolean)
language plpgsql security invoker set search_path = '' as $$
declare
  owned_id uuid;
  previous public.messages%rowtype;
begin
  select t.id into owned_id from public.tickets t
    where t.ticket_number = p_ticket_number and lower(t.email) = lower(p_email)
    for update;
  if not found then return; end if;

  if p_request_id is not null then
    select m.* into previous from public.messages m
      where m.ticket_id = owned_id and m.client_request_id = p_request_id;
    if found then
      if previous.body <> p_body then
        raise exception using errcode = 'VR409', message = 'Request key reused with different body';
      end if;
      return query select previous.id, previous.ticket_id, previous.body, previous.created_at, true;
      return;
    end if;
  end if;

  return query
    insert into public.messages as m (ticket_id, sender_type, body, client_request_id)
    values (owned_id, 'client', p_body, p_request_id)
    returning m.id, m.ticket_id, m.body, m.created_at, false;
end;
$$;
revoke all on function public.create_client_ticket_reply(text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_client_ticket_reply(text, text, text, uuid) to service_role;
