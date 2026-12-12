/* =========================================================================
   MovieFlex - Seed script: imports database/movie_filled(Sheet1).csv
   into local mock DB (js/seed_excel_data.js)
   Run with: node js/seed_from_csv.js
   ========================================================================= */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const CSV_PATH = path.join(ROOT, "database", "movie_filled(Sheet1).csv");
const OUT = path.join(ROOT, "js", "seed_excel_data.js");

/* -------------------------- CSV parsing -------------------------------- */
function decodeCsv(buf) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch (e) {
    /* The source CSV is Windows-1252 (e.g. Sandra Hüller, en-dashes). */
    return new TextDecoder("windows-1252").decode(buf);
  }
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cur += c;
      }
    } else if (c === '"' && cur === "") {
      quoted = true;
    } else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\r" || c === "\n") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      cur = "";
      rows.push(row);
      row = [];
    } else {
      cur += c;
    }
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ""));
}

function csvRows() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error("CSV not found:", CSV_PATH);
    process.exit(1);
  }
  const text = decodeCsv(fs.readFileSync(CSV_PATH)).replace(/^\uFEFF/, "");
  const table = parseCsv(text);
  if (table.length < 2) {
    console.error("CSV has no data rows:", CSV_PATH);
    process.exit(1);
  }
  const headers = table[0].map((h) => String(h).trim().toLowerCase());
  return table.slice(1).map((cells) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = cells[i] != null ? String(cells[i]) : "";
    });
    return obj;
  });
}

/* -------------------------- Helpers ------------------------------------ */
function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
function truncate(str, n) {
  str = String(str);
  return str.length > n ? str.slice(0, n - 1) + "…" : str;
}
function posterSvg(title, c1, c2) {
  c1 = c1 || "#1f2a44";
  c2 = c2 || "#0b1020";
  const safe = escapeHtml(truncate(title, 28)).toUpperCase();
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' +
    c1 +
    '"/><stop offset="1" stop-color="' +
    c2 +
    '"/></linearGradient></defs><rect width="500" height="750" fill="url(#g)"/><circle cx="250" cy="250" r="150" fill="#ffffff" opacity="0.06"/><text x="250" y="470" font-family="Georgia, serif" font-size="40" font-weight="bold" fill="#22d3ee" text-anchor="middle">' +
    safe +
    "</text><text x=\"250\" y=\"520\" font-family=\"Arial, sans-serif\" font-size=\"18\" fill=\"#cbd5e1\" text-anchor=\"middle\">MovieFlex</text></svg>";
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
function backdropSvg(c1, c2) {
  c1 = c1 || "#111827";
  c2 = c2 || "#000000";
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' +
    c1 +
    '"/><stop offset="1" stop-color="' +
    c2 +
    '"/></linearGradient></defs><rect width="1280" height="720" fill="url(#b)"/><circle cx="1000" cy="180" r="260" fill="#ffffff" opacity="0.05"/></svg>';
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
function resolveColors(title) {
  const hash = [...String(title)].reduce((h, c) => h * 31 + c.charCodeAt(0), 0);
  const h1 = hash % 360;
  const h2 = (h1 + 60) % 360;
  return ["hsl(" + h1 + ", 65%, 30%)", "hsl(" + h2 + ", 65%, 15%)"];
}
function hashPassword(str) {
  let h = 5381;
  let i = str.length;
  while (i) h = (h * 33) ^ str.charCodeAt(--i);
  return "h" + (h >>> 0).toString(16);
}

/* Extract a YouTube embed URL from a watch / youtu.be / embed / shorts URL.
   A youtube.com/results?search_query=... URL carries no video id, so it
   cannot be turned into an embed URL and yields null (counted as skipped). */
function youtubeEmbed(v) {
  if (!v) return null;
  const m = String(v).match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/,
  );
  return m ? "https://www.youtube.com/embed/" + m[1] : null;
}

const COUNTRY_CODES = {
  "united states": "us",
  "united kingdom": "gb",
  bangladesh: "bd",
  india: "in",
  japan: "jp",
  "south korea": "kr",
  france: "fr",
  canada: "ca",
  australia: "au",
  germany: "de",
  china: "cn",
  "hong kong": "hk",
  taiwan: "tw",
  "new zealand": "nz",
  mexico: "mx",
  brazil: "br",
  spain: "es",
  italy: "it",
  russia: "ru",
  "south africa": "za",
  ireland: "ie",
  poland: "pl",
};
function countryCode(name) {
  return COUNTRY_CODES[String(name).toLowerCase().trim()] || "us";
}

const LANGUAGE_CODES = {
  english: "en",
  bengali: "bn",
  hindi: "hi",
  japanese: "ja",
  korean: "ko",
  french: "fr",
  spanish: "es",
  mandarin: "zh",
  chinese: "zh",
  german: "de",
  italian: "it",
  portuguese: "pt",
  russian: "ru",
  telugu: "te",
  tamil: "ta",
  malayalam: "ml",
  kannada: "kn",
  polish: "pl",
};
function languageCode(name) {
  return LANGUAGE_CODES[String(name).toLowerCase().trim()] || "en";
}

/* Only collapse asset spellings of the same genre; every other CSV genre
   (Fantasy, Crime, Mystery, ...) keeps its own entry. */
const GENRE_CANONICAL = {
  "sci-fi": { id: "scifi", name: "Science Fiction" },
  "science fiction": { id: "scifi", name: "Science Fiction" },
};
function genreIdAndName(name) {
  const key = String(name).toLowerCase().trim();
  if (GENRE_CANONICAL[key]) return GENRE_CANONICAL[key];
  return { id: slugify(name), name: String(name).trim() };
}

/* Order matters: specific names are consumed before substrings of them
   (JioHotstar before Hotstar before Disney+, HBO Max before Max). */
const PROVIDER_CATALOGUE = [
  { id: "jiohotstar", name: "JioHotstar", website_url: "https://www.jiohotstar.com", brand_color: "#0c8a3e", patterns: [/jio\s*hotstar/gi] },
  { id: "hotstar", name: "Disney+ Hotstar", website_url: "https://www.hotstar.com", brand_color: "#1266d6", patterns: [/disney\+?\s*hotstar/gi, /hotstar/gi] },
  { id: "disney", name: "Disney+", website_url: "https://disneyplus.com", brand_color: "#113ccf", patterns: [/disney\+/gi, /disney/gi] },
  { id: "prime", name: "Prime Video", website_url: "https://primevideo.com", brand_color: "#00a8e1", patterns: [/prime\s*video/gi, /amazon\s*prime/gi] },
  { id: "netflix", name: "Netflix", website_url: "https://netflix.com", brand_color: "#e50914", patterns: [/netflix/gi] },
  { id: "max", name: "Max", website_url: "https://max.com", brand_color: "#7b2ff7", patterns: [/hbo\s*max/gi, /\bmax\b/gi] },
  { id: "peacock", name: "Peacock", website_url: "https://peacocktv.com", brand_color: "#000000", patterns: [/peacock/gi] },
  { id: "paramount", name: "Paramount+", website_url: "https://paramountplus.com", brand_color: "#0064ff", patterns: [/paramount\+?/gi] },
  { id: "hulu", name: "Hulu", website_url: "https://hulu.com", brand_color: "#1ce783", patterns: [/hulu/gi] },
  { id: "appletv", name: "Apple TV+", website_url: "https://tv.apple.com", brand_color: "#111111", patterns: [/apple\s*tv\+?/gi] },
  { id: "sonyliv", name: "SonyLIV", website_url: "https://www.sonyliv.com", brand_color: "#c4161c", patterns: [/sony\s*liv/gi] },
  { id: "mubi", name: "MUBI", website_url: "https://mubi.com", brand_color: "#001489", patterns: [/mubi/gi] },
  { id: "youtube", name: "YouTube", website_url: "https://youtube.com", brand_color: "#ff0000", patterns: [/youtube/gi] },
];

function parseProviders(text) {
  let remaining = String(text || "");
  const found = [];
  PROVIDER_CATALOGUE.forEach((provider) => {
    let hit = false;
    provider.patterns.forEach((pattern) => {
      if (pattern.test(remaining)) {
        hit = true;
        remaining = remaining.replace(pattern, " ");
      }
      pattern.lastIndex = 0;
    });
    if (hit) found.push(provider);
  });
  return found;
}

/* -------------------------- Parse CSV ---------------------------------- */
const rows = csvRows();
console.log("Parsed", rows.length, "rows from CSV");

function field(r, ...names) {
  for (const name of names) {
    if (r[name] != null && String(r[name]).trim() !== "") return String(r[name]).trim();
  }
  return "";
}

/* -------------------------- Build DB ----------------------------------- */
const now = new Date().toISOString();
const db = {
  meta: { version: 2, seededAt: now, source: "database/movie_filled(Sheet1).csv", demo: true },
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

const genreIds = new Set();
const countryIds = new Map();
const languageIds = new Map();
const personIds = new Map();
const personSlugOwners = new Map();
const usedMovieIds = new Set();
const usedSlugs = new Set();
const providerById = new Map();
let supabasePosters = 0;
let fallbackPosters = 0;
let embeddedTrailers = 0;
let searchOnlyTrailers = 0;
let moviesWithProviders = 0;

function ensureGenre(name) {
  const { id, name: displayName } = genreIdAndName(name);
  if (!genreIds.has(id)) {
    genreIds.add(id);
    db.genres.push({ id, name: displayName, slug: id });
  }
  return id;
}
function ensureCountry(name) {
  const id = countryCode(name);
  if (!countryIds.has(id)) {
    countryIds.set(id, name.trim());
    db.countries.push({ id, country_name: name.trim(), iso_code: id.toUpperCase() });
  }
  return id;
}
function ensureLanguage(name) {
  const id = languageCode(name);
  if (!languageIds.has(id)) {
    languageIds.set(id, name.trim());
    db.languages.push({ id, language_name: name.trim(), iso_code: id.toUpperCase() });
  }
  return id;
}
function ensurePerson(name) {
  const clean = name.trim();
  const key = clean.toLowerCase();
  if (!personIds.has(key)) {
    let slug = slugify(clean) || "person";
    const owner = personSlugOwners.get(slug);
    if (owner && owner !== key) {
      let n = 2;
      while (personSlugOwners.has(slug + "-" + n)) n++;
      slug = slug + "-" + n;
    }
    personSlugOwners.set(slug, key);
    const id = "p_" + slug;
    personIds.set(key, id);
    db.people.push({ id, full_name: clean, biography: null, profile_image_path: null });
  }
  return personIds.get(key);
}
function ensureProvider(provider) {
  if (!providerById.has(provider.id)) {
    const record = {
      id: provider.id,
      provider_name: provider.name,
      website_url: provider.website_url,
      brand_color: provider.brand_color,
      is_active: true,
    };
    providerById.set(provider.id, record);
    db.streaming_providers.push(record);
  }
}

/* The app default streaming country is "bd" (js/config.js) and availability
   rows below are stored for it; keep Bangladesh in the reference table or
   the country selector on the movie page can never select it. */
ensureCountry("Bangladesh");

/* Process each movie row */
rows.forEach((r, idx) => {
  const title = field(r, "title");
  if (!title) return;

  const releaseYearRaw = parseInt(field(r, "release_year", "year"), 10);
  const releaseDateRaw = field(r, "release_date", "date");
  const releaseYear =
    Number.isFinite(releaseYearRaw) && releaseYearRaw
      ? releaseYearRaw
      : releaseDateRaw
        ? Number(String(releaseDateRaw).match(/\d{4}/)?.[0])
        : null;
  /* CSV carries only a year; cards/pages read the year from release_date. */
  const releaseDate = releaseDateRaw || (releaseYear ? releaseYear + "-01-01" : null);

  const runtimeRaw = parseInt(field(r, "runtime", "runtime_minutes"), 10);
  const imdbRaw = field(r, "imdb rating", "imdb_rating");
  const imdbRating = imdbRaw === "" ? null : Number(imdbRaw);

  const countryNames = field(r, "country", "country_of_production")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const languageNames = field(r, "language", "original_language")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const genreNames = field(r, "genres", "genre")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const directorNames = field(r, "director", "directors")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  const castNames = field(r, "cast")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  const [c1, c2] = resolveColors(title);

  /* Trailer: embed real YouTube ids; search URLs have none to embed. */
  const trailerRaw = field(r, "trailer_url", "trailer url", "trailer");
  const trailerUrl = youtubeEmbed(trailerRaw);
  if (trailerUrl) embeddedTrailers++;
  else if (/youtube\.com\/results\?search_query=/.test(trailerRaw)) searchOnlyTrailers++;

  /* Poster: Supabase URL from the CSV, SVG placeholder only as fallback. */
  const posterRaw = field(r, "poster_url", "poster");
  let posterPath;
  if (/^https?:\/\//i.test(posterRaw)) {
    posterPath = posterRaw;
    supabasePosters++;
  } else {
    posterPath = posterSvg(title, c1, c2);
    fallbackPosters++;
  }

  /* Stable identity: CSV movie_id (M0001...) when present and unique. */
  let movieId = field(r, "movie_id", "id");
  if (!movieId || usedMovieIds.has(movieId)) {
    movieId = "m_" + slugify(title) + (usedMovieIds.has("m_" + slugify(title)) ? "-" + (idx + 1) : "");
  }
  usedMovieIds.add(movieId);

  let slug = slugify(title);
  if (usedSlugs.has(slug)) slug = slug + "-" + (idx + 1);
  usedSlugs.add(slug);

  const countryIdsArr = (countryNames.length ? countryNames : ["United States"]).map(ensureCountry);
  const languageIdsArr = (languageNames.length ? languageNames : ["English"]).map(ensureLanguage);
  const genreIdsArr = genreNames.map(ensureGenre);

  db.movies.push({
    id: movieId,
    title,
    original_title: title,
    slug,
    release_date: releaseDate,
    release_year: releaseYear || null,
    synopsis: field(r, "synopsis"),
    runtime_minutes: Number.isFinite(runtimeRaw) && runtimeRaw ? runtimeRaw : null,
    country_of_production: countryIdsArr[0],
    original_language: languageIdsArr[0],
    poster_path: posterPath,
    backdrop_path: backdropSvg(c1, c2),
    trailer_url: trailerUrl,
    imdb_id: null,
    tmdb_id: null,
    imdb_rating: Number.isFinite(imdbRating) ? imdbRating : null,
    tmdb_rating: null,
    popularity: Math.max(1, 100 - idx),
    catalogue_status: "PUBLISHED",
    created_by: "csv_import",
    created_at: now,
    updated_at: now,
  });

  genreIdsArr.forEach((gid) => db.movie_genres.push({ movie_id: movieId, genre_id: gid }));
  [...new Set(countryIdsArr)].forEach((cid) =>
    db.movie_countries.push({ movie_id: movieId, country_id: cid, relationship_type: "PRODUCTION" }),
  );
  [...new Set(languageIdsArr)].forEach((lid) =>
    db.movie_languages.push({ movie_id: movieId, language_id: lid, language_type: "ORIGINAL" }),
  );

  let creditOrder = 0;
  const creditId = () => "mc_" + movieId.replace(/\W/g, "") + "_" + creditOrder++;
  directorNames.forEach((dn) => {
    db.movie_credits.push({
      id: creditId(),
      movie_id: movieId,
      person_id: ensurePerson(dn),
      credit_type: "DIRECTOR",
      character_name: null,
      display_order: creditOrder - 1,
    });
  });
  castNames.forEach((cn) => {
    db.movie_credits.push({
      id: creditId(),
      movie_id: movieId,
      person_id: ensurePerson(cn),
      credit_type: "ACTOR",
      character_name: null,
      display_order: creditOrder - 1,
    });
  });

  /* Streaming availability: every recognized provider in the CSV text. */
  const providers = parseProviders(field(r, "streaming plartform", "streaming platform", "streaming"));
  if (providers.length) moviesWithProviders++;
  providers.forEach((provider) => {
    ensureProvider(provider);
    db.streaming_availability.push({
      id: "sa_" + movieId.replace(/\W/g, "") + "_" + provider.id,
      movie_id: movieId,
      provider_id: provider.id,
      country_id: "bd",
      availability_type: "SUBSCRIPTION",
      provider_url: null,
      verification_status: "UNVERIFIED",
      data_source: "CSV Import (text parse)",
      last_verified_at: now,
      expires_at: null,
      created_at: now,
      updated_at: now,
    });
  });
});

/* Default profiles */
db.profiles.push({
  id: "u_admin",
  full_name: "MovieFlex Admin",
  username: "admin",
  email: "admin@movieflex.local",
  password_hash: hashPassword("Admin@123"),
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
  email: "user@movieflex.local",
  password_hash: hashPassword("User@123"),
  avatar_url: null,
  role: "USER",
  preferred_country_id: "bd",
  account_status: "ACTIVE",
  created_at: now,
  updated_at: now,
});

/* Default watchlist for demo user */
db.watchlists.push({ id: "wl_demo", user_id: "u_user", name: "My Watchlist", created_at: now });
if (db.movies.length) {
  db.watchlist_items.push({ id: "wi_demo_1", watchlist_id: "wl_demo", movie_id: db.movies[0].id, created_at: now });
  if (db.movies.length > 1) {
    db.watchlist_items.push({ id: "wi_demo_2", watchlist_id: "wl_demo", movie_id: db.movies[1].id, created_at: now });
  }
}

if (!db.movies.length) {
  console.error("No movies were generated - check the title column in the CSV.");
  process.exit(1);
}

/* Write output (same MF.seed wrapper shape as js/seed_excel.js) */
const outCode =
  "window.MF = window.MF || {};\n" +
  "MF.seed = (function(){\n" +
  '  "use strict";\n' +
  "  var U = MF.util;\n" +
  "  function hash(str) {\n" +
  "    var h = 5381,\n" +
  "      i = str.length;\n" +
  '    while (i) h = (h * 33) ^ str.charCodeAt(--i);\n' +
  '    return "h" + (h >>> 0).toString(16);\n' +
  "  }\n" +
  "  function build() { return " +
  JSON.stringify(db, null, 2) +
  "; }\n" +
  "  function fresh() { return build(); }\n" +
  "  return { build: build, fresh: fresh, hash: hash };\n" +
  "})();\n";

fs.writeFileSync(OUT, outCode);
console.log("Wrote seed module to:", OUT);
console.log("Movies:", db.movies.length);
console.log("Genres:", db.genres.length);
console.log("Countries:", db.countries.length);
console.log("Languages:", db.languages.length);
console.log("People:", db.people.length);
console.log("Providers:", db.streaming_providers.map((p) => p.id).join(", "));
console.log("Availability records:", db.streaming_availability.length, "(movies with providers:", moviesWithProviders + ")");
console.log("Posters from Supabase URLs:", supabasePosters, "| SVG fallbacks:", fallbackPosters);
console.log("Trailers embedded:", embeddedTrailers, "| search-URL trailers skipped:", searchOnlyTrailers);
