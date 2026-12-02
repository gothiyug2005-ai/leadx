-- LeadX v1: a cold email tool for anyone.
--
-- Replaces the job-seeker model (targets, companies, people, research briefs)
-- with campaigns and contacts. The outreach tables are rebuilt around contacts;
-- the rules every send must pass stay in one database function.
--
-- Safe to run on a database that has the earlier migrations applied: it drops
-- the old tables (there is no production data yet) and creates the new ones.

-- ---------------------------------------------------------------------------
-- Remove the job-seeker model
-- ---------------------------------------------------------------------------

drop function if exists public.claim_send_slot(uuid, uuid, text, timestamptz, text);

drop table if exists public.research_briefs cascade;
drop table if exists public.thread_messages cascade;
drop table if exists public.threads cascade;
drop table if exists public.send_events cascade;
drop table if exists public.messages cascade;
drop table if exists public.sequences cascade;
drop table if exists public.people cascade;
drop table if exists public.targets cascade;
drop table if exists public.companies cascade;
drop table if exists public.provider_cache cascade;

drop function if exists private.touch_stage_changed_at();

-- Resumes are no longer collected. The bucket stays (Supabase protects bucket
-- deletion) but with no policies nobody can read or write it.
drop policy if exists resumes_select_own on storage.objects;
drop policy if exists resumes_insert_own on storage.objects;
drop policy if exists resumes_update_own on storage.objects;
drop policy if exists resumes_delete_own on storage.objects;

-- ---------------------------------------------------------------------------
-- profiles: who is sending, and what they want
-- ---------------------------------------------------------------------------

alter table public.profiles
  drop column if exists headline,
  drop column if exists resume_path,
  drop column if exists resume_file_name,
  drop column if exists resume_parsed,
  drop column if exists resume_parsed_at,
  drop column if exists story_answers,
  drop column if exists positioning_statement,
  drop column if exists target_roles,
  drop column if exists preferences,
  drop column if exists writing_sample;

alter table public.profiles
  add column goal text check (goal in ('job', 'clients', 'partners', 'investors', 'other')),
  add column about text check (char_length(about) <= 500),
  add column offer text check (char_length(offer) <= 300),
  add column proof_points text[] not null default '{}'
    check (coalesce(array_length(proof_points, 1), 0) <= 5),
  add column link text check (char_length(link) <= 300);

comment on table public.profiles is 'One row per user: who they are, what they want, tone, sending limit.';

-- ---------------------------------------------------------------------------
-- campaigns: one goal, one ask, one list of people, one email
-- ---------------------------------------------------------------------------

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,

  name text not null check (char_length(name) between 1 and 120),
  goal text not null check (goal in ('job', 'clients', 'partners', 'investors', 'other')),
  ask text not null check (char_length(ask) between 1 and 200),

  write_mode text not null default 'template' check (write_mode in ('template', 'ai')),
  subject_template text check (char_length(subject_template) <= 200),
  body_template text check (char_length(body_template) <= 5000),
  follow_up_1_template text check (char_length(follow_up_1_template) <= 2000),
  follow_up_2_template text check (char_length(follow_up_2_template) <= 2000),
  follow_ups_enabled boolean not null default true,

  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'archived')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (id, user_id)
);

create index campaigns_user_idx on public.campaigns (user_id, created_at desc);

create trigger campaigns_set_updated_at
  before update on public.campaigns
  for each row execute function private.set_updated_at();

alter table public.campaigns enable row level security;

create policy campaigns_owner_all on public.campaigns
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.campaigns from anon, authenticated;
grant select, insert, update, delete on public.campaigns to authenticated;
grant all on public.campaigns to service_role;

-- ---------------------------------------------------------------------------
-- contacts: the people in a campaign, from a spreadsheet or added by hand
-- ---------------------------------------------------------------------------

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  campaign_id uuid not null,

  email text not null check (email = lower(email) and position('@' in email) > 1),
  first_name text check (char_length(first_name) <= 100),
  last_name text check (char_length(last_name) <= 100),
  company text check (char_length(company) <= 200),
  role text check (char_length(role) <= 200),
  note text check (char_length(note) <= 1000),
  -- Any other spreadsheet columns, usable as {placeholders} in templates.
  custom_fields jsonb not null default '{}'::jsonb,

  source text not null default 'upload' check (source in ('upload', 'manual', 'sample')),
  -- Made-up contacts for trying LeadX without Gmail. They can only receive simulated sends.
  is_sample boolean not null default false,

  status text not null default 'to_contact'
    check (status in ('to_contact', 'contacted', 'replied', 'meeting', 'won', 'not_interested', 'unsubscribed', 'bounced')),
  status_changed_at timestamptz not null default now(),
  -- "Never email again" for this contact, set by the user.
  do_not_contact boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (id, user_id),
  unique (campaign_id, email),
  foreign key (campaign_id, user_id) references public.campaigns (id, user_id) on delete cascade
);

