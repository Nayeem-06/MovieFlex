/* =========================================================================
   MovieFlex - Seed script: imports movie_filled.xlsx into local mock DB
   Run with: node js/seed_excel.js
   ========================================================================= */
const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");

const ROOT = "D:\\diu\\6th semester\\Web app\\project";
const OUT = path.join(ROOT, "js", "seed_excel_data.js");

const POSTER_DIR = path.join(ROOT, "assets", "images", "posters");
const posterMap = {};
try {
  const posterFiles = fs.readdirSync(POSTER_DIR);
  posterFiles.forEach(function (f) {
    var num = parseInt(f.replace(/\..*$/, ""), 10);
    if (!isNaN(num) && num >= 1 && num <= 100) {
      posterMap[num] = "assets/images/posters/" + f;
    }
  });
  console.log("Loaded", Object.keys(posterMap).length, "poster images");
} catch (e) {
  console.warn("Could not read poster directory:", e.message);
}

/* -------------------------- Helpers ------------------------------------ */
function uid(prefix) {
  return (prefix ? prefix + "_" : "") + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function slugify(str) {
  return String(str || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function poster(title, c1, c2) {
  c1 = c1 || "#1f2a44"; c2 = c2 || "#0b1020";
  const safe = escapeHtml(truncate(title, 28)).toUpperCase();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="500" height="750" fill="url(#g)"/><circle cx="250" cy="250" r="150" fill="#ffffff" opacity="0.06"/><text x="250" y="470" font-family="Georgia, serif" font-size="40" font-weight="bold" fill="#22d3ee" text-anchor="middle">' + safe + "</text><text x=\"250\" y=\"520\" font-family=\"Arial, sans-serif\" font-size=\"18\" fill=\"#cbd5e1\" text-anchor=\"middle\">MovieFlex</text></svg>";
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
function backdrop(c1, c2) {
  c1 = c1 || "#111827"; c2 = c2 || "#000000";
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="1280" height="720" fill="url(#b)"/><circle cx="1000" cy="180" r="260" fill="#ffffff" opacity="0.05"/></svg>';
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
function escapeHtml(str) { return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); }
function truncate(str, n) { str = String(str); return str.length > n ? str.slice(0, n - 1) + "…" : str; }
function youtubeEmbed(v) {
  if (!v) return null;
  const m = String(v).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  return m ? "https://www.youtube.com/embed/" + m[1] : null;
}
function countryNameToCode(name) {
  const map = {
    "united states": "us", "united kingdom": "gb", "bangladesh": "bd", "india": "in",
    "japan": "jp", "south korea": "kr", "france": "fr", "canada": "ca",
    "australia": "au", "germany": "de", "china": "cn", "hong kong": "hk",
    "taiwan": "tw", "new zealand": "nz", "mexico": "mx", "brazil": "br",
    "spain": "es", "italy": "it", "russia": "ru", "south africa": "za",
  };
  return map[String(name).toLowerCase().trim()] || "us";
}
function languageNameToCode(name) {
  const map = { "english": "en", "bengali": "bn", "hindi": "hi", "japanese": "ja", "korean": "ko", "french": "fr", "spanish": "es", "mandarin": "zh", "german": "de", "italian": "it", "portuguese": "pt", "russian": "ru", "chinese": "zh" };
  return map[String(name).toLowerCase().trim()] || "en";
}
function genreNameToId(name) {
  const map = {
    "action": "action", "adventure": "adventure", "animation": "animation",
    "comedy": "comedy", "crime": "thriller", "documentary": "documentary",
    "drama": "drama", "family": "comedy", "fantasy": "scifi", "history": "drama",
    "horror": "horror", "music": "comedy", "mystery": "thriller", "romance": "romance",
    "sci-fi": "scifi", "science fiction": "scifi", "thriller": "thriller",
    "war": "action", "western": "action"
  };
  const n = String(name).toLowerCase().trim();
  return map[n] || slugify(n);
}
function resolveColors(title) {
  const hash = [...String(title)].reduce((h, c) => h * 31 + c.charCodeAt(0), 0);
  const h1 = (hash % 360);
  const h2 = (h1 + 60) % 360;
  return ["hsl(" + h1 + ", 65%, 30%)", "hsl(" + h2 + ", 65%, 15%)"];
}

function hashPassword(str) {
  var h = 5381,
    i = str.length;
  while (i) h = (h * 33) ^ str.charCodeAt(--i);
  return "h" + (h >>> 0).toString(16);
}

/* -------------------------- Parse Excel -------------------------------- */
const wb = XLSX.readFile(path.join(ROOT, "movie_filled.xlsx"));
const ws = wb.Sheets["Sheet1"];
const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });

console.log("Parsed", rows.length, "rows from Excel");

/* -------------------------- Build DB ----------------------------------- */
const now = new Date().toISOString();
const db = {
  meta: { version: 2, seededAt: now, source: "movie_filled.xlsx", demo: true },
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

/* Reference tables */
const genreIds = new Set();
const countryIds = new Set();
const languageIds = new Set();
const personIds = new Map(); // name -> id

function ensureGenre(name) {
  const id = genreNameToId(name);
  if (!genreIds.has(id)) {
    genreIds.add(id);
    db.genres.push({ id, name: name.trim(), slug: id });
  }
  return id;
}
function ensureCountry(name) {
  const id = countryNameToCode(name);
  if (!countryIds.has(id)) {
    countryIds.add(id);
    db.countries.push({ id, country_name: name.trim(), iso_code: id.toUpperCase() });
  }
  return id;
}
function ensureLanguage(name) {
  const id = languageNameToCode(name);
  if (!languageIds.has(id)) {
    languageIds.add(id);
    db.languages.push({ id, language_name: name.trim(), iso_code: id.toUpperCase() });
  }
  return id;
}
function ensurePerson(name) {
  const key = name.trim().toLowerCase();
  if (!personIds.has(key)) {
    const id = uid("p");
    personIds.set(key, id);
    db.people.push({ id, full_name: name.trim(), biography: null, profile_image_path: null });
  }
  return personIds.get(key);
}

/* Process each movie row */
rows.forEach((r, idx) => {
  const movieId = uid("m");
  const title = (r["Titel"] || "").trim();
  if (!title) return;

  const releaseDate = r["release date"] || null;
  const releaseYear = Number(r["release year"]) || (releaseDate ? new Date(releaseDate).getFullYear() : null);
  const runtime = Number(r["runtime"]) || null;
  const imdbRating = r["IMDB Rating"] ? Number(r["IMDB Rating"]) : null;

  const countryName = (r["country"] || "United States").trim();
  const countryId = ensureCountry(countryName);

  const languageName = (r["language"] || "English").trim();
  const languageId = ensureLanguage(languageName);

  const genreNames = String(r["genres"] || "").split(",").map(s => s.trim()).filter(Boolean);
  const genreIdsArr = genreNames.map(ensureGenre);

  const directorNames = String(r["director"] || "").split(";").map(s => s.trim()).filter(Boolean);
  const castNames = String(r["cast"] || "").split(";").map(s => s.trim()).filter(Boolean);

  const [c1, c2] = resolveColors(title);

  /* Trailer: try to extract YouTube ID from search URL; if not, null */
  let trailerUrl = null;
  const trailerRaw = r["trailer URL"] || "";
  const ytMatch = trailerRaw.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  if (ytMatch) trailerUrl = "https://www.youtube.com/embed/" + ytMatch[1];

  /* Poster: use actual poster image from folder */
  const posterFile = posterMap[idx + 1];
  const posterPath = posterFile ? posterFile : poster(title, c1, c2);
  const backdropPath = backdrop(c1, c2);

  /* Movie record */
  db.movies.push({
    id: movieId,
    title,
    original_title: title,
    slug: slugify(title),
    release_date: releaseDate,
    release_year: releaseYear,
    synopsis: (r["synopsis "] || "").trim(),
    runtime_minutes: runtime,
    country_of_production: countryId,
    original_language: languageId,
    poster_path: posterPath,
    backdrop_path: backdropPath,
    trailer_url: trailerUrl,
    imdb_id: null,
    tmdb_id: null,
    imdb_rating: imdbRating,
    tmdb_rating: null,
    popularity: Math.max(1, 100 - idx),
    catalogue_status: "PUBLISHED",
    created_by: "excel_import",
    created_at: now,
    updated_at: now,
  });

  /* Junction tables */
  genreIdsArr.forEach(gid => db.movie_genres.push({ movie_id: movieId, genre_id: gid }));
  db.movie_countries.push({ movie_id: movieId, country_id: countryId, relationship_type: "PRODUCTION" });
  db.movie_languages.push({ movie_id: movieId, language_id: languageId, language_type: "ORIGINAL" });

  let creditOrder = 0;
  directorNames.forEach(dn => {
    const pid = ensurePerson(dn);
    db.movie_credits.push({ id: uid("mc"), movie_id: movieId, person_id: pid, credit_type: "DIRECTOR", character_name: null, display_order: creditOrder++ });
  });
  castNames.forEach(cn => {
    const pid = ensurePerson(cn);
    db.movie_credits.push({ id: uid("mc"), movie_id: movieId, person_id: pid, credit_type: "ACTOR", character_name: null, display_order: creditOrder++ });
  });

  /* Streaming availability (free-text -> structured if possible) */
  const streamText = String(r["Streaming Plartform"] || "").toLowerCase();
  if (streamText) {
    let providerId = null;
    if (streamText.includes("prime")) providerId = "prime";
    else if (streamText.includes("netflix")) providerId = "netflix";
    else if (streamText.includes("disney")) providerId = "disney";
    else if (streamText.includes("max") || streamText.includes("hbo")) providerId = "max";
    else if (streamText.includes("apple")) providerId = "appletv";
    else if (streamText.includes("hulu")) providerId = "hulu";

    if (providerId) {
      // ensure provider exists
      if (!db.streaming_providers.some(p => p.id === providerId)) {
        const names = { prime: "Prime Video", netflix: "Netflix", disney: "Disney+", max: "Max", appletv: "Apple TV+", hulu: "Hulu" };
        db.streaming_providers.push({ id: providerId, provider_name: names[providerId], website_url: "", brand_color: "#444", is_active: true });
      }
      db.streaming_availability.push({
        id: uid("sa"), movie_id: movieId, provider_id: providerId, country_id: "bd",
        availability_type: "SUBSCRIPTION", provider_url: null,
        verification_status: "UNVERIFIED", data_source: "Excel Import (text parse)",
        last_verified_at: now, expires_at: null, created_at: now, updated_at: now,
      });
    }
  }
});

/* Default profiles */
db.profiles.push({
  id: "u_admin", full_name: "MovieFlex Admin", username: "admin",
  email: "admin@movieflex.local", password_hash: hashPassword("Admin@123"),
  avatar_url: null, role: "ADMIN", preferred_country_id: "bd",
  account_status: "ACTIVE", created_at: now, updated_at: now,
});
db.profiles.push({
  id: "u_user", full_name: "Demo User", username: "demo",
  email: "user@movieflex.local", password_hash: hashPassword("User@123"),
  avatar_url: null, role: "USER", preferred_country_id: "bd",
  account_status: "ACTIVE", created_at: now, updated_at: now,
});

/* Default watchlist for demo user */
const wlId = uid("wl");
db.watchlists.push({ id: wlId, user_id: "u_user", name: "My Watchlist", created_at: now });
if (db.movies.length) {
  db.watchlist_items.push({ id: uid("wi"), watchlist_id: wlId, movie_id: db.movies[0].id, created_at: now });
  if (db.movies.length > 1) db.watchlist_items.push({ id: uid("wi"), watchlist_id: wlId, movie_id: db.movies[1].id, created_at: now });
}

/* Write output */
const outCode = "window.MF = window.MF || {};\nMF.seed = (function(){\n  \"use strict\";\n  var U = MF.util;\n  function hash(str) {\n    var h = 5381,\n      i = str.length;\n    while (i) h = (h * 33) ^ str.charCodeAt(--i);\n    return \"h\" + (h >>> 0).toString(16);\n  }\n  function build() { return " + JSON.stringify(db, null, 2) + "; }\n  function fresh() { return build(); }\n  return { build: build, fresh: fresh, hash: hash };\n})();\n";

fs.writeFileSync(OUT, outCode);
console.log("Wrote seed module to:", OUT);
console.log("Movies:", db.movies.length);
console.log("Genres:", db.genres.length);
console.log("Countries:", db.countries.length);
console.log("Languages:", db.languages.length);
console.log("People:", db.people.length);
console.log("Providers:", db.streaming_providers.length);
console.log("Availability records:", db.streaming_availability.length);