/* =========================================================================
   Vercel serverless function: TMDB proxy (catch-all)
   -------------------------------------------------------------------------
   Keeps the TMDB API key SERVER-SIDE. The browser only ever calls
   /api/tmdb/<path>?... and this function forwards to TMDB with the key.

   Environment variable (set in Vercel project settings, never committed):
     TMDB_API_KEY   -> your TMDB v3 API key

   Flow:
     GET /api/tmdb/movie/550?language=en-US
       -> https://api.themoviedb.org/3/movie/550?api_key=...&language=en-US

   If TMDB_API_KEY is missing the function returns a clear 503 so the
   frontend can fall back to database data without breaking.
   ========================================================================= */
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");

  if (req.method !== "GET") {
    res.statusCode = 405;
    return res.end("Method Not Allowed");
  }

  var apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    res.statusCode = 503;
    return res.end(
      JSON.stringify({ error: "TMDB not configured. Set TMDB_API_KEY on the server." })
    );
  }

  // req.query.path is an array of segments for a catch-all route [...path].
  var path = req.query.path || [];
  if (!Array.isArray(path)) path = [path];
  var tmdbPath = path.join("/").replace(/[^a-zA-Z0-9/_\-]/g, "");
  if (!tmdbPath) {
    res.statusCode = 400;
    return res.end(JSON.stringify({ error: "Missing TMDB path." }));
  }

  // Forward safe query params (language, page, region, etc.), drop api_key.
  var forward = {};
  Object.keys(req.query).forEach(function (k) {
    if (k === "path" || k === "api_key") return;
    forward[k] = req.query[k];
  });
  forward.api_key = apiKey;

  var qs = Object.keys(forward)
    .map(function (k) {
      return encodeURIComponent(k) + "=" + encodeURIComponent(forward[k]);
    })
    .join("&");

  var url = "https://api.themoviedb.org/3/" + tmdbPath + "?" + qs;

  try {
    var upstream = await fetch(url, { headers: { accept: "application/json" } });
    var body = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader("Content-Type", "application/json");
    return res.end(body);
  } catch (err) {
    res.statusCode = 502;
    return res.end(JSON.stringify({ error: "Upstream TMDB request failed." }));
  }
};