create index contacts_campaign_idx on public.contacts (campaign_id, created_at);
create index contacts_user_email_idx on public.contacts (user_id, email);

create trigger contacts_set_updated_at
  before update on public.contacts
  for each row execute function private.set_updated_at();

create function private.touch_status_changed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;
  return new;
end;
$$;

create trigger contacts_touch_status_changed_at
  before update on public.contacts
  for each row execute function private.touch_status_changed_at();

alter table public.contacts enable row level security;

create policy contacts_owner_all on public.contacts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.contacts from anon, authenticated;
grant select, insert, update, delete on public.contacts to authenticated;
grant all on public.contacts to service_role;

-- ---------------------------------------------------------------------------
-- imports: what happened to each uploaded spreadsheet
-- ---------------------------------------------------------------------------

create table public.imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  campaign_id uuid not null,
  file_name text check (char_length(file_name) <= 300),
  total_rows integer not null default 0,
  imported integer not null default 0,
  -- [{ "row": 4, "reason": "duplicate" }, ...]
  skipped jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),

  foreign key (campaign_id, user_id) references public.campaigns (id, user_id) on delete cascade
);

create index imports_campaign_idx on public.imports (campaign_id, created_at desc);

alter table public.imports enable row level security;

create policy imports_owner_all on public.imports
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.imports from anon, authenticated;
grant select, insert, delete on public.imports to authenticated;
grant all on public.imports to service_role;

-- ---------------------------------------------------------------------------
-- sequences: first email + up to two follow-ups for one contact
-- ---------------------------------------------------------------------------

create table public.sequences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null,
  campaign_id uuid not null,

  status text not null default 'active' check (status in ('active', 'completed', 'stopped')),
  stop_reason text
    check (stop_reason in ('replied', 'opted_out', 'bounced', 'manual', 'suppressed', 'failed')),
  follow_up_days integer[] not null default '{3,7}'
    check (coalesce(array_length(follow_up_days, 1), 0) <= 2),

  gmail_thread_id text,
  started_at timestamptz,
  stopped_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (id, user_id),
  foreign key (contact_id, user_id) references public.contacts (id, user_id) on delete cascade,
  foreign key (campaign_id, user_id) references public.campaigns (id, user_id) on delete cascade
);

create unique index sequences_one_active_per_contact
  on public.sequences (contact_id)
  where status = 'active';
create index sequences_user_status_idx on public.sequences (user_id, status);

create trigger sequences_set_updated_at
  before update on public.sequences
  for each row execute function private.set_updated_at();

alter table public.sequences enable row level security;

create policy sequences_owner_all on public.sequences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.sequences from anon, authenticated;
grant select, insert, update, delete on public.sequences to authenticated;
grant all on public.sequences to service_role;

-- ---------------------------------------------------------------------------
-- messages: drafts, scheduled and sent emails for a contact
-- ---------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null,
  campaign_id uuid not null,
  sequence_id uuid,

  type text not null check (type in ('initial', 'follow_up', 'reply')),
  subject text,
  body text not null default '',

  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled')),
  -- 0 = first email, 1 and 2 = follow-ups.
  sequence_step integer not null default 0 check (sequence_step between 0 and 2),

  -- Set only when the user explicitly approves this message for sending.
  approved_at timestamptz,
  scheduled_at timestamptz,
  sent_at timestamptz,

  gmail_message_id text,
  gmail_thread_id text,
  rfc_message_id text,
  error text,

  quality jsonb,
  -- Template placeholders that had no value for this contact.
  missing_fields text[] not null default '{}',
  model text,
  prompt_id text,
  prompt_version integer,
  is_sample boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (id, user_id),
  foreign key (contact_id, user_id) references public.contacts (id, user_id) on delete cascade,
  foreign key (campaign_id, user_id) references public.campaigns (id, user_id) on delete cascade,
  foreign key (sequence_id, user_id) references public.sequences (id, user_id)
    on delete set null (sequence_id),

  -- A message cannot be queued or sent without the user's approval.
  check (status not in ('scheduled', 'sending', 'sent') or approved_at is not null)
);

-- One first email per contact (a cancelled one can be replaced).
create unique index messages_one_initial_per_contact
  on public.messages (contact_id)
  where type = 'initial' and status <> 'cancelled';
