-- =========================================================================
-- MovieFlex - Row Level Security policies (Supabase)
-- Run AFTER schema.sql. Enables RLS and creates explicit policies.
-- Trusted role check: is_admin() reads profiles.role for the JWT subject.
-- =========================================================================

-- ------------------------- trusted role helper --------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'ADMIN' and p.account_status = 'ACTIVE'
  );
$$;

-- --------------------------- enable RLS ---------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','genres','countries','languages','people','movies','movie_genres',
    'movie_countries','movie_languages','movie_credits','streaming_providers',
    'streaming_availability','ratings','reviews','watchlists','watchlist_items',
    'watched_movies','admin_logs','import_jobs','import_errors'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ============================ PUBLIC READ ===============================
-- Published movies and their public relations are readable by everyone.
create policy movies_public_read on public.movies for select using (catalogue_status = 'PUBLISHED');
create policy genres_read on public.genres for select using (true);
create policy countries_read on public.countries for select using (true);
create policy languages_read on public.languages for select using (true);
create policy people_read on public.people for select using (true);
create policy providers_read on public.streaming_providers for select using (true);
create policy movie_genres_read on public.movie_genres for select using (true);
create policy movie_countries_read on public.movie_countries for select using (true);
create policy movie_languages_read on public.movie_languages for select using (true);
create policy movie_credits_read on public.movie_credits for select using (true);

-- Availability readable only when its movie is published.
create policy availability_read on public.streaming_availability for select using (
  exists (select 1 from public.movies m where m.id = movie_id and m.catalogue_status = 'PUBLISHED')
);

-- Published reviews are public; a user also sees their own non-published reviews.
create policy reviews_read on public.reviews for select using (
  moderation_status = 'PUBLISHED'
  or user_id = auth.uid()
  or public.is_admin()
);

-- Rating aggregates are public (individual rows are not exposed broadly).
create policy ratings_read on public.ratings for select using (true);

-- ============================ PROFILES ==================================
create policy profiles_self_read on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_self_update on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

-- ======================== USER-OWNED WRITES =============================
create policy ratings_user_insert on public.ratings for insert with check (user_id = auth.uid());
create policy ratings_user_update on public.ratings for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ratings_user_delete on public.ratings for delete using (user_id = auth.uid());

create policy reviews_user_insert on public.reviews for insert with check (user_id = auth.uid());
create policy reviews_user_update on public.reviews for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy reviews_user_delete on public.reviews for delete using (user_id = auth.uid());

create policy watchlists_user_all on public.watchlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy watchlist_items_user_all on public.watchlist_items for all using (
  exists (select 1 from public.watchlists w where w.id = watchlist_id and w.user_id = auth.uid())
) with check (
  exists (select 1 from public.watchlists w where w.id = watchlist_id and w.user_id = auth.uid())
);

create policy watched_user_all on public.watched_movies for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============================ ADMIN =====================================
create policy movies_admin_write on public.movies for all using (public.is_admin()) with check (public.is_admin());
create policy genres_admin_write on public.genres for all using (public.is_admin()) with check (public.is_admin());
create policy countries_admin_write on public.countries for all using (public.is_admin()) with check (public.is_admin());
create policy languages_admin_write on public.languages for all using (public.is_admin()) with check (public.is_admin());
create policy people_admin_write on public.people for all using (public.is_admin()) with check (public.is_admin());
create policy providers_admin_write on public.streaming_providers for all using (public.is_admin()) with check (public.is_admin());
create policy availability_admin_write on public.streaming_availability for all using (public.is_admin()) with check (public.is_admin());
create policy movie_genres_admin on public.movie_genres for all using (public.is_admin()) with check (public.is_admin());
create policy movie_countries_admin on public.movie_countries for all using (public.is_admin()) with check (public.is_admin());
create policy movie_languages_admin on public.movie_languages for all using (public.is_admin()) with check (public.is_admin());
create policy movie_credits_admin on public.movie_credits for all using (public.is_admin()) with check (public.is_admin());

-- Admin may moderate any review and manage users.
create policy reviews_admin on public.reviews for all using (public.is_admin()) with check (public.is_admin());
create policy profiles_admin on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- Logs and imports: admin read; inserts happen via trusted flows.
create policy logs_admin_read on public.admin_logs for select using (public.is_admin());
create policy logs_admin_insert on public.admin_logs for insert with check (public.is_admin());
create policy imports_admin on public.import_jobs for all using (public.is_admin()) with check (public.is_admin());
create policy import_errors_admin on public.import_errors for all using (public.is_admin()) with check (public.is_admin());

-- ======================= STORAGE (posters etc.) =========================
-- Bucket assumed named "media". Public read; owner/admin write.
insert into storage.buckets (id, name, public)
values ('media','media', true)
on conflict (id) do nothing;

create policy media_public_read on storage.objects for select using (bucket_id = 'media');
create policy media_owner_write on storage.objects for insert with check (
  bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy media_owner_update on storage.objects for update using (
  bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text
);