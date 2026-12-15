-- Member-only sermons and articles.
--
-- Sermons and articles now carry two independent publish switches:
--
--   published          "Publish to website": the public site (/resources/sermons,
--                      /blog, the homepage, the feed, the sitemap). Unchanged, so
--                      every public read and policy keeps working as before.
--   members_published  "Publish to members": the members portal Sermons and
--                      Articles tabs. Approved members only.
--
-- A row with members_published on and published off is member-only content:
-- approved members read it in the portal and the public never sees it. Both
-- off is a draft that only editors see.
--
-- Existing rows: members_published copies published, so everything already on
-- the website also shows in the members portal and drafts stay drafts. Nothing
-- changes on the public site. The backfill runs only when the column is first
-- added, so re-running this migration never overwrites an editor's choice.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'sermons' and column_name = 'members_published'
  ) then
    alter table public.sermons add column members_published boolean not null default false;
    update public.sermons set members_published = published;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'blog_posts' and column_name = 'members_published'
  ) then
    alter table public.blog_posts add column members_published boolean not null default false;
    update public.blog_posts set members_published = published;
  end if;
end
$$;

create index if not exists sermons_members_published_date_idx
  on public.sermons (members_published, date desc);
create index if not exists blog_posts_members_published_date_idx
  on public.blog_posts (members_published, date_published desc);

-- Approved members read whatever is published to members. Policies are
-- permissive (OR'd), so the existing "Public read published …" and
-- "Editors read all …" policies still apply alongside these.
drop policy if exists "Members read member-published sermons" on public.sermons;
create policy "Members read member-published sermons"
  on public.sermons for select
  to authenticated
  using (members_published = true and public.is_approved_member());

drop policy if exists "Members read member-published posts" on public.blog_posts;
create policy "Members read member-published posts"
  on public.blog_posts for select
  to authenticated
  using (members_published = true and public.is_approved_member());
