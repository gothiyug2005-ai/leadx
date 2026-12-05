-- Formatted emails, saved templates and attachments.
--
-- * campaigns.body_html_template: the first email with formatting (bold,
--   links, lists, tables). body_template keeps its plain-text version.
-- * messages.body_html: the formatted version of a drafted email, if any.
-- * email_templates: emails saved to reuse in other campaigns.
-- * campaign_attachments + private "attachments" bucket: files sent with
--   every first email of a campaign.

alter table public.campaigns
  add column body_html_template text check (char_length(body_html_template) <= 50000);

-- Tables make the plain-text version longer, so allow more room.
alter table public.campaigns
  drop constraint campaigns_body_template_check,
  add constraint campaigns_body_template_check check (char_length(body_template) <= 20000);

alter table public.messages
  add column body_html text check (char_length(body_html) <= 60000);

-- ---------------------------------------------------------------------------
-- email_templates: saved emails, one owner each
-- ---------------------------------------------------------------------------

create table public.email_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  subject text not null check (char_length(subject) between 1 and 200),
  body_html text not null check (char_length(body_html) between 1 and 50000),
  follow_up_1 text check (char_length(follow_up_1) <= 2000),
  follow_up_2 text check (char_length(follow_up_2) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index email_templates_user_idx on public.email_templates (user_id, updated_at desc);

create trigger email_templates_set_updated_at
  before update on public.email_templates
  for each row execute function private.set_updated_at();

alter table public.email_templates enable row level security;

create policy email_templates_owner_all on public.email_templates
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.email_templates from anon, authenticated;
grant select, insert, update, delete on public.email_templates to authenticated;
grant all on public.email_templates to service_role;

-- ---------------------------------------------------------------------------
-- campaign_attachments: up to 3 files per campaign (checked in the app)
-- ---------------------------------------------------------------------------

create table public.campaign_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  campaign_id uuid not null,
  file_name text not null check (char_length(file_name) between 1 and 200),
  mime_type text not null check (mime_type in (
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png',
    'image/jpeg'
  )),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  foreign key (campaign_id, user_id) references public.campaigns (id, user_id) on delete cascade
);

create index campaign_attachments_campaign_idx on public.campaign_attachments (campaign_id);

alter table public.campaign_attachments enable row level security;

create policy campaign_attachments_owner_all on public.campaign_attachments
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.campaign_attachments from anon, authenticated;
grant select, insert, delete on public.campaign_attachments to authenticated;
grant all on public.campaign_attachments to service_role;

-- ---------------------------------------------------------------------------
-- Storage: private bucket, one folder per user
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'attachments', 'attachments', false, 10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png',
    'image/jpeg'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy attachments_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy attachments_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy attachments_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
