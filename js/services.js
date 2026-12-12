/* =========================================================================
   MovieFlex - Domain services
   All business logic lives here (never in page markup). Every service uses
   MF.backend.api for data access so the same code runs in mock or live mode.
   Exposes: MF.auth, MF.movies, MF.ratings, MF.reviews, MF.watchlist,
            MF.watched, MF.streaming, MF.admin, MF.importer
   ========================================================================= */
window.MF = window.MF || {};

(function () {
  "use strict";
  var U = MF.util;
  var db = MF.backend.api;
  var session = MF.backend.session;

  function fail(msg) {
    var e = new Error(msg);
    e.userFacing = true;
    throw e;
  }
  // Defense-in-depth: block privileged mutations when the caller is not an
  // admin. In live mode RLS is the real enforcement; this keeps mock mode and
  // the UI honest too.
  function requireAdmin() {
    if (!MF.auth.isAdmin()) fail("Administrator access required.");
  }
  function now() {
    return new Date().toISOString();
  }
  function publicProfile(p) {
    if (!p) return null;
    var c = Object.assign({}, p);
    delete c.password_hash;
    return c;
  }

  /* ====================================================================== */
  /*  AUTH                                                                  */
  /* ====================================================================== */
  MF.auth = {
    currentUser: function () {
      var id = session.currentUserId();
      if (!id) return null;
      return publicProfile(db.byId("profiles", id));
    },
    isLoggedIn: function () {
      return !!MF.auth.currentUser();
    },
    isAdmin: function () {
      var u = MF.auth.currentUser();
      return !!u && u.role === "ADMIN";
    },

    register: function (data) {
      data = data || {};
      var full_name = (data.full_name || "").trim();
      var username = (data.username || "").trim();
      var email = (data.email || "").trim().toLowerCase();
      var password = data.password || "";
      var confirm = data.confirm != null ? data.confirm : data.password;

      if (!full_name) fail("Full name is required.");
      if (!username) fail("Username is required.");
      if (!U.isEmail(email)) fail("Enter a valid email address.");
      var pwProblem = U.passwordProblem(password);
      if (pwProblem) fail(pwProblem);
      if (password !== confirm) fail("Passwords do not match.");

      if (db.one("profiles", function (p) { return p.email === email; }))
        fail("An account with that email already exists.");
      if (
        db.one("profiles", function (p) {
          return p.username.toLowerCase() === username.toLowerCase();
        })
      )
        fail("That username is already taken.");

      var t = now();
      var profile = db.insert("profiles", {
        full_name: full_name,
        username: username,
        email: email,
        password_hash: MF.seed.hash(password),
        avatar_url: null,
        role: "USER", // public registration can NEVER request ADMIN
        preferred_country_id: MF.config.defaultCountryId,
        account_status: "ACTIVE",
        created_at: t,
        updated_at: t,
      });
      MF.watchlist.ensureDefault(profile.id);
      MF.admin.log("REGISTER", "profile", profile.id, { username: username });
      session.set(profile.id);
      return publicProfile(profile);
    },

    login: function (email, password) {
      email = (email || "").trim().toLowerCase();
      var p = db.one("profiles", function (x) {
        return x.email === email;
      });
      if (!p) fail("Invalid email or password.");
      if (p.account_status !== "ACTIVE")
        fail("This account is suspended. Contact an administrator.");
      if (p.password_hash !== MF.seed.hash(password || ""))
        fail("Invalid email or password.");
      session.set(p.id);
      MF.admin.log("LOGIN", "profile", p.id, {});
      return publicProfile(p);
    },

    logout: function () {
      var u = MF.auth.currentUser();
      if (u) MF.admin.log("LOGOUT", "profile", u.id, {});
      session.clear();
    },

    updateProfile: function (patch) {
      var u = MF.auth.currentUser();
      if (!u) fail("You must be signed in.");
      patch = patch || {};
      var safe = {};
      if (patch.full_name != null) {
        if (!String(patch.full_name).trim()) fail("Name cannot be empty.");
        safe.full_name = String(patch.full_name).trim();
      }
      if (patch.username != null) {
        var un = String(patch.username).trim();
        if (!un) fail("Username cannot be empty.");
        var dup = db.one("profiles", function (p) {
          return p.username.toLowerCase() === un.toLowerCase() && p.id !== u.id;
        });
        if (dup) fail("That username is already taken.");
        safe.username = un;
      }
      if (patch.avatar_url != null) safe.avatar_url = patch.avatar_url;
      if (patch.preferred_country_id != null)
        safe.preferred_country_id = patch.preferred_country_id;
      safe.updated_at = now();
      var updated = db.update("profiles", u.id, safe);
      return publicProfile(updated);
    },

    changePassword: function (current, next) {
      var u = MF.auth.currentUser();
      if (!u) fail("You must be signed in.");
      var full = db.byId("profiles", u.id);
      if (full.password_hash !== MF.seed.hash(current || ""))
        fail("Current password is incorrect.");
      var problem = U.passwordProblem(next);
      if (problem) fail(problem);
      db.update("profiles", u.id, {
        password_hash: MF.seed.hash(next),
        updated_at: now(),
      });
      return true;
    },

    setPreferredCountry: function (countryId) {
      var u = MF.auth.currentUser();
      if (!u) return null;
      return publicProfile(
        db.update("profiles", u.id, {
          preferred_country_id: countryId,
          updated_at: now(),
        })
      );
    },

    // Route guard: returns user or redirects. Returns null when not authed.
    requireAuth: function (redirect) {
      var u = MF.auth.currentUser();
      if (!u) {
        if (redirect !== false)
          window.location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() || "index.html");
        return null;
      }
      if (u.account_status !== "ACTIVE") {
        session.clear();
        window.location.href = "login.html";
        return null;
      }
      return u;
    },
    requireAdmin: function () {
      var u = MF.auth.requireAuth();
      if (!u) return null;
      if (u.role !== "ADMIN") {
        window.location.href = "index.html";
        return null;
      }
      return u;
    },
  };

  /* ====================================================================== */
  /*  MOVIES                                                                */
  /* ====================================================================== */
  function creditsFor(movieId) {
    return db
      .whereRelated("movie_credits", "movie_id", movieId)
      .sort(function (a, b) {
        return (a.display_order || 0) - (b.display_order || 0);
      })
      .map(function (c) {
        var person = db.byId("people", c.person_id);
        return {
          id: c.id,
          person_id: c.person_id,
          name: person ? person.full_name : "Unknown",
          credit_type: c.credit_type,
          character_name: c.character_name,
        };
      });
  }
  function genresFor(movieId) {
    return db
      .whereRelated("movie_genres", "movie_id", movieId)
      .map(function (mg) {
        return db.byId("genres", mg.genre_id);
      })
      .filter(Boolean);
  }
  function countriesFor(movieId) {
    return db
      .whereRelated("movie_countries", "movie_id", movieId)
      .map(function (mc) {
        return db.byId("countries", mc.country_id);
      })
      .filter(Boolean);
  }
  function languagesFor(movieId) {
    return db
      .whereRelated("movie_languages", "movie_id", movieId)
      .map(function (ml) {
        return db.byId("languages", ml.language_id);
      })
      .filter(Boolean);
  }
  function directorsFor(movieId) {
    return creditsFor(movieId).filter(function (c) {
      return c.credit_type === "DIRECTOR";
    });
  }

  MF.movies = {
    _creditsFor: creditsFor,
    _genresFor: genresFor,
    _countriesFor: countriesFor,
    _languagesFor: languagesFor,
    _directorsFor: directorsFor,

    all: function () {
      return db.all("movies");
    },
    published: function () {
      return db.find("movies", function (m) {
        return m.catalogue_status === "PUBLISHED";
      });
    },
    get: function (idOrSlug) {
      return (
        db.byId("movies", idOrSlug) ||
        db.one("movies", function (m) {
          return m.slug === idOrSlug;
        })
      );
    },
    isPublished: function (m) {
      return m && m.catalogue_status === "PUBLISHED";
    },

    aggregate: function (movieId) {
      return MF.ratings.aggregate(movieId);
    },

    search: function (q) {
      q = (q || "").trim().toLowerCase();
      var published = MF.movies.published();
      if (!q) return published;
      var tokens = q.split(/\s+/);
      return published.filter(function (m) {
        var hay = [m.title, m.original_title, U.year(m.release_date)]
          .concat(genresFor(m.id).map(function (g) { return g.name; }))
          .concat(directorsFor(m.id).map(function (c) { return c.name; }))
          .concat(
            creditsFor(m.id)
              .filter(function (c) { return c.credit_type === "ACTOR"; })
              .map(function (c) { return c.name; })
          )
          .join(" ")
          .toLowerCase();
        return tokens.every(function (t) {
          return hay.indexOf(t) !== -1;
        });
      });
    },

    filter: function (crit) {
      crit = crit || {};
      var list = crit.includeAll ? db.all("movies") : MF.movies.published();
      list = list.filter(function (m) {
        if (crit.year && String(m.release_year) !== String(crit.year)) return false;
        if (crit.yearFrom && (m.release_year || 0) < Number(crit.yearFrom)) return false;
        if (crit.yearTo && (m.release_year || 9999) > Number(crit.yearTo)) return false;
        if (crit.genre && !genresFor(m.id).some(function (g) { return g.id === crit.genre; })) return false;
        if (crit.country && !countriesFor(m.id).some(function (c) { return c.id === crit.country; })) return false;
        if (crit.language && !languagesFor(m.id).some(function (l) { return l.id === crit.language; })) return false;
        if (crit.runtimeMin && (m.runtime_minutes || 0) < Number(crit.runtimeMin)) return false;
        if (crit.runtimeMax && (m.runtime_minutes || 99999) > Number(crit.runtimeMax)) return false;
        if (crit.minRating) {
          var best = Math.max(m.imdb_rating || 0, m.tmdb_rating || 0, MF.movies.aggregate(m.id).avg || 0);
          if (best < Number(crit.minRating)) return false;
        }
        if (crit.provider || crit.availabilityType) {
          var av = db
            .whereRelated("streaming_availability", "movie_id", m.id)
            .some(function (a) {
              if (crit.provider && a.provider_id !== crit.provider) return false;
              if (crit.availabilityType && a.availability_type !== crit.availabilityType) return false;
              return true;
            });
          if (!av) return false;
        }
        if (crit.status && m.catalogue_status !== crit.status) return false;
        return true;
      });
      return MF.movies.sort(list, crit.sort);
    },

    sort: function (list, key) {
      list = list.slice();
      switch (key) {
        case "rating":
          return list.sort(function (a, b) {
            return (MF.movies.aggregate(b.id).avg || 0) - (MF.movies.aggregate(a.id).avg || 0);
          });
        case "imdb":
          return list.sort(function (a, b) { return (b.imdb_rating || 0) - (a.imdb_rating || 0); });
        case "tmdb":
          return list.sort(function (a, b) { return (b.tmdb_rating || 0) - (a.tmdb_rating || 0); });
        case "release":
          return list.sort(function (a, b) { return (b.release_year || 0) - (a.release_year || 0); });
        case "title":
          return list.sort(function (a, b) { return a.title.localeCompare(b.title); });
        case "recent":
          return list.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
        case "popularity":
        default:
          return list.sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
      }
    },

    sections: function () {
      var pub = MF.movies.published();
      var byPop = MF.movies.sort(pub, "popularity");
      var byRating = MF.movies.sort(pub, "rating");
      var byImdb = MF.movies.sort(pub, "imdb");
      var byRelease = MF.movies.sort(pub, "release");
      var byRecent = MF.movies.sort(pub, "recent");
      var upcoming = pub.filter(function (m) {
        return m.release_date && new Date(m.release_date) > new Date();
      });
      return {
        featured: byPop[0] || null,
        trending: byPop.slice(0, 8),
        popular: byPop.slice(0, 8),
        topRated: byImdb.slice(0, 8),
        byCommunity: byRating.slice(0, 8),
        upcoming: upcoming.length ? upcoming : byRelease.slice(0, 8),
        recent: byRecent.slice(0, 8),
        all: pub,
      };
    },

    byGenre: function (genreId) {
      var ids = db
        .whereRelated("movie_genres", "genre_id", genreId)
        .map(function (mg) { return mg.movie_id; });
      return MF.movies.published().filter(function (m) {
        return ids.indexOf(m.id) !== -1;
      });
    },

    similar: function (movie, limit) {
      limit = limit || 6;
      var g = genresFor(movie.id).map(function (x) { return x.id; });
      var directorIds = directorsFor(movie.id).map(function (c) { return c.person_id; });
      var castIds = creditsFor(movie.id)
        .filter(function (c) { return c.credit_type === "ACTOR"; })
        .map(function (c) { return c.person_id; });
      var scored = MF.movies.published()
        .filter(function (m) { return m.id !== movie.id; })
        .map(function (m) {
          var score = 0;
          genresFor(m.id).forEach(function (x) { if (g.indexOf(x.id) !== -1) score += 2; });
          var mdir = directorsFor(m.id).map(function (c) { return c.person_id; });
          if (mdir.some(function (d) { return directorIds.indexOf(d) !== -1; })) score += 3;
          var mcast = creditsFor(m.id).map(function (c) { return c.person_id; });
          score += mcast.filter(function (c) { return castIds.indexOf(c) !== -1; }).length;
          if (Math.abs((m.release_year || 0) - (movie.release_year || 0)) <= 5) score += 1;
          return { m: m, score: score };
        })
        .filter(function (x) { return x.score > 0; })
        .sort(function (a, b) { return b.score - a.score; });
      return scored.slice(0, limit).map(function (x) { return x.m; });
    },

    /* -------- reference data -------- */
    genres: function () { return db.all("genres"); },
    countries: function () { return db.all("countries"); },
    languages: function () { return db.all("languages"); },
    people: function () { return db.all("people"); },
    genreById: function (id) { return db.byId("genres", id); },
    countryById: function (id) { return db.byId("countries", id); },
    languageById: function (id) { return db.byId("languages", id); },
    personById: function (id) { return db.byId("people", id); },
    years: function () {
      var ys = {};
      MF.movies.published().forEach(function (m) {
        if (m.release_year) ys[m.release_year] = true;
      });
      return Object.keys(ys).sort(function (a, b) { return b - a; });
    },
  };

  /* ====================================================================== */
  /*  RATINGS                                                               */
  /* ====================================================================== */
  MF.ratings = {
    aggregate: function (movieId) {
      var rs = db.whereRelated("ratings", "movie_id", movieId);
      if (!rs.length) return { avg: null, count: 0 };
      var sum = rs.reduce(function (s, r) { return s + r.rating; }, 0);
      return { avg: Math.round((sum / rs.length) * 10) / 10, count: rs.length };
    },
    forUser: function (userId, movieId) {
      return db.one("ratings", function (r) {
        return r.user_id === userId && r.movie_id === movieId;
      });
    },
    rate: function (userId, movieId, value) {
      var v = Number(value);
      if (!Number.isInteger(v) || v < 1 || v > 10)
        fail("Rating must be a whole number from 1 to 10.");
      if (!MF.movies.get(movieId)) fail("Movie not found.");
      var existing = MF.ratings.forUser(userId, movieId);
      if (existing) {
        db.update("ratings", existing.id, { rating: v, updated_at: now() });
      } else {
        db.insert("ratings", {
          user_id: userId,
          movie_id: movieId,
          rating: v,
          created_at: now(),
          updated_at: now(),
        });
      }
      return MF.ratings.aggregate(movieId);
    },
    remove: function (userId, movieId) {
      var existing = MF.ratings.forUser(userId, movieId);
      if (!existing) return MF.ratings.aggregate(movieId);
      db.remove("ratings", existing.id);
      return MF.ratings.aggregate(movieId);
    },
    history: function (userId) {
      return db
        .whereRelated("ratings", "user_id", userId)
        .sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); });
    },
  };

  /* ====================================================================== */
  /*  REVIEWS                                                               */
  /* ====================================================================== */
  MF.reviews = {
    _decorate: function (r) {
      var author = publicProfile(db.byId("profiles", r.user_id));
      return Object.assign({}, r, {
        author_name: author ? author.full_name : "Unknown",
        author_username: author ? author.username : "",
      });
    },
    listForMovie: function (movieId, opts) {
      opts = opts || {};
      var me = MF.auth.currentUser();
      return db
        .find("reviews", function (r) {
          if (r.movie_id !== movieId) return false;
          if (r.moderation_status === "PUBLISHED") return true;
          if (opts.moderation) return true; // admin view
          return me && r.user_id === me.id; // user sees own pending
        })
        .sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); })
        .map(MF.reviews._decorate);
    },
    byUser: function (userId) {
      return db
        .whereRelated("reviews", "user_id", userId)
        .sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); })
        .map(MF.reviews._decorate);
    },
    create: function (userId, movieId, data) {
      data = data || {};
      var title = (data.review_title || "").trim();
      var content = (data.review_content || "").trim();
      if (!title) fail("Review title is required.");
      if (content.length < 10) fail("Review content is too short (min 10 characters).");
      if (!MF.movies.get(movieId)) fail("Movie not found.");
      var t = now();
      var r = db.insert("reviews", {
        user_id: userId,
        movie_id: movieId,
        review_title: title,
        review_content: content,
        contains_spoilers: !!data.contains_spoilers,
        moderation_status: "PUBLISHED",
        created_at: t,
        updated_at: t,
      });
      return MF.reviews._decorate(r);
    },
    update: function (userId, reviewId, data) {
      var r = db.byId("reviews", reviewId);
      if (!r || r.user_id !== userId) fail("You cannot edit this review.");
      data = data || {};
      var patch = { updated_at: now() };
      if (data.review_title != null) {
        if (!String(data.review_title).trim()) fail("Review title is required.");
        patch.review_title = String(data.review_title).trim();
      }
      if (data.review_content != null) {
        if (String(data.review_content).trim().length < 10) fail("Review content is too short.");
        patch.review_content = String(data.review_content).trim();
      }
      if (data.contains_spoilers != null) patch.contains_spoilers = !!data.contains_spoilers;
      db.update("reviews", reviewId, patch);
      return MF.reviews._decorate(db.byId("reviews", reviewId));
    },
    remove: function (userId, reviewId) {
      var r = db.byId("reviews", reviewId);
      if (!r || r.user_id !== userId) fail("You cannot delete this review.");
      db.remove("reviews", reviewId);
      return true;
    },
    allForModeration: function () {
      return db
        .all("reviews")
        .sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); })
        .map(MF.reviews._decorate);
    },
  };

  /* ====================================================================== */
  /*  WATCHLIST                                                             */
  /* ====================================================================== */
  MF.watchlist = {
    ensureDefault: function (userId) {
      var wl = db.one("watchlists", function (w) { return w.user_id === userId; });
      if (!wl) {
        wl = db.insert("watchlists", {
          user_id: userId,
          name: "My Watchlist",
          created_at: now(),
        });
      }
      return wl;
    },
    list: function (userId) {
      MF.watchlist.ensureDefault(userId);
      return db
        .whereRelated("watchlists", "user_id", userId)
        .map(function (w) {
          var items = db
            .whereRelated("watchlist_items", "watchlist_id", w.id)
            .map(function (it) {
              return { item: it, movie: MF.movies.get(it.movie_id) };
            })
            .filter(function (x) { return x.movie; });
          return Object.assign({}, w, { items: items });
        });
    },
    has: function (userId, movieId) {
      var wls = db.whereRelated("watchlists", "user_id", userId);
      var ids = wls.map(function (w) { return w.id; });
      return db
        .all("watchlist_items")
        .some(function (it) { return ids.indexOf(it.watchlist_id) !== -1 && it.movie_id === movieId; });
    },
    add: function (userId, movieId) {
      var wl = MF.watchlist.ensureDefault(userId);
      if (MF.watchlist.has(userId, movieId)) return { ok: false, reason: "exists" };
      db.insert("watchlist_items", {
        watchlist_id: wl.id,
        movie_id: movieId,
        created_at: now(),
      });
      return { ok: true };
    },
    remove: function (userId, movieId) {
      var wls = db.whereRelated("watchlists", "user_id", userId);
      var ids = wls.map(function (w) { return w.id; });
      db.removeWhere("watchlist_items", function (it) {
        return ids.indexOf(it.watchlist_id) !== -1 && it.movie_id === movieId;
      });
      return { ok: true };
    },
  };

  /* ====================================================================== */
  /*  WATCHED                                                               */
  /* ====================================================================== */
  MF.watched = {
    has: function (userId, movieId) {
      return db
        .all("watched_movies")
        .some(function (w) { return w.user_id === userId && w.movie_id === movieId; });
    },
    mark: function (userId, movieId) {
      if (MF.watched.has(userId, movieId)) return { ok: false, reason: "exists" };
      db.insert("watched_movies", { user_id: userId, movie_id: movieId, watched_at: now() });
      return { ok: true };
    },
    unmark: function (userId, movieId) {
      db.removeWhere("watched_movies", function (w) {
        return w.user_id === userId && w.movie_id === movieId;
      });
      return { ok: true };
    },
    list: function (userId) {
      return db
        .whereRelated("watched_movies", "user_id", userId)
        .sort(function (a, b) { return String(b.watched_at).localeCompare(String(a.watched_at)); })
        .map(function (w) { return { watched: w, movie: MF.movies.get(w.movie_id) }; })
        .filter(function (x) { return x.movie; });
    },
  };

  /* ====================================================================== */
  /*  STREAMING                                                             */
  /* ====================================================================== */
  MF.streaming = {
    providers: function () {
      return db.find("streaming_providers", function (p) { return p.is_active; });
    },
    providerById: function (id) { return db.byId("streaming_providers", id); },
    countries: function () { return db.all("countries"); },
    countryById: function (id) { return db.byId("countries", id); },
    availability: function (movieId, countryId) {
      return db
        .find("streaming_availability", function (a) {
          return a.movie_id === movieId && a.country_id === countryId;
        })
        .map(function (a) {
          var p = MF.streaming.providerById(a.provider_id);
          return Object.assign({}, a, {
            provider_name: p ? p.provider_name : "Unknown",
            provider_url_base: p ? p.website_url : null,
            brand_color: p ? p.brand_color : "#444",
          });
        });
    },
    allForMovie: function (movieId) {
      return db.whereRelated("streaming_availability", "movie_id", movieId);
    },
    upsert: function (data) {
      requireAdmin();
      var existing = db.one("streaming_availability", function (a) {
        return a.movie_id === data.movie_id && a.provider_id === data.provider_id && a.country_id === data.country_id;
      });
      var t = now();
      if (existing) {
        return db.update("streaming_availability", existing.id, Object.assign({ updated_at: t }, data));
      }
      return db.insert("streaming_availability", Object.assign({ created_at: t, updated_at: t }, data));
    },
    remove: function (id) { requireAdmin(); return db.remove("streaming_availability", id); },
    types: ["SUBSCRIPTION", "FREE", "ADS_SUPPORTED", "RENTAL", "PURCHASE"],
  };

  /* ====================================================================== */
  /*  ADMIN                                                                 */
  /* ====================================================================== */
  MF.admin = {
    log: function (actionType, targetType, targetId, metadata) {
      var u = MF.auth.currentUser();
      db.insert("admin_logs", {
        actor_id: u ? u.id : "system",
        action_type: actionType,
        target_type: targetType,
        target_id: targetId,
        metadata: metadata || {},
        created_at: now(),
      });
    },
    logs: function () {
      return db
        .all("admin_logs")
        .sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
    },
    stats: function () {
      var movies = db.all("movies");
      return {
        published: movies.filter(function (m) { return m.catalogue_status === "PUBLISHED"; }).length,
        draft: movies.filter(function (m) { return m.catalogue_status === "DRAFT"; }).length,
        archived: movies.filter(function (m) { return m.catalogue_status === "ARCHIVED"; }).length,
        users: db.all("profiles").length,
        ratings: db.all("ratings").length,
        reviews: db.all("reviews").length,
        pendingReviews: db.find("reviews", function (r) { return r.moderation_status === "PENDING"; }).length,
        providers: db.all("streaming_providers").length,
        availability: db.all("streaming_availability").length,
      };
    },
    mostRated: function (n) {
      var counts = {};
      db.all("ratings").forEach(function (r) { counts[r.movie_id] = (counts[r.movie_id] || 0) + 1; });
      return Object.keys(counts)
        .map(function (id) { return { movie: MF.movies.get(id), count: counts[id] }; })
        .filter(function (x) { return x.movie; })
        .sort(function (a, b) { return b.count - a.count; })
        .slice(0, n || 5);
    },

    createMovie: function (data) {
      requireAdmin();
      data = data || {};
      if (!data.title || !String(data.title).trim()) fail("Title is required.");
      var t = now();
      var slug = data.slug ? U.slugify(data.slug) : U.slugify(data.title);
      var base = slug,
        i = 1;
      while (db.one("movies", function (m) { return m.slug === slug; })) {
        slug = base + "-" + i++;
      }
      var movie = db.insert("movies", {
        title: String(data.title).trim(),
        original_title: data.original_title || String(data.title).trim(),
        slug: slug,
        release_date: data.release_date || null,
        release_year: data.release_year || (data.release_date ? Number(U.year(data.release_date)) : null),
        synopsis: data.synopsis || "",
        runtime_minutes: data.runtime_minutes || null,
        country_of_production: data.country_of_production || null,
        original_language: data.original_language || null,
        poster_path: data.poster_path || U.poster(data.title),
        backdrop_path: data.backdrop_path || U.backdrop(),
        trailer_url: data.trailer_url || null,
        imdb_id: data.imdb_id || null,
        tmdb_id: data.tmdb_id || null,
        imdb_rating: data.imdb_rating || null,
        tmdb_rating: data.tmdb_rating || null,
        popularity: data.popularity || 0,
        catalogue_status: data.catalogue_status || "DRAFT",
        created_by: (MF.auth.currentUser() || {}).id || "system",
        created_at: t,
        updated_at: t,
      });
      MF.admin._setRelations(movie.id, data);
      MF.admin.log("MOVIE_CREATE", "movie", movie.id, { title: movie.title });
      return movie;
    },
    updateMovie: function (id, data) {
      requireAdmin();
      data = data || {};
      var movie = db.byId("movies", id);
      if (!movie) fail("Movie not found.");
      var patch = { updated_at: now() };
      [
        "title", "original_title", "release_date", "synopsis", "runtime_minutes",
        "country_of_production", "original_language", "poster_path", "backdrop_path",
        "trailer_url", "imdb_id", "tmdb_id", "imdb_rating", "tmdb_rating",
        "popularity", "catalogue_status",
      ].forEach(function (k) {
        if (data[k] !== undefined) patch[k] = data[k];
      });
      if (data.release_date) patch.release_year = Number(U.year(data.release_date));
      if (data.title && !String(data.title).trim()) fail("Title cannot be empty.");
      db.update("movies", id, patch);
      MF.admin._setRelations(id, data);
      MF.admin.log("MOVIE_UPDATE", "movie", id, { title: patch.title || movie.title });
      return db.byId("movies", id);
    },
    setStatus: function (id, status) {
      requireAdmin();
      if (["DRAFT", "PUBLISHED", "ARCHIVED"].indexOf(status) === -1) fail("Invalid status.");
      db.update("movies", id, { catalogue_status: status, updated_at: now() });
      MF.admin.log("MOVIE_" + status, "movie", id, {});
      return db.byId("movies", id);
    },
    deleteMovie: function (id) {
      requireAdmin();
      // archive-preferred; hard delete also removes dependent rows
      db.remove("movies", id);
      ["movie_genres", "movie_countries", "movie_languages", "movie_credits", "streaming_availability", "ratings", "reviews"].forEach(function (t) {
        db.removeWhere(t, function (r) { return r.movie_id === id; });
      });
      db.removeWhere("watchlist_items", function (r) { return r.movie_id === id; });
      db.removeWhere("watched_movies", function (r) { return r.movie_id === id; });
      MF.admin.log("MOVIE_DELETE", "movie", id, {});
      return true;
    },
    _setRelations: function (movieId, data) {
      if (data.genres) {
        db.removeWhere("movie_genres", function (r) { return r.movie_id === movieId; });
        data.genres.forEach(function (g) { db.insert("movie_genres", { movie_id: movieId, genre_id: g }); });
      }
      if (data.countries) {
        db.removeWhere("movie_countries", function (r) { return r.movie_id === movieId; });
        data.countries.forEach(function (c) { db.insert("movie_countries", { movie_id: movieId, country_id: c, relationship_type: "PRODUCTION" }); });
      }
      if (data.languages) {
        db.removeWhere("movie_languages", function (r) { return r.movie_id === movieId; });
        data.languages.forEach(function (l) { db.insert("movie_languages", { movie_id: movieId, language_id: l, language_type: "ORIGINAL" }); });
      }
    },

    /* providers */
    saveProvider: function (data) {
      requireAdmin();
      if (!data.provider_name || !String(data.provider_name).trim()) fail("Provider name is required.");
      if (data.id) return db.update("streaming_providers", data.id, Object.assign({ provider_name: data.provider_name, website_url: data.website_url, logo_path: data.logo_path, is_active: data.is_active !== false }, {}));
      return db.insert("streaming_providers", {
        provider_name: String(data.provider_name).trim(),
        website_url: data.website_url || "",
        logo_path: data.logo_path || null,
        brand_color: data.brand_color || "#444",
        is_active: data.is_active !== false,
      });
    },
    deleteProvider: function (id) { requireAdmin(); return db.remove("streaming_providers", id); },

    /* genres / countries */
    saveGenre: function (data) {
      requireAdmin();
      if (!data.name || !String(data.name).trim()) fail("Genre name is required.");
      if (data.id) return db.update("genres", data.id, { name: data.name, slug: U.slugify(data.name) });
      return db.insert("genres", { name: String(data.name).trim(), slug: U.slugify(data.name) });
    },
    deleteGenre: function (id) { requireAdmin(); return db.remove("genres", id); },
    saveCountry: function (data) {
      requireAdmin();
      if (!data.country_name || !String(data.country_name).trim()) fail("Country name is required.");
      if (data.id) return db.update("countries", data.id, { country_name: data.country_name, iso_code: data.iso_code });
      return db.insert("countries", { country_name: String(data.country_name).trim(), iso_code: data.iso_code || "" });
    },
    deleteCountry: function (id) { requireAdmin(); return db.remove("countries", id); },

    /* users */
    users: function () { return db.all("profiles").map(publicProfile); },
    setUserStatus: function (id, status) {
      requireAdmin();
      if (["ACTIVE", "SUSPENDED"].indexOf(status) === -1) fail("Invalid status.");
      db.update("profiles", id, { account_status: status, updated_at: now() });
      MF.admin.log("USER_" + status, "profile", id, {});
      return publicProfile(db.byId("profiles", id));
    },

    /* moderation */
    moderateReview: function (id, status) {
      requireAdmin();
      if (["PENDING", "PUBLISHED", "HIDDEN", "REJECTED"].indexOf(status) === -1) fail("Invalid moderation status.");
      db.update("reviews", id, { moderation_status: status, updated_at: now() });
      MF.admin.log("REVIEW_" + status, "review", id, {});
      return db.byId("reviews", id);
    },
  };

  /* ====================================================================== */
  /*  IMPORT / EXPORT                                                       */
  /* ====================================================================== */
  MF.importer = {
    // Very small CSV parser (handles quotes, commas, newlines in quotes).
    parseCSV: function (text) {
      var rows = [],
        row = [],
        field = "",
        i = 0,
        inQ = false,
        c;
      text = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      while (i < text.length) {
        c = text[i];
        if (inQ) {
          if (c === '"') {
            if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
            inQ = false; i++; continue;
          }
          field += c; i++; continue;
        }
        if (c === '"') { inQ = true; i++; continue; }
        if (c === ",") { row.push(field); field = ""; i++; continue; }
        if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; i++; continue; }
        field += c; i++;
      }
      if (field.length || row.length) { row.push(field); rows.push(row); }
      // drop trailing empty line
      if (rows.length && rows[rows.length - 1].every(function (x) { return x === ""; })) rows.pop();
      if (!rows.length) return { headers: [], rows: [] };
      var headers = rows[0].map(function (h) { return String(h).trim(); });
      var out = rows.slice(1).map(function (r) {
        var obj = {};
        headers.forEach(function (h, idx) { obj[h] = r[idx] != null ? r[idx] : ""; });
        return obj;
      });
      return { headers: headers, rows: out };
    },

    // XLSX via SheetJS loaded lazily from CDN (only when used).
    parseXLSX: function (arrayBuffer) {
      return new Promise(function (resolve, reject) {
        loadSheetJS()
          .then(function () {
            var wb = XLSX.read(arrayBuffer, { type: "array" });
            var sheet = wb.Sheets[wb.SheetNames[0]];
            var json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
            var headers = json.length ? Object.keys(json[0]) : [];
            resolve({ headers: headers, rows: json, sheetName: wb.SheetNames[0] });
          })
          .catch(reject);
      });
    },

    autoMap: function (headers) {
      var map = {};
      var aliases = {
        title: ["title", "movie", "movie title", "name", "film"],
        original_title: ["original title", "original_title"],
        release_date: ["release date", "release_date", "date"],
        release_year: ["release year", "release_year", "year"],
        country: ["country", "countries", "country of production"],
        language: ["language", "languages", "original language"],
        genres: ["genres", "genre"],
        runtime: ["runtime", "runtime minutes", "duration"],
        director: ["director", "directors"],
        writers: ["writers", "writer", "screenplay"],
        cast: ["cast", "actors", "starring"],
        synopsis: ["synopsis", "overview", "plot", "description"],
        poster: ["poster", "poster url", "poster_path"],
        backdrop: ["backdrop", "backdrop url", "backdrop_path"],
        trailer: ["trailer", "trailer url", "trailer_url"],
        imdb: ["imdb id", "imdb_id"],
        tmdb: ["tmdb id", "tmdb_id"],
        imdb_rating: ["imdb rating", "imdb_rating"],
        tmdb_rating: ["tmdb rating", "tmdb_rating"],
        provider: ["provider", "streaming provider", "platform"],
        availability_type: ["availability type", "availability_type", "type"],
        provider_url: ["provider url", "provider_url", "url", "link"],
        availability_country: ["availability country", "country"],
        verification_status: ["verification status", "verification_status"],
        last_verified: ["last verified", "last_verified", "last verified date"],
      };
      headers.forEach(function (h) {
        var norm = h.toLowerCase().trim();
        Object.keys(aliases).forEach(function (field) {
          if (map[field]) return;
          if (aliases[field].some(function (a) { return a === norm; })) map[field] = h;
        });
      });
      return map;
    },

    // Validate mapped rows -> { valid:[], errors:[] }
    validate: function (rows, map) {
      var valid = [],
        errors = [];
      rows.forEach(function (r, idx) {
        var rowNum = idx + 2; // +1 header, +1 to 1-based
        var rec = {
          title: val(r, map.title),
          original_title: val(r, map.original_title),
          release_date: val(r, map.release_date),
          release_year: val(r, map.release_year),
          country: val(r, map.country),
          language: val(r, map.language),
          genres: val(r, map.genres),
          runtime: val(r, map.runtime),
          director: val(r, map.director),
          writers: val(r, map.writers),
          cast: val(r, map.cast),
          synopsis: val(r, map.synopsis),
          poster: val(r, map.poster),
          backdrop: val(r, map.backdrop),
          trailer: val(r, map.trailer),
          imdb: val(r, map.imdb),
          tmdb: val(r, map.tmdb),
          imdb_rating: val(r, map.imdb_rating),
          tmdb_rating: val(r, map.tmdb_rating),
          provider: val(r, map.provider),
          availability_type: val(r, map.availability_type),
          provider_url: val(r, map.provider_url),
          availability_country: val(r, map.availability_country),
          verification_status: val(r, map.verification_status),
          last_verified: val(r, map.last_verified),
        };
        var rowErrors = [];
        if (!rec.title) rowErrors.push("Missing title");
        if (rec.poster && !U.isUrl(rec.poster) && rec.poster.indexOf("data:") !== 0) rowErrors.push("Invalid poster URL");
        if (rec.trailer && !U.youtubeEmbed(rec.trailer) && !U.isUrl(rec.trailer)) rowErrors.push("Invalid trailer URL");
        if (rec.provider_url && !U.isUrl(rec.provider_url)) rowErrors.push("Invalid provider URL");
        if (rec.runtime && isNaN(Number(rec.runtime))) rowErrors.push("Runtime not a number");
        var dup = db.one("movies", function (m) {
          return m.title.toLowerCase() === rec.title.toLowerCase();
        });
        if (dup) rowErrors.push("Duplicate of existing: " + dup.title);
        if (rowErrors.length) {
          errors.push({ row_number: rowNum, field_name: rowErrors[0], error_message: rowErrors.join("; "), original_value: rec.title, record: rec });
        } else {
          valid.push({ row_number: rowNum, record: rec });
        }
      });
      return { valid: valid, errors: errors };
    },

    commit: function (valid, filename) {
      requireAdmin();
      var job = db.insert("import_jobs", {
        uploaded_by: (MF.auth.currentUser() || {}).id || "system",
        filename: filename || "import",
        status: "PROCESSING",
        total_rows: valid.length,
        successful_rows: 0,
        failed_rows: 0,
        created_at: now(),
        completed_at: null,
      });
      var ok = 0;
      valid.forEach(function (v) {
        try {
          MF.importer._insertRecord(v.record);
          ok++;
        } catch (e) {
          db.insert("import_errors", {
            import_job_id: job.id,
            row_number: v.row_number,
            field_name: "import",
            error_message: e.message,
            original_value: v.record.title,
          });
        }
      });
      db.update("import_jobs", job.id, {
        status: "COMPLETED",
        successful_rows: ok,
        failed_rows: valid.length - ok,
        completed_at: now(),
      });
      MF.admin.log("IMPORT", "import_job", job.id, { filename: filename, imported: ok });
      return { job: db.byId("import_jobs", job.id), imported: ok };
    },

    _insertRecord: function (rec) {
      var data = {
        title: rec.title,
        original_title: rec.original_title || rec.title,
        release_date: rec.release_date || null,
        release_year: rec.release_year ? Number(rec.release_year) : (rec.release_date ? Number(U.year(rec.release_date)) : null),
        synopsis: rec.synopsis || "",
        runtime_minutes: rec.runtime ? Number(rec.runtime) : null,
        trailer_url: rec.trailer || null,
        imdb_id: rec.imdb || null,
        tmdb_id: rec.tmdb ? Number(rec.tmdb) : null,
        imdb_rating: rec.imdb_rating ? Number(rec.imdb_rating) : null,
        tmdb_rating: rec.tmdb_rating ? Number(rec.tmdb_rating) : null,
        popularity: 0,
        catalogue_status: "DRAFT",
      };
      var movie = MF.admin.createMovie(data);
      // genres
      if (rec.genres) {
        var gnames = rec.genres.split(/[;|]/).map(function (s) { return s.trim(); }).filter(Boolean);
        var gset = [];
        gnames.forEach(function (gn) {
          var g = db.one("genres", function (x) { return x.name.toLowerCase() === gn.toLowerCase(); });
          if (!g) g = MF.admin.saveGenre({ name: gn });
          if (gset.indexOf(g.id) === -1) gset.push(g.id);
        });
        if (gset.length) MF.admin._setRelations(movie.id, { genres: gset });
      }
      // country / language (single)
      if (rec.country) {
        var c = resolveCountry(rec.country);
        if (c) MF.admin._setRelations(movie.id, { countries: [c.id] });
      }
      if (rec.language) {
        var l = resolveLanguage(rec.language);
        if (l) MF.admin._setRelations(movie.id, { languages: [l.id] });
      }
      // availability
      if (rec.provider && rec.provider_url) {
        var prov = db.one("streaming_providers", function (p) { return p.provider_name.toLowerCase() === rec.provider.toLowerCase(); });
        if (!prov) prov = MF.admin.saveProvider({ provider_name: rec.provider, website_url: "" });
        var ctry = rec.availability_country ? resolveCountry(rec.availability_country) : null;
        MF.streaming.upsert({
          movie_id: movie.id,
          provider_id: prov.id,
          country_id: ctry ? ctry.id : MF.config.defaultCountryId,
          availability_type: (rec.availability_type || "SUBSCRIPTION").toUpperCase(),
          provider_url: rec.provider_url,
          verification_status: (rec.verification_status || "UNVERIFIED").toUpperCase(),
          data_source: "Spreadsheet Import",
          last_verified_at: rec.last_verified || now(),
        });
      }
      return movie;
    },

    exportMovies: function (movies) {
      var headers = ["title", "original_title", "release_date", "release_year", "runtime_minutes", "country", "language", "genres", "director", "cast", "synopsis", "poster", "backdrop", "trailer", "imdb_id", "tmdb_id", "imdb_rating", "tmdb_rating", "catalogue_status"];
      var lines = [headers.join(",")];
      movies.forEach(function (m) {
        var row = [
          m.title, m.original_title, m.release_date, m.release_year, m.runtime_minutes,
          countryNames(m.id), languageNames(m.id), genreNames(m.id),
          directorNames(m.id), castNames(m.id), m.synopsis, m.poster_path, m.backdrop_path,
          m.trailer_url, m.imdb_id, m.tmdb_id, m.imdb_rating, m.tmdb_rating, m.catalogue_status,
        ].map(csvCell);
        lines.push(row.join(","));
      });
      return lines.join("\n");
    },
  };

  /* ------------------------- import/export helpers ----------------------- */
  function val(row, header) {
    if (!header) return "";
    var v = row[header];
    return v == null ? "" : String(v).trim();
  }
  function resolveCountry(name) {
    name = name.toLowerCase().trim();
    return (
      db.one("countries", function (c) { return c.country_name.toLowerCase() === name || c.iso_code.toLowerCase() === name; }) ||
      MF.admin.saveCountry({ country_name: U.titleCase(name), iso_code: name.slice(0, 2).toUpperCase() })
    );
  }
  function resolveLanguage(name) {
    name = name.toLowerCase().trim();
    return (
      db.one("languages", function (l) { return l.language_name.toLowerCase() === name || l.iso_code.toLowerCase() === name; }) ||
      db.insert("languages", { language_name: U.titleCase(name), iso_code: name.slice(0, 2).toUpperCase() })
    );
  }
  function csvCell(v) {
    v = v == null ? "" : String(v);
    if (/[",\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
    return v;
  }
  function genreNames(id) { return genresFor(id).map(function (g) { return g.name; }).join("; "); }
  function countryNames(id) { return countriesFor(id).map(function (c) { return c.country_name; }).join("; "); }
  function languageNames(id) { return languagesFor(id).map(function (l) { return l.language_name; }).join("; "); }
  function directorNames(id) { return directorsFor(id).map(function (c) { return c.name; }).join("; "); }
  function castNames(id) { return creditsFor(id).filter(function (c) { return c.credit_type === "ACTOR"; }).map(function (c) { return c.name; }).join("; "); }

  var sheetPromise = null;
  function loadSheetJS() {
    if (window.XLSX) return Promise.resolve();
    if (sheetPromise) return sheetPromise;
    sheetPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("Failed to load XLSX reader (offline?).")); };
      document.head.appendChild(s);
    });
    return sheetPromise;
  }
})();