create index messages_campaign_idx on public.messages (campaign_id, type, status);
create index messages_contact_idx on public.messages (contact_id, created_at desc);
create index messages_due_idx on public.messages (scheduled_at) where status = 'scheduled';
create index messages_sequence_idx on public.messages (sequence_id) where sequence_id is not null;

create trigger messages_set_updated_at
  before update on public.messages
  for each row execute function private.set_updated_at();

alter table public.messages enable row level security;

create policy messages_owner_all on public.messages
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.messages from anon, authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant all on public.messages to service_role;

-- ---------------------------------------------------------------------------
-- threads + thread_messages: Gmail conversations LeadX started
-- ---------------------------------------------------------------------------

create table public.threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null,
  sequence_id uuid,
  gmail_thread_id text not null,

  subject text,
  snippet text,
  last_message_at timestamptz,
  last_inbound_at timestamptz,

  classification text
    check (classification in ('interested', 'referral', 'not_now', 'not_interested', 'opt_out')),
  classification_reason text,
  suggested_reply text,
  classified_at timestamptz,
  is_sample boolean not null default false,

  -- True while there is a reply the user has not dealt with yet.
  needs_attention boolean not null default false,
  handled_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (id, user_id),
  unique (user_id, gmail_thread_id),
  foreign key (contact_id, user_id) references public.contacts (id, user_id) on delete cascade,
  foreign key (sequence_id, user_id) references public.sequences (id, user_id)
    on delete set null (sequence_id)
);

create index threads_user_attention_idx on public.threads (user_id, needs_attention, last_message_at desc);
create index threads_contact_idx on public.threads (contact_id);

create trigger threads_set_updated_at
  before update on public.threads
  for each row execute function private.set_updated_at();

alter table public.threads enable row level security;

create policy threads_owner_all on public.threads
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.threads from anon, authenticated;
grant select, insert, update, delete on public.threads to authenticated;
grant all on public.threads to service_role;

create table public.thread_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  thread_id uuid not null,
  message_id uuid,
  gmail_message_id text not null,

  direction text not null check (direction in ('outbound', 'inbound')),
  -- 'auto_reply' (out of office) and 'bounce' are not treated as a real reply.
  kind text not null default 'human' check (kind in ('human', 'auto_reply', 'bounce')),
  from_email text,
  from_name text,
  to_email text,
  subject text,
  body_text text,
  snippet text,
  sent_at timestamptz not null,
  created_at timestamptz not null default now(),

  unique (user_id, gmail_message_id),
  foreign key (thread_id, user_id) references public.threads (id, user_id) on delete cascade,
  foreign key (message_id, user_id) references public.messages (id, user_id)
    on delete set null (message_id)
);

create index thread_messages_thread_idx on public.thread_messages (thread_id, sent_at);

alter table public.thread_messages enable row level security;

create policy thread_messages_owner_all on public.thread_messages
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.thread_messages from anon, authenticated;
grant select, insert, update, delete on public.thread_messages to authenticated;
grant all on public.thread_messages to service_role;

-- ---------------------------------------------------------------------------
-- send_events: tamper-proof send log, also the source of truth for the daily cap
-- ---------------------------------------------------------------------------

create table public.send_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  message_id uuid,
  contact_id uuid,
  to_email text not null,

  -- 'outreach' counts towards the daily cap; 'reply' (answering someone who wrote back) does not.
  kind text not null check (kind in ('outreach', 'reply')),
  status text not null check (status in ('reserved', 'sent', 'failed')),
  provider text not null,
  error text,

  -- The calendar day in the user's own timezone that this send counts against.
  local_day date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  foreign key (message_id, user_id) references public.messages (id, user_id)
    on delete set null (message_id),
  foreign key (contact_id, user_id) references public.contacts (id, user_id)
    on delete set null (contact_id)
);

create index send_events_cap_idx on public.send_events (user_id, local_day, kind, status);
create index send_events_message_idx on public.send_events (message_id);

create trigger send_events_set_updated_at
  before update on public.send_events
  for each row execute function private.set_updated_at();

alter table public.send_events enable row level security;

-- Read-only for users: if they could delete rows they could reset their own cap.
create policy send_events_select_own on public.send_events
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.send_events from anon, authenticated;
grant select on public.send_events to authenticated;
grant all on public.send_events to service_role;

