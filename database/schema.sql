-- =========================================================================
-- MovieFlex - PostgreSQL schema (Supabase)
-- Run in the Supabase SQL editor. Idempotent-ish; safe to re-run for dev.
-- =========================================================================

create extension if not exists "pgcrypto";

-- ----------------------------- profiles ---------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text unique,
  email text unique,
  avatar_url text,
  role text not null default 'USER' check (role in ('USER','ADMIN')),
  preferred_country_id text,
  account_status text not null default 'ACTIVE' check (account_status in ('ACTIVE','SUSPENDED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------ genres ----------------------------------
create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique
);

-- ----------------------------- countries --------------------------------
create table if not exists public.countries (
  id text primary key,
  country_name text not null,
  iso_code text
);

-- ----------------------------- languages --------------------------------
create table if not exists public.languages (
  id text primary key,
  language_name text not null,
  iso_code text
);

-- ------------------------------- people ---------------------------------
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  biography text,
  profile_image_path text
);

-- ------------------------------- movies ---------------------------------
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  original_title text,
  slug text unique,
  release_date date,
  release_year int,
  synopsis text,
  runtime_minutes int check (runtime_minutes is null or runtime_minutes > 0),
  country_of_production text references public.countries(id),
  original_language text references public.languages(id),
  poster_path text,
  backdrop_path text,
  trailer_url text,
  imdb_id text,
  tmdb_id bigint,
  imdb_rating numeric(3,1) check (imdb_rating is null or (imdb_rating >= 0 and imdb_rating <= 10)),
  tmdb_rating numeric(3,1) check (tmdb_rating is null or (tmdb_rating >= 0 and tmdb_rating <= 10)),
  popularity int not null default 0,
  catalogue_status text not null default 'DRAFT' check (catalogue_status in ('DRAFT','PUBLISHED','ARCHIVED')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_movies_status on public.movies(catalogue_status);
create index if not exists idx_movies_year on public.movies(release_year);
create index if not exists idx_movies_pop on public.movies(popularity desc);

-- ---------------------------- movie_genres ------------------------------
create table if not exists public.movie_genres (
  movie_id uuid not null references public.movies(id) on delete cascade,
  genre_id uuid not null references public.genres(id) on delete cascade,
  primary key (movie_id, genre_id)
);

-- --------------------------- movie_countries ----------------------------
create table if not exists public.movie_countries (
  movie_id uuid not null references public.movies(id) on delete cascade,
  country_id text not null references public.countries(id) on delete cascade,
  relationship_type text default 'PRODUCTION',
  primary key (movie_id, country_id)
);

-- --------------------------- movie_languages ----------------------------
create table if not exists public.movie_languages (
  movie_id uuid not null references public.movies(id) on delete cascade,
  language_id text not null references public.languages(id) on delete cascade,
  language_type text default 'ORIGINAL',
  primary key (movie_id, language_id)
);

-- ---------------------------- movie_credits -----------------------------
create table if not exists public.movie_credits (
  id uuid primary key default gen_random_uuid(),
  movie_id uuid not null references public.movies(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  credit_type text not null check (credit_type in ('ACTOR','DIRECTOR','WRITER','PRODUCER','CINEMATOGRAPHER')),
  character_name text,
  display_order int default 0
);
create index if not exists idx_credits_movie on public.movie_credits(movie_id);

-- ------------------------- streaming_providers --------------------------
create table if not exists public.streaming_providers (
  id text primary key,
  provider_name text not null,
  logo_path text,
  website_url text,
  brand_color text,
  is_active boolean not null default true
);

-- ------------------------ streaming_availability ------------------------
create table if not exists public.streaming_availability (
  id uuid primary key default gen_random_uuid(),
  movie_id uuid not null references public.movies(id) on delete cascade,
  provider_id text not null references public.streaming_providers(id),
  country_id text not null references public.countries(id),
  availability_type text not null check (availability_type in ('SUBSCRIPTION','FREE','ADS_SUPPORTED','RENTAL','PURCHASE')),
  provider_url text,
  verification_status text not null default 'UNVERIFIED' check (verification_status in ('VERIFIED','UNVERIFIED')),
  data_source text,
  last_verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (movie_id, provider_id, country_id)
);
create index if not exists idx_avail_country on public.streaming_availability(country_id);

-- ------------------------------- ratings --------------------------------
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id uuid not null references public.movies(id) on delete cascade,
  rating int not null check (rating between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, movie_id)
);
create index if not exists idx_ratings_movie on public.ratings(movie_id);

-- ------------------------------- reviews --------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id uuid not null references public.movies(id) on delete cascade,
  review_title text not null,
  review_content text not null,
  contains_spoilers boolean not null default false,
  moderation_status text not null default 'PUBLISHED' check (moderation_status in ('PENDING','PUBLISHED','HIDDEN','REJECTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_reviews_movie on public.reviews(movie_id, moderation_status);

-- ------------------------------ watchlists ------------------------------
create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.watchlist_items (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.watchlists(id) on delete cascade,
  movie_id uuid not null references public.movies(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (watchlist_id, movie_id)
);

-- ---------------------------- watched_movies ----------------------------
create table if not exists public.watched_movies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  movie_id uuid not null references public.movies(id) on delete cascade,
  watched_at timestamptz not null default now(),
  unique (user_id, movie_id)
);

-- ------------------------------ admin_logs ------------------------------
create table if not exists public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action_type text not null,
  target_type text,
  target_id text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------- import_jobs ------------------------------
create table if not exists public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid references public.profiles(id),
  filename text,
  status text not null default 'PROCESSING',
  total_rows int default 0,
  successful_rows int default 0,
  failed_rows int default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create table if not exists public.import_errors (
  id uuid primary key default gen_random_uuid(),
  import_job_id uuid not null references public.import_jobs(id) on delete cascade,
  row_number int,
  field_name text,
  error_message text,
  original_value text
);

-- --------------------- updated_at auto-maintenance ----------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','movies','streaming_availability','ratings','reviews']
  loop
    execute format('drop trigger if exists trg_touch_%1$s on public.%1$s', t);
    execute format('create trigger trg_touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;