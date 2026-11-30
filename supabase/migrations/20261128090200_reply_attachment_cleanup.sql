create index idx_attachments_storage_path on public.attachments (storage_path);

create table public.reply_attachment_cleanup_jobs (
  bucket text not null check (bucket = 'attachments'),
  storage_path text not null,
  attempts integer not null default 0 check (attempts between 0 and 5),
  available_at timestamptz not null default now() + interval '1 minute',
  primary key (bucket, storage_path)
);

alter table public.reply_attachment_cleanup_jobs enable row level security;
revoke all on table public.reply_attachment_cleanup_jobs from public, anon, authenticated;
grant select, insert, update, delete on table public.reply_attachment_cleanup_jobs to service_role;

create index idx_reply_attachment_cleanup_due
  on public.reply_attachment_cleanup_jobs (available_at) where attempts < 5;

-- Claim a bounded batch. A crashed runner leaves the jobs eligible after the lease expires.
create function public.claim_reply_attachment_cleanup_jobs()
returns setof public.reply_attachment_cleanup_jobs
language sql security invoker set search_path = '' as $$
  with due as (
    select bucket, storage_path
    from public.reply_attachment_cleanup_jobs
    where attempts < 5 and available_at <= now()
    order by available_at, bucket, storage_path
    limit 10
    for update skip locked
  )
  update public.reply_attachment_cleanup_jobs as jobs
  set attempts = jobs.attempts + 1, available_at = now() + interval '5 minutes'
  from due
  where jobs.bucket = due.bucket and jobs.storage_path = due.storage_path
  returning jobs.*;
$$;

revoke all on function public.claim_reply_attachment_cleanup_jobs() from public, anon, authenticated;
grant execute on function public.claim_reply_attachment_cleanup_jobs() to service_role;