-- ---------------------------------------------------------------------------
-- claim_send_slot: the gate every email passes through
-- ---------------------------------------------------------------------------
--
-- Called by the server (service role only) immediately before handing a message
-- to the mail provider. In one transaction it:
--   1. takes a per-user lock so two sends cannot race past the cap,
--   2. checks the message is an approved, queued email that has not gone out,
--   3. checks the recipient: not sample data (unless simulated), not marked
--      do-not-contact, not suppressed, address not known to bounce,
--   4. checks the daily cap for outreach emails,
--   5. marks the message 'sending' and records a reserved send_events row.

create function public.claim_send_slot(
  p_user_id uuid,
  p_message_id uuid,
  p_provider text,
  p_now timestamptz default now(),
  -- Only honoured for replies, where the contact may have written from a different address.
  p_reply_to_email text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_message public.messages%rowtype;
  v_contact public.contacts%rowtype;
  v_kind text;
  v_to_email text;
  v_day date;
  v_used integer := 0;
  v_event_id uuid;
  v_now timestamptz := coalesce(p_now, now());
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 7001));

  select * into v_profile from public.profiles where id = p_user_id;
  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'profile_not_found');
  end if;

  select * into v_message
  from public.messages
  where id = p_message_id and user_id = p_user_id
  for update;
  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'message_not_found');
  end if;

  if v_message.status = 'sent' or v_message.status = 'sending' then
    return jsonb_build_object('allowed', false, 'reason', 'already_sent');
  end if;
  if v_message.status <> 'scheduled' then
    return jsonb_build_object('allowed', false, 'reason', 'not_queued');
  end if;
  if v_message.approved_at is null then
    return jsonb_build_object('allowed', false, 'reason', 'not_approved');
  end if;
  if coalesce(btrim(v_message.body), '') = '' then
    return jsonb_build_object('allowed', false, 'reason', 'empty_body');
  end if;

  select * into v_contact
  from public.contacts
  where id = v_message.contact_id and user_id = p_user_id;
  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'contact_not_found');
  end if;

  v_kind := case when v_message.type = 'reply' then 'reply' else 'outreach' end;

  -- Outreach goes to the address on file. A reply may go to the address the contact wrote from.
  v_to_email := lower(btrim(coalesce(
    case when v_kind = 'reply' then nullif(btrim(p_reply_to_email), '') end,
    v_contact.email,
    ''
  )));

  if v_to_email = '' then
    return jsonb_build_object('allowed', false, 'reason', 'missing_email');
  end if;
  if v_contact.is_sample and p_provider <> 'mock' then
    return jsonb_build_object('allowed', false, 'reason', 'sample_data');
  end if;
  if v_contact.do_not_contact then
    return jsonb_build_object('allowed', false, 'reason', 'do_not_contact');
  end if;
  if v_kind = 'outreach' and v_contact.status in ('unsubscribed', 'bounced') then
    return jsonb_build_object('allowed', false, 'reason', 'do_not_contact');
  end if;
  if exists (
    select 1 from public.suppressions s
    where s.user_id = p_user_id
      and s.email in (v_to_email, v_contact.email)
  ) then
    return jsonb_build_object('allowed', false, 'reason', 'suppressed');
  end if;

  begin
    v_day := (v_now at time zone v_profile.timezone)::date;
  exception when others then
    v_day := (v_now at time zone 'UTC')::date;
  end;

  if v_kind = 'outreach' then
    -- A reservation that never completed stops counting after 15 minutes.
    select count(*) into v_used
    from public.send_events e
    where e.user_id = p_user_id
      and e.kind = 'outreach'
      and e.local_day = v_day
      and (e.status = 'sent' or (e.status = 'reserved' and e.created_at > v_now - interval '15 minutes'));

    if v_used >= v_profile.daily_send_cap then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'daily_cap_reached',
        'used', v_used,
        'cap', v_profile.daily_send_cap,
        'local_day', v_day
      );
    end if;
  end if;

  update public.messages set status = 'sending' where id = p_message_id;

  insert into public.send_events (user_id, message_id, contact_id, to_email, kind, status, provider, local_day, created_at)
  values (p_user_id, p_message_id, v_contact.id, v_to_email, v_kind, 'reserved', p_provider, v_day, v_now)
  returning id into v_event_id;

  return jsonb_build_object(
    'allowed', true,
    'event_id', v_event_id,
    'kind', v_kind,
    'to_email', v_to_email,
    'used', case when v_kind = 'outreach' then v_used + 1 else v_used end,
    'cap', v_profile.daily_send_cap,
    'local_day', v_day
  );
end;
$$;

revoke all on function public.claim_send_slot(uuid, uuid, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.claim_send_slot(uuid, uuid, text, timestamptz, text) to service_role;
