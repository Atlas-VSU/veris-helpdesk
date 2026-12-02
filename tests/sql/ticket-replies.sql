-- Run against a migrated test database with psql -v ON_ERROR_STOP=1 -f.
begin;
do $$
declare
  ticket public.tickets;
  plain_admin_ticket public.tickets;
  attached_admin_ticket public.tickets;
  closed_ticket public.tickets;
  rollback_ticket public.tickets;
  old_timestamp constant timestamptz := '2026-01-01 00:00:00+00';
  admin_id uuid := gen_random_uuid();
  client_reply record;
  admin_reply jsonb;
  detail jsonb;
begin
  insert into public.admins (id,email,full_name,password_hash)
  values (admin_id, admin_id || '@example.invalid', 'Reply Test', 'test-only');
  -- This smoke test runs in one transaction, so now() is the same for every write.
  -- Give each reply path an independent fixture with an older updated_at.
  insert into public.tickets (email, full_name, user_type, service, subject, description, priority, updated_at)
  values ('Owner_Test@example.invalid', 'Owner', 'student', 'Billing', 'Reply test', 'Fixture', 'low', old_timestamp)
  returning * into ticket;
  insert into public.tickets (email, full_name, user_type, service, subject, description, priority, updated_at)
  values (ticket.email, 'Owner', 'student', 'Billing', 'Admin text test', 'Fixture', 'low', old_timestamp)
  returning * into plain_admin_ticket;
  insert into public.tickets (email, full_name, user_type, service, subject, description, priority, updated_at)
  values (ticket.email, 'Owner', 'student', 'Billing', 'Admin attachment test', 'Fixture', 'low', old_timestamp)
  returning * into attached_admin_ticket;
  insert into public.tickets (email, full_name, user_type, service, subject, description, priority, status, updated_at)
  values (ticket.email, 'Owner', 'student', 'Billing', 'Closed test', 'Fixture', 'low', 'closed', old_timestamp)
  returning * into closed_ticket;
  insert into public.tickets (email, full_name, user_type, service, subject, description, priority, updated_at)
  values (ticket.email, 'Owner', 'student', 'Billing', 'Rollback test', 'Fixture', 'low', old_timestamp)
  returning * into rollback_ticket;

  if exists (select from public.create_client_ticket_reply(ticket.ticket_number, 'owner%test@example.invalid', 'foreign'))
    or public.get_client_ticket_detail(ticket.ticket_number, 'owner%test@example.invalid') is not null
    or (select updated_at from public.tickets where id = ticket.id) is distinct from old_timestamp then
    raise exception 'Different owner could access the ticket';
  end if;
  select * into strict client_reply
    from public.create_client_ticket_reply(ticket.ticket_number, lower(ticket.email), 'Client reply');
  if (select updated_at from public.tickets where id = ticket.id) is distinct from now() then
    raise exception 'Client reply did not update the ticket timestamp';
  end if;

  perform public.create_admin_reply_with_attachment(plain_admin_ticket.id, 'Admin text reply', admin_id);
  if (select updated_at from public.tickets where id = plain_admin_ticket.id) is distinct from now() then
    raise exception 'Text-only admin reply did not update the ticket timestamp';
  end if;
  perform public.create_admin_reply_with_attachment(attached_admin_ticket.id, 'Admin reply with file', admin_id,
    gen_random_uuid(), 'test.pdf', 'application/pdf', 8, 'test/attached.pdf');
  if (select updated_at from public.tickets where id = attached_admin_ticket.id) is distinct from now() then
    raise exception 'Admin reply with an attachment did not update the ticket timestamp';
  end if;

  select public.create_admin_reply_with_attachment(ticket.id, 'Admin reply', admin_id,
    gen_random_uuid(), 'test.pdf', 'application/pdf', 8, 'test/reply.pdf') into admin_reply;

  foreach detail in array array[public.get_client_ticket_detail(ticket.ticket_number, lower(ticket.email)),
                                public.get_admin_ticket_detail(ticket.ticket_number)] loop
    if detail is null or jsonb_array_length(detail->'messages') <> 2
      or not (detail->'messages' @> jsonb_build_array(jsonb_build_object(
        'id', client_reply.id, 'body', 'Client reply', 'sender_type', 'client')))
      or not (detail->'messages' @> jsonb_build_array(jsonb_build_object(
        'id', admin_reply->>'id', 'body', 'Admin reply', 'sender_type', 'admin')))
      or detail->'attachments' is distinct from admin_reply->'attachments' then
      raise exception 'Saved replies or linked attachment did not round-trip';
    end if;
  end loop;

  begin
    perform public.create_client_ticket_reply(closed_ticket.ticket_number, closed_ticket.email, 'Late client reply');
    raise exception 'Closed ticket accepted a client reply';
  exception when sqlstate 'VR400' then null;
  end;
  begin
    perform public.create_admin_reply_with_attachment(closed_ticket.id, 'Late admin reply', admin_id,
      gen_random_uuid(), 'test.pdf', 'application/pdf', 8, 'test/closed.pdf');
    raise exception 'Closed ticket accepted an admin reply';
  exception when sqlstate 'VR400' then null;
  end;
  if exists (select from public.messages m where m.ticket_id = closed_ticket.id)
    or (select updated_at from public.tickets where id = closed_ticket.id) is distinct from old_timestamp then
    raise exception 'Rejected reply changed the closed ticket';
  end if;

  begin
    perform public.create_admin_reply_with_attachment(rollback_ticket.id, 'Incomplete attachment', admin_id,
      p_storage_path => 'test/incomplete.pdf');
    raise exception 'Incomplete attachment was accepted' using errcode = 'XX000';
  exception when raise_exception then
    if sqlerrm <> 'Attachment metadata is incomplete' then raise; end if;
  end;
  if exists (select from public.messages m where m.ticket_id = rollback_ticket.id)
    or exists (select from public.attachments a where a.ticket_id = rollback_ticket.id)
    or (select updated_at from public.tickets where id = rollback_ticket.id) is distinct from old_timestamp then
    raise exception 'Rolled-back reply changed the ticket';
  end if;
end;
$$;

set local role service_role;
do $$
declare
  job public.reply_attachment_cleanup_jobs;
begin
  insert into public.reply_attachment_cleanup_jobs (bucket, storage_path)
  values ('attachments', 'test/orphan.pdf');
  if exists (select from public.claim_reply_attachment_cleanup_jobs()) then
    raise exception 'Cleanup job was claimed before it was due';
  end if;

  for attempt in 1..5 loop
    update public.reply_attachment_cleanup_jobs set available_at = now()
      where bucket = 'attachments' and storage_path = 'test/orphan.pdf';
    select * into strict job from public.claim_reply_attachment_cleanup_jobs();
    if job.bucket <> 'attachments' or job.storage_path <> 'test/orphan.pdf'
      or job.attempts <> attempt or job.available_at <= now() then
      raise exception 'Cleanup claim did not lease the expected object on attempt %', attempt;
    end if;
    if exists (select from public.claim_reply_attachment_cleanup_jobs()) then
      raise exception 'Leased cleanup job was claimed again';
    end if;
  end loop;

  update public.reply_attachment_cleanup_jobs set available_at = now()
    where bucket = 'attachments' and storage_path = 'test/orphan.pdf';
  if exists (select from public.claim_reply_attachment_cleanup_jobs()) then
    raise exception 'Exhausted cleanup job was claimed again';
  end if;
end;
$$;
rollback;
