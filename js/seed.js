/* =========================================================================
   MovieFlex - Local demo seed (MOCK MODE)
   -------------------------------------------------------------------------
   Builds an in-memory relational dataset that mirrors the production schema.
   All records are CLEARLY DEMO DATA used only for local/offline preview.
   Posters/backdrops are generated SVG data-URIs so nothing is fetched from
   the network. Replace with the owner's spreadsheet / TMDB data later.
   Exposes MF.seed.build() -> db object  and  MF.seed.fresh() -> deep clone.
   ========================================================================= */
window.MF = window.MF || {};

MF.seed = (function () {
  "use strict";
  var U = MF.util;

  function build() {
    var now = new Date().toISOString();
    var db = {
      meta: { version: 1, seededAt: now, demo: true },
      profiles: [],
      movies: [],
      genres: [],
      countries: [],
      languages: [],
      people: [],
      movie_genres: [],
      movie_countries: [],
      movie_languages: [],
      movie_credits: [],
      streaming_providers: [],
      streaming_availability: [],
      ratings: [],
      reviews: [],
      watchlists: [],
      watchlist_items: [],
      watched_movies: [],
      admin_logs: [],
      import_jobs: [],
      import_errors: [],
      sessions: [],
    };

    /* ----------------------------- Countries ----------------------------- */
    [
      ["bd", "Bangladesh", "BD"],
      ["us", "United States", "US"],
      ["gb", "United Kingdom", "GB"],
      ["in", "India", "IN"],
      ["jp", "Japan", "JP"],
      ["kr", "South Korea", "KR"],
      ["fr", "France", "FR"],
      ["ca", "Canada", "CA"],
      ["au", "Australia", "AU"],
      ["de", "Germany", "DE"],
    ].forEach(function (c) {
      db.countries.push({
        id: c[0],
        country_name: c[1],
        iso_code: c[2],
      });
    });

    /* ----------------------------- Languages ----------------------------- */
    [
      ["bn", "Bengali", "BN"],
      ["en", "English", "EN"],
      ["hi", "Hindi", "HI"],
      ["ja", "Japanese", "JA"],
      ["ko", "Korean", "KO"],
      ["fr", "French", "FR"],
    ].forEach(function (l) {
      db.languages.push({
        id: l[0],
        language_name: l[1],
        iso_code: l[2],
      });
    });

    /* ------------------------------ Genres ------------------------------- */
    [
      ["action", "Action"],
      ["adventure", "Adventure"],
      ["animation", "Animation"],
      ["comedy", "Comedy"],
      ["documentary", "Documentary"],
      ["drama", "Drama"],
      ["horror", "Horror"],
      ["romance", "Romance"],
      ["scifi", "Science Fiction"],
      ["thriller", "Thriller"],
    ].forEach(function (g) {
      db.genres.push({ id: g[0], name: g[1], slug: g[0] });
    });

    /* --------------------------- Streaming providers --------------------- */
    [
      ["netflix", "Netflix", "https://netflix.com", "#e50914"],
      ["prime", "Prime Video", "https://primevideo.com", "#00a8e1"],
      ["disney", "Disney+", "https://disneyplus.com", "#113ccf"],
      ["max", "Max", "https://max.com", "#7b2ff7"],
      ["appletv", "Apple TV+", "https://tv.apple.com", "#111111"],
      ["hulu", "Hulu", "https://hulu.com", "#1ce783"],
      ["youtube", "YouTube (Free)", "https://youtube.com", "#ff0000"],
    ].forEach(function (p) {
      db.streaming_providers.push({
        id: p[0],
        provider_name: p[1],
        website_url: p[2],
        logo_path: null,
        brand_color: p[3],
        is_active: true,
      });
    });

    /* ------------------------------ People ------------------------------- */
    var people = [
      ["p_nolan", "Christopher Nolan"],
      ["p_nolan2", "Emma Thomas"],
      ["p_peele", "Jordan Peele"],
      ["p_miyazaki", "Hayao Miyazaki"],
      ["p_bong", "Bong Joon-ho"],
      ["p_ramy", "Ramy Youssef"],
      ["p_atten", "Amber Templemore"],
      ["p_dune", "Denis Villeneuve"],
      ["p_torres", "Anya Taylor-Joy"],
      ["p_rahman", "A. R. Rahman"],
      ["p_kjh", "Kabir Khan"],
      ["p_act1", "Leonardo DiCaprio"],
      ["p_act2", "Florence Pugh"],
      ["p_act3", "Timothee Chalamet"],
      ["p_act4", "Zendaya"],
      ["p_act5", "Song Kang-ho"],
      ["p_act6", "Shah Rukh Khan"],
      ["p_act7", "Nayanthara"],
    ];
    people.forEach(function (p) {
      db.people.push({
        id: p[0],
        full_name: p[1],
        biography: null,
        profile_image_path: null,
      });
    });

    /* ------------------------------ Movies ------------------------------- */
    // helper to add a movie + its relations
    function addMovie(m) {
      var id = m.id;
      db.movies.push({
        id: id,
        title: m.title,
        original_title: m.original_title || m.title,
        slug: m.slug || U.slugify(m.title),
        release_date: m.release_date,
        release_year: m.release_year,
        synopsis: m.synopsis,
        runtime_minutes: m.runtime,
        country_of_production: m.country,
        original_language: m.language,
        poster_path: U.poster(m.title, m.c1, m.c2),
        backdrop_path: U.backdrop(m.c1, m.c2),
        trailer_url: m.trailer || null,
        imdb_id: m.imdb || null,
        tmdb_id: m.tmdb || null,
        imdb_rating: m.imdb_rating != null ? m.imdb_rating : null,
        tmdb_rating: m.tmdb_rating != null ? m.tmdb_rating : null,
        popularity: m.popularity != null ? m.popularity : 0,
        catalogue_status: m.status || "PUBLISHED",
        created_by: "seed",
        created_at: now,
        updated_at: now,
      });
      (m.genres || []).forEach(function (g) {
        db.movie_genres.push({ movie_id: id, genre_id: g });
      });
      (m.countries || []).forEach(function (c) {
        db.movie_countries.push({
          movie_id: id,
          country_id: c,
          relationship_type: "PRODUCTION",
        });
      });
      (m.languages || []).forEach(function (l) {
        db.movie_languages.push({
          movie_id: id,
          language_id: l,
          language_type: "ORIGINAL",
        });
      });
      (m.credits || []).forEach(function (c, i) {
        db.movie_credits.push({
          id: U.uid("mc"),
          movie_id: id,
          person_id: c[0],
          credit_type: c[1],
          character_name: c[2] || null,
          display_order: i,
        });
      });
      (m.availability || []).forEach(function (a) {
        db.streaming_availability.push({
          id: U.uid("sa"),
          movie_id: id,
          provider_id: a[0],
          country_id: a[1],
          availability_type: a[2],
          provider_url: a[3] || null,
          verification_status: a[4] || "VERIFIED",
          data_source: a[5] || "Demo Seed",
          last_verified_at: a[6] || now,
          expires_at: null,
          created_at: now,
          updated_at: now,
        });
      });
    }

    addMovie({
      id: "m_dune",
      title: "Dune: Part Two",
      release_date: "2024-02-27",
      release_year: 2024,
      runtime: 166,
      country: "us",
      language: "en",
      imdb: "tt15239678",
      tmdb: 693134,
      imdb_rating: 8.5,
      tmdb_rating: 8.2,
      popularity: 98,
      c1: "#c2703d",
      c2: "#1a0f0a",
      trailer: "https://www.youtube.com/watch?v=Way9Dexny3w",
      genres: ["scifi", "adventure", "action"],
      countries: ["us", "ca"],
      languages: ["en"],
      credits: [
        ["p_dune", "DIRECTOR", null],
        ["p_act3", "ACTOR", "Paul Atreides"],
        ["p_act4", "ACTOR", "Chani"],
      ],
      availability: [
        ["max", "us", "SUBSCRIPTION", "https://max.com", "VERIFIED"],
        ["max", "gb", "SUBSCRIPTION", "https://max.com", "VERIFIED"],
        ["prime", "bd", "RENTAL", "https://primevideo.com", "UNVERIFIED"],
      ],
      synopsis:
        "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.",
    });

    addMovie({
      id: "m_oppenheimer",
      title: "Oppenheimer",
      release_date: "2023-07-21",
      release_year: 2023,
      runtime: 181,
      country: "us",
      language: "en",
      imdb: "tt15398776",
      tmdb: 872585,
      imdb_rating: 8.3,
      tmdb_rating: 8.1,
      popularity: 95,
      c1: "#3a3a3a",
      c2: "#0a0a0a",
      trailer: "https://www.youtube.com/watch?v=uYPbbksJxIg",
      genres: ["drama", "thriller"],
      countries: ["us", "gb"],
      languages: ["en"],
      credits: [
        ["p_nolan", "DIRECTOR", null],
        ["p_act1", "ACTOR", "J. Robert Oppenheimer"],
        ["p_act2", "ACTOR", "Jean Tatlock"],
      ],
      availability: [
        ["prime", "us", "SUBSCRIPTION", "https://primevideo.com", "VERIFIED"],
        ["netflix", "bd", "UNVERIFIED", null, "UNVERIFIED"],
      ],
      synopsis:
        "The story of American physicist J. Robert Oppenheimer and his role in the development of the atomic bomb.",
    });

    addMovie({
      id: "m_spirited",
      title: "Spirited Away",
      release_date: "2001-07-20",
      release_year: 2001,
      runtime: 125,
      country: "jp",
      language: "ja",
      imdb: "tt0245429",
      tmdb: 129,
      imdb_rating: 8.6,
      tmdb_rating: 8.5,
      popularity: 88,
      c1: "#2e8b8b",
      c2: "#0b2e2e",
      trailer: "https://www.youtube.com/watch?v=ByXuk9QqQkk",
      genres: ["animation", "adventure", "fantasy"],
      countries: ["jp"],
      languages: ["ja"],
      credits: [["p_miyazaki", "DIRECTOR", null]],
      availability: [
        ["max", "us", "SUBSCRIPTION", "https://max.com", "VERIFIED"],
        ["netflix", "bd", "UNVERIFIED", null, "UNVERIFIED"],
      ],
      synopsis:
        "A young girl enters a world ruled by gods, witches, and spirits, where humans are changed into beasts.",
    });

    addMovie({
      id: "m_parasite",
      title: "Parasite",
      release_date: "2019-05-30",
      release_year: 2019,
      runtime: 132,
      country: "kr",
      language: "ko",
      imdb: "tt6751668",
      tmdb: 496243,
      imdb_rating: 8.5,
      tmdb_rating: 8.5,
      popularity: 90,
      c1: "#4b5d3a",
      c2: "#0d120a",
      trailer: "https://www.youtube.com/watch?v=5xH0HfJHsaY",
      genres: ["thriller", "drama", "comedy"],
      countries: ["kr"],
      languages: ["ko"],
      credits: [
        ["p_bong", "DIRECTOR", null],
        ["p_act5", "ACTOR", "Ki-taek"],
      ],
      availability: [
        ["hulu", "us", "SUBSCRIPTION", "https://hulu.com", "VERIFIED"],
        ["prime", "bd", "RENTAL", "https://primevideo.com", "UNVERIFIED"],
      ],
      synopsis:
        "Greed and class discrimination threaten the newly formed relationship between the wealthy Park family and the destitute Kim clan.",
    });

    addMovie({
      id: "m_nope",
      title: "Nope",
      release_date: "2022-07-22",
      release_year: 2022,
      runtime: 130,
      country: "us",
      language: "en",
      imdb: "tt10954984",
      tmdb: 762504,
      imdb_rating: 6.8,
      tmdb_rating: 6.9,
      popularity: 80,
      c1: "#5b3a8b",
      c2: "#0b0a1a",
      trailer: "https://www.youtube.com/watch?v=Jq0wIkwP4Y8",
      genres: ["horror", "scifi", "thriller"],
      countries: ["us"],
      languages: ["en"],
      credits: [
        ["p_peele", "DIRECTOR", null],
        ["p_act2", "ACTOR", "Jupe"],
      ],
      availability: [
        ["prime", "us", "SUBSCRIPTION", "https://primevideo.com", "VERIFIED"],
      ],
      synopsis:
        "Two siblings running a horse ranch in California uncover a mysterious force in the sky.",
    });

    addMovie({
      id: "m_rrr",
      title: "RRR",
      release_date: "2022-03-24",
      release_year: 2022,
      runtime: 187,
      country: "in",
      language: "hi",
      imdb: "tt8178634",
      tmdb: 579585,
      imdb_rating: 7.8,
      tmdb_rating: 7.7,
      popularity: 84,
      c1: "#b5452b",
      c2: "#1a0a06",
      trailer: "https://www.youtube.com/watch?v=GOeUyE6FbdE",
      genres: ["action", "drama", "adventure"],
      countries: ["in"],
      languages: ["hi", "bn"],
      credits: [
        ["p_kjh", "DIRECTOR", null],
        ["p_act6", "ACTOR", "Bheem"],
      ],
      availability: [
        ["netflix", "in", "SUBSCRIPTION", "https://netflix.com", "VERIFIED"],
        ["netflix", "bd", "SUBSCRIPTION", "https://netflix.com", "UNVERIFIED"],
      ],
      synopsis:
        "Two legendary revolutionaries journey far from home before uniting to free their people.",
    });

    addMovie({
      id: "m_interstellar",
      title: "Interstellar",
      release_date: "2014-11-07",
      release_year: 2014,
      runtime: 169,
      country: "us",
      language: "en",
      imdb: "tt0816692",
      tmdb: 157336,
      imdb_rating: 8.7,
      tmdb_rating: 8.4,
      popularity: 93,
      c1: "#1f3a5f",
      c2: "#05080f",
      trailer: "https://www.youtube.com/watch?v=zSWdZVtXT7E",
      genres: ["scifi", "drama", "adventure"],
      countries: ["us", "gb"],
      languages: ["en"],
      credits: [
        ["p_nolan", "DIRECTOR", null],
        ["p_act1", "ACTOR", "Cooper"],
      ],
      availability: [
        ["prime", "us", "SUBSCRIPTION", "https://primevideo.com", "VERIFIED"],
        ["netflix", "bd", "UNVERIFIED", null, "UNVERIFIED"],
      ],
      synopsis:
        "A team of explorers travel beyond this galaxy to discover whether mankind has a future among the stars.",
    });

    addMovie({
      id: "m_la",
      title: "La Land",
      release_date: "2016-12-09",
      release_year: 2016,
      runtime: 128,
      country: "us",
      language: "en",
      imdb: "tt3783958",
      tmdb: 313369,
      imdb_rating: 8.0,
      tmdb_rating: 7.9,
      popularity: 78,
      c1: "#3b2f6b",
      c2: "#0b0a1a",
      trailer: "https://www.youtube.com/watch?v=0pdqf4P9MB8",
      genres: ["romance", "drama", "comedy"],
      countries: ["us"],
      languages: ["en"],
      credits: [["p_act3", "ACTOR", "Sebastian"]],
      availability: [["netflix", "us", "SUBSCRIPTION", "https://netflix.com", "VERIFIED"]],
      synopsis:
        "A jazz musician and an aspiring actress fall in love while pursuing their dreams in Los Angeles.",
    });

    addMovie({
      id: "m_getout",
      title: "Get Out",
      release_date: "2017-02-24",
      release_year: 2017,
      runtime: 104,
      country: "us",
      language: "en",
      imdb: "tt5052448",
      tmdb: 419430,
      imdb_rating: 7.7,
      tmdb_rating: 7.6,
      popularity: 76,
      c1: "#274b4b",
      c2: "#06100f",
      trailer: "https://www.youtube.com/watch?v=DzfpyUBpYYQ",
      genres: ["horror", "thriller"],
      countries: ["us"],
      languages: ["en"],
      credits: [["p_peele", "DIRECTOR", null]],
      availability: [["prime", "us", "SUBSCRIPTION", "https://primevideo.com", "VERIFIED"]],
      synopsis:
        "A young Black man visits his white girlfriend's family estate, where a series of disturbing discoveries lead to a shocking truth.",
    });

    addMovie({
      id: "m_kantara",
      title: "Kantara",
      release_date: "2022-09-30",
      release_year: 2022,
      runtime: 148,
      country: "in",
      language: "hi",
      imdb: "tt8217288",
      tmdb: 920121,
      imdb_rating: 8.0,
      tmdb_rating: 7.8,
      popularity: 72,
      c1: "#5a3b1f",
      c2: "#0f0a05",
      trailer: "https://www.youtube.com/watch?v=R1xKz3sVU0E",
      genres: ["action", "drama", "thriller"],
      countries: ["in"],
      languages: ["hi", "bn"],
      credits: [["p_act7", "ACTOR", "Leela"]],
      availability: [["prime", "in", "SUBSCRIPTION", "https://primevideo.com", "VERIFIED"]],
      synopsis:
        "A culture of honour and a clash with a forest officer spiral into a supernatural conflict rooted in folklore.",
    });

    addMovie({
      id: "m_pather",
      title: "Pather Panchali",
      release_date: "1955-08-26",
      release_year: 1955,
      runtime: 125,
      country: "in",
      language: "bn",
      imdb: "tt0048473",
      tmdb: 26317,
      imdb_rating: 8.4,
      tmdb_rating: 8.0,
      popularity: 55,
      c1: "#6b5b2f",
      c2: "#0f0c05",
      trailer: null,
      genres: ["drama"],
      countries: ["in"],
      languages: ["bn"],
      credits: [],
      availability: [],
      synopsis:
        "The life of a poor Bengali family in rural India, seen through the eyes of a young boy named Apu.",
    });

    addMovie({
      id: "m_whiplash",
      title: "Whiplash",
      release_date: "2014-10-10",
      release_year: 2014,
      runtime: 107,
      country: "us",
      language: "en",
      imdb: "tt2582802",
      tmdb: 244786,
      imdb_rating: 8.5,
      tmdb_rating: 8.4,
      popularity: 82,
      c1: "#7a5c1f",
      c2: "#0f0a05",
      trailer: "https://www.youtube.com/watch?v=7d_jQycdQGo",
      genres: ["drama", "thriller"],
      countries: ["us"],
      languages: ["en"],
      credits: [],
      availability: [["netflix", "us", "SUBSCRIPTION", "https://netflix.com", "VERIFIED"]],
      synopsis:
        "A promising young drummer enrolls at a cut-throat music conservatory where his dreams are mentored by an instructor who will stop at nothing to realise a student's potential.",
    });

    addMovie({
      id: "m_everything",
      title: "Everything Everywhere All at Once",
      release_date: "2022-03-25",
      release_year: 2022,
      runtime: 139,
      country: "us",
      language: "en",
      imdb: "tt6710474",
      tmdb: 545611,
      imdb_rating: 7.8,
      tmdb_rating: 7.8,
      popularity: 86,
      c1: "#8b2f5b",
      c2: "#0b0a1a",
      trailer: "https://www.youtube.com/watch?v=wxN1T1uxQ2g",
      genres: ["scifi", "action", "comedy"],
      countries: ["us"],
      languages: ["en"],
      credits: [["p_torres", "ACTOR", "Joy"]],
      availability: [["prime", "us", "SUBSCRIPTION", "https://primevideo.com", "VERIFIED"]],
      synopsis:
        "An exhausted Chinese-American woman is swept up in an insane adventure in which she alone can save existence by exploring other universes.",
    });

    addMovie({
      id: "m_dune_upcoming",
      title: "Dune: Messiah",
      release_date: "2026-12-18",
      release_year: 2026,
      runtime: null,
      country: "us",
      language: "en",
      tmdb: 693135,
      imdb_rating: null,
      tmdb_rating: null,
      popularity: 70,
      c1: "#c2703d",
      c2: "#1a0f0a",
      trailer: "https://www.youtube.com/watch?v=Way9Dexny3w",
      genres: ["scifi", "adventure"],
      countries: ["us"],
      languages: ["en"],
      credits: [["p_dune", "DIRECTOR", null]],
      availability: [],
      status: "PUBLISHED",
      synopsis:
        "The next chapter of Paul Atreides' saga. (Demo upcoming entry — details pending.)",
    });

    addMovie({
      id: "m_draft",
      title: "Untitled Project (Draft)",
      release_date: null,
      release_year: null,
      runtime: null,
      country: "us",
      language: "en",
      imdb_rating: null,
      tmdb_rating: null,
      popularity: 0,
      c1: "#333333",
      c2: "#0a0a0a",
      genres: ["drama"],
      countries: ["us"],
      languages: ["en"],
      credits: [],
      availability: [],
      status: "DRAFT",
      synopsis: "Draft record used to demonstrate the admin workflow.",
    });

    /* --------------------------- Demo profiles --------------------------- */
    // password_hash uses a lightweight non-cryptographic hash (MOCK ONLY).
    db.profiles.push({
      id: "u_admin",
      full_name: "MovieFlex Admin",
      username: "admin",
      email: MF.config.demo.admin.email,
      password_hash: hash(MF.config.demo.admin.password),
      avatar_url: null,
      role: "ADMIN",
      preferred_country_id: "bd",
      account_status: "ACTIVE",
      created_at: now,
      updated_at: now,
    });
    db.profiles.push({
      id: "u_user",
      full_name: "Demo User",
      username: "demo",
      email: MF.config.demo.user.email,
      password_hash: hash(MF.config.demo.user.password),
      avatar_url: null,
      role: "USER",
      preferred_country_id: "bd",
      account_status: "ACTIVE",
      created_at: now,
      updated_at: now,
    });

    // default watchlist for demo user
    db.watchlists.push({
      id: "wl_user",
      user_id: "u_user",
      name: "My Watchlist",
      created_at: now,
    });
    db.watchlist_items.push({ id: U.uid("wi"), watchlist_id: "wl_user", movie_id: "m_dune", created_at: now });
    db.watchlist_items.push({ id: U.uid("wi"), watchlist_id: "wl_user", movie_id: "m_interstellar", created_at: now });

    // some ratings + a review for community display
    db.ratings.push({ id: U.uid("rt"), user_id: "u_user", movie_id: "m_dune", rating: 9, created_at: now, updated_at: now });
    db.ratings.push({ id: U.uid("rt"), user_id: "u_admin", movie_id: "m_dune", rating: 10, created_at: now, updated_at: now });
    db.ratings.push({ id: U.uid("rt"), user_id: "u_admin", movie_id: "m_parasite", rating: 9, created_at: now, updated_at: now });
    db.reviews.push({
      id: U.uid("rv"),
      user_id: "u_user",
      movie_id: "m_dune",
      review_title: "A stunning continuation",
      review_content:
        "Villeneuve expands the world beautifully. The sound design and scale are best experienced on the biggest screen possible. (Demo review.)",
      contains_spoilers: false,
      moderation_status: "PUBLISHED",
      created_at: now,
      updated_at: now,
    });
    db.reviews.push({
      id: U.uid("rv"),
      user_id: "u_admin",
      movie_id: "m_dune",
      review_title: "Spoiler-heavy thoughts",
      review_content: "This contains a hidden spoiler about the ending. (Demo.)",
      contains_spoilers: true,
      moderation_status: "PENDING",
      created_at: now,
      updated_at: now,
    });

    db.admin_logs.push({
      id: U.uid("log"),
      actor_id: "u_admin",
      action_type: "SEED",
      target_type: "system",
      target_id: "seed",
      metadata: { note: "Demo seed loaded" },
      created_at: now,
    });

    return db;
  }

  // lightweight hash — NOT secure, MOCK MODE ONLY (real auth uses Supabase).
  function hash(str) {
    var h = 5381,
      i = str.length;
    while (i) h = (h * 33) ^ str.charCodeAt(--i);
    return "h" + (h >>> 0).toString(16);
  }

  function fresh() {
    return build();
  }

  return { build: build, fresh: fresh, hash: hash };
})();