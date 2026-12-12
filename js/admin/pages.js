/* =========================================================================
   MovieFlex - Admin page controllers (dispatched by body[data-page])
   ========================================================================= */
MF.ready(function () {
  var page = document.body.dataset.page;
  MF.boot(page, function () {
    var U = MF.util;
    var shell = MF.adminShell(page);
    if (!shell) return;
    var main = shell.main;
    var user = shell.user;
    var renderers = {
      dashboard: renderDashboard,
      movies: renderMovies,
      "add-movie": renderAddMovie,
      "edit-movie": renderEditMovie,
      import: renderImport,
      users: renderUsers,
      reviews: renderModeration,
      providers: renderProviders,
      availability: renderAvailability,
      genres: renderGenres,
      countries: renderCountries,
      logs: renderLogs,
      settings: renderAdminSettings,
    };
    (renderers[page] || renderDashboard)(main, user);
  });

  /* ============================== helpers ============================== */
  function topbar(title, subtitle, actions) {
    return MF.util.el("div", { class: "admin-topbar" }, [
      MF.util.el("div", {}, [MF.util.el("h1", { text: title }), subtitle ? MF.util.el("p", { class: "muted", text: subtitle }) : null]),
      actions || null,
    ]);
  }
  function statCard(value, label) {
    return MF.util.el("div", { class: "stat-card" }, [
      MF.util.el("div", { class: "stat-value", text: value }),
      MF.util.el("div", { class: "stat-label", text: label }),
    ]);
  }
  function dataTable(headers, rows) {
    return MF.util.el("div", { class: "table-wrap" }, [
      MF.util.el("table", { class: "data" }, [
        MF.util.el("thead", {}, [MF.util.el("tr", {}, headers.map(function (h) { return MF.util.el("th", { text: h }); }))]),
        MF.util.el("tbody", {}, rows.map(function (r) {
          return MF.util.el("tr", {}, r.map(function (c) { return MF.util.el("td", {}, [c]); }));
        })),
      ]),
    ]);
  }
  function field(label, id, type, val) {
    return MF.util.el("div", { class: "field" }, [
      MF.util.el("label", { text: label, for: id }),
      MF.util.el("input", { class: "input", id: id, type: type || "text", value: val != null ? val : "" }),
    ]);
  }
  function selectField(label, id, options, val) {
    var sel = MF.util.el("select", { class: "input", id: id });
    (options || []).forEach(function (o) {
      var opt = MF.util.el("option", { value: o.value }, [o.label]);
      if (String(val) === String(o.value)) opt.selected = true;
      sel.appendChild(opt);
    });
    return MF.util.el("div", { class: "field" }, [MF.util.el("label", { text: label, for: id }), sel]);
  }
  function statusBadge(s) {
    var map = { PUBLISHED: "success", DRAFT: "warning", ARCHIVED: "default", ACTIVE: "success", SUSPENDED: "danger", PENDING: "info", HIDDEN: "warning", REJECTED: "danger", VERIFIED: "success", UNVERIFIED: "warning" };
    return MF.ui.badge(s, map[s] || "default");
  }

  /* ============================== Dashboard ============================ */
  function renderDashboard(main) {
    var s = MF.admin.stats();
    main.appendChild(topbar("Dashboard", "Catalogue and community overview"));
    main.appendChild(MF.util.el("div", { class: "stat-grid" }, [
      statCard(s.published, "Published"),
      statCard(s.draft, "Draft"),
      statCard(s.archived, "Archived"),
      statCard(s.users, "Users"),
      statCard(s.ratings, "Ratings"),
      statCard(s.reviews, "Reviews"),
      statCard(s.pendingReviews, "Pending Reviews"),
      statCard(s.availability, "Availability Records"),
    ]));

    var twoCol = MF.util.el("div", { class: "grid-2" });
    // most rated
    var mr = MF.admin.mostRated(5);
    twoCol.appendChild(MF.util.el("div", { class: "admin-panel" }, [
      MF.util.el("h2", { text: "Most Rated" }),
      mr.length
        ? MF.util.el("div", { class: "stat-inline" }, mr.map(function (x) {
            return MF.util.el("div", { class: "item" }, [
              MF.util.el("a", { class: "n", href: "edit-movie.html?id=" + x.movie.id, text: x.count }),
              MF.util.el("div", { class: "l", text: x.movie.title }),
            ]);
          }))
        : MF.util.el("p", { class: "muted", text: "No ratings yet." }),
    ]));
    // recent activity
    var logs = MF.admin.logs().slice(0, 8);
    twoCol.appendChild(MF.util.el("div", { class: "admin-panel" }, [
      MF.util.el("h2", { text: "Recent Activity" }),
      logs.length
        ? MF.util.el("div", {}, logs.map(function (l) {
            return MF.util.el("p", { class: "muted", style: "font-size:0.85rem;margin:4px 0" }, [
              MF.ui.badge(l.action_type, "info"), " " + MF.util.formatDateTime(l.created_at),
            ]);
          }))
        : MF.util.el("p", { class: "muted", text: "No activity." }),
    ]));
    main.appendChild(twoCol);
  }

  /* ============================== Movies list ========================== */
  function renderMovies(main) {
    main.appendChild(topbar("Movies", "Manage the catalogue", MF.util.el("a", { class: "btn btn-primary", href: "add-movie.html" }, ["+ Add Movie"])));
    var filter = { q: "", status: "" };
    var wrap = MF.util.el("div", {});
    main.appendChild(wrap);

    var controls = MF.util.el("div", { class: "row mb" }, [
      MF.util.el("input", { class: "input", id: "mv-q", placeholder: "Search title…", style: "max-width:280px" }),
      (function () {
        var sel = MF.util.el("select", { class: "input", id: "mv-status", style: "max-width:180px" });
        [["", "All statuses"], ["PUBLISHED", "Published"], ["DRAFT", "Draft"], ["ARCHIVED", "Archived"]].forEach(function (o) {
          var opt = MF.util.el("option", { value: o[0] }, [o[1]]);
          sel.appendChild(opt);
        });
        return sel;
      })(),
    ]);
    main.appendChild(controls);

    function render() {
      U_clear(wrap);
      var list = MF.movies.all().filter(function (m) {
        if (filter.status && m.catalogue_status !== filter.status) return false;
        if (filter.q && m.title.toLowerCase().indexOf(filter.q.toLowerCase()) === -1) return false;
        return true;
      });
      if (!list.length) { wrap.appendChild(MF.ui.emptyState("No movies.")); return; }
      var rows = list.map(function (m) {
        return [
          MF.util.el("img", { src: m.poster_path, alt: m.title, style: "width:40px;border-radius:6px" }),
          MF.util.el("a", { href: "edit-movie.html?id=" + m.id }, [m.title]),
          MF.util.year(m.release_date) || "—",
          statusBadge(m.catalogue_status),
          MF.util.el("div", { class: "table-actions" }, [
            MF.util.el("a", { class: "btn btn-ghost btn-sm", href: "edit-movie.html?id=" + m.id }, ["Edit"]),
            m.catalogue_status !== "PUBLISHED"
              ? MF.util.el("button", { class: "btn btn-primary btn-sm", type: "button", "data-pub": m.id }, ["Publish"])
              : MF.util.el("button", { class: "btn btn-ghost btn-sm", type: "button", "data-arch": m.id }, ["Archive"]),
            MF.util.el("button", { class: "btn btn-danger btn-sm", type: "button", "data-del": m.id }, ["Delete"]),
          ]),
        ];
      });
      wrap.appendChild(dataTable(["", "Title", "Year", "Status", "Actions"], rows));
      U_qsa("[data-pub]", wrap).forEach(function (b) { b.addEventListener("click", function () { MF.admin.setStatus(b.dataset.pub, "PUBLISHED"); MF.ui.toast("Published.", "success"); render(); }); });
      U_qsa("[data-arch]", wrap).forEach(function (b) { b.addEventListener("click", function () { MF.admin.setStatus(b.dataset.arch, "ARCHIVED"); MF.ui.toast("Archived.", "info"); render(); }); });
      U_qsa("[data-del]", wrap).forEach(function (b) { b.addEventListener("click", function () {
        MF.ui.confirm({ title: "Delete movie?", message: "This permanently removes the record and its activity.", danger: true, confirmLabel: "Delete" }).then(function (ok) {
          if (!ok) return; MF.admin.deleteMovie(b.dataset.del); MF.ui.toast("Deleted.", "info"); render();
        });
      }); });
    }
    U_qs("#mv-q", controls).addEventListener("input", MF.util.debounce(function (e) { filter.q = e.target.value; render(); }, 200));
    U_qs("#mv-status", controls).addEventListener("change", function (e) { filter.status = e.target.value; render(); });
    render();
  }

  /* ============================== Add movie ============================ */
  function renderAddMovie(main) {
    main.appendChild(topbar("Add Movie", "Create a new catalogue record"));
    var form = MF.util.el("form", { class: "form admin-panel", id: "add-form" });
    form.appendChild(MF.util.el("div", { class: "row" }, [field("Title *", "title"), field("Original title", "original_title")]));
    form.appendChild(MF.util.el("div", { class: "row" }, [field("Release date", "release_date", "date"), field("Runtime (min)", "runtime", "number")]));
    form.appendChild(MF.util.el("div", { class: "field" }, [MF.util.el("label", { text: "Synopsis", for: "synopsis" }), MF.util.el("textarea", { class: "input", id: "synopsis" })]));
    form.appendChild(MF.util.el("div", { class: "row" }, [
      selectField("Country", "country", MF.movies.countries().map(function (c) { return { value: c.id, label: c.country_name }; })),
      selectField("Language", "language", MF.movies.languages().map(function (l) { return { value: l.id, label: l.language_name }; })),
    ]));
    form.appendChild(selectField("Genres", "genres", MF.movies.genres().map(function (g) { return { value: g.id, label: g.name }; })));
    // multi-genres via checkboxes
    var gChips = MF.util.el("div", { class: "chips", id: "g-chips" });
    MF.movies.genres().forEach(function (g) {
      var c = MF.util.el("button", { class: "chip", type: "button", "data-g": g.id }, [g.name]);
      c.addEventListener("click", function () { c.classList.toggle("active"); });
      gChips.appendChild(c);
    });
    form.appendChild(MF.util.el("div", { class: "field" }, [MF.util.el("label", { text: "Genres (toggle)" }), gChips]));
    form.appendChild(MF.util.el("div", { class: "row" }, [field("Trailer URL", "trailer"), field("IMDb ID", "imdb"), field("TMDB ID", "tmdb")]));
    form.appendChild(MF.util.el("div", { class: "row" }, [field("IMDb rating", "imdb_rating", "number"), field("TMDB rating", "tmdb_rating", "number")]));
    form.appendChild(selectField("Status", "status", [{ value: "DRAFT", label: "Draft" }, { value: "PUBLISHED", label: "Published" }], "DRAFT"));
    form.appendChild(MF.util.el("div", {}, [MF.util.el("button", { class: "btn btn-primary", type: "submit" }, ["Save Movie"])]));
    main.appendChild(form);

    U_qs("#add-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var genres = U_qsa("#g-chips .chip.active", form).map(function (c) { return c.dataset.g; });
      try {
        MF.admin.createMovie({
          title: U_qs("#title", form).value,
          original_title: U_qs("#original_title", form).value,
          release_date: U_qs("#release_date", form).value,
          runtime_minutes: U_qs("#runtime", form).value,
          synopsis: U_qs("#synopsis", form).value,
          country_of_production: U_qs("#country", form).value,
          original_language: U_qs("#language", form).value,
          genres: genres,
          countries: U_qs("#country", form).value ? [U_qs("#country", form).value] : [],
          languages: U_qs("#language", form).value ? [U_qs("#language", form).value] : [],
          trailer_url: U_qs("#trailer", form).value,
          imdb_id: U_qs("#imdb", form).value,
          tmdb_id: U_qs("#tmdb", form).value,
          imdb_rating: U_qs("#imdb_rating", form).value,
          tmdb_rating: U_qs("#tmdb_rating", form).value,
          catalogue_status: U_qs("#status", form).value,
        });
        MF.ui.toast("Movie created.", "success");
        setTimeout(function () { location.href = "movies.html"; }, 600);
      } catch (err) { MF.ui.toast(err.message, "error"); }
    });
  }

  /* ============================== Edit movie =========================== */
  function renderEditMovie(main) {
    var id = new URLSearchParams(location.search).get("id");
    var movie = MF.movies.get(id);
    if (!movie) { main.appendChild(MF.ui.emptyState("Movie not found.", "Back", "movies.html")); return; }
    main.appendChild(topbar("Edit: " + movie.title, "Update metadata and availability", MF.util.el("a", { class: "btn btn-ghost", href: "movies.html" }, ["← Back"])));

    var form = MF.util.el("form", { class: "form admin-panel", id: "edit-form" });
    form.appendChild(MF.util.el("div", { class: "row" }, [field("Title *", "title", "text", movie.title), field("Original title", "original_title", "text", movie.original_title)]));
    form.appendChild(MF.util.el("div", { class: "row" }, [field("Release date", "release_date", "date", movie.release_date), field("Runtime (min)", "runtime", "number", movie.runtime_minutes)]));
    form.appendChild(MF.util.el("div", { class: "field" }, [MF.util.el("label", { text: "Synopsis", for: "synopsis" }), MF.util.el("textarea", { class: "input", id: "synopsis" }, [movie.synopsis])]));
    form.appendChild(MF.util.el("div", { class: "row" }, [
      selectField("Country", "country", MF.movies.countries().map(function (c) { return { value: c.id, label: c.country_name }; }), movie.country_of_production),
      selectField("Language", "language", MF.movies.languages().map(function (l) { return { value: l.id, label: l.language_name }; }), movie.original_language),
    ]));
    var selectedGenres = MF.movies._genresFor(movie.id).map(function (g) { return g.id; });
    var gChips = MF.util.el("div", { class: "chips" });
    MF.movies.genres().forEach(function (g) {
      var c = MF.util.el("button", { class: "chip" + (selectedGenres.indexOf(g.id) !== -1 ? " active" : ""), type: "button", "data-g": g.id }, [g.name]);
      c.addEventListener("click", function () { c.classList.toggle("active"); });
      gChips.appendChild(c);
    });
    form.appendChild(MF.util.el("div", { class: "field" }, [MF.util.el("label", { text: "Genres (toggle)" }), gChips]));
    form.appendChild(MF.util.el("div", { class: "row" }, [field("Trailer URL", "trailer", "text", movie.trailer_url), field("IMDb ID", "imdb", "text", movie.imdb_id), field("TMDB ID", "tmdb", "text", movie.tmdb_id)]));
    form.appendChild(MF.util.el("div", { class: "row" }, [field("IMDb rating", "imdb_rating", "number", movie.imdb_rating), field("TMDB rating", "tmdb_rating", "number", movie.tmdb_rating)]));
    form.appendChild(selectField("Status", "status", [{ value: "DRAFT", label: "Draft" }, { value: "PUBLISHED", label: "Published" }, { value: "ARCHIVED", label: "Archived" }], movie.catalogue_status));
    form.appendChild(MF.util.el("div", {}, [MF.util.el("button", { class: "btn btn-primary", type: "submit" }, ["Save Changes"])]));
    main.appendChild(form);

    // availability manager
    main.appendChild(buildAvailabilityManager(movie));

    U_qs("#edit-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var genres = U_qsa(".chip.active", gChips).map(function (c) { return c.dataset.g; });
      try {
        MF.admin.updateMovie(movie.id, {
          title: U_qs("#title", form).value,
          original_title: U_qs("#original_title", form).value,
          release_date: U_qs("#release_date", form).value,
          runtime_minutes: U_qs("#runtime", form).value,
          synopsis: U_qs("#synopsis", form).value,
          country_of_production: U_qs("#country", form).value,
          original_language: U_qs("#language", form).value,
          genres: genres,
          countries: U_qs("#country", form).value ? [U_qs("#country", form).value] : [],
          languages: U_qs("#language", form).value ? [U_qs("#language", form).value] : [],
          trailer_url: U_qs("#trailer", form).value,
          imdb_id: U_qs("#imdb", form).value,
          tmdb_id: U_qs("#tmdb", form).value,
          imdb_rating: U_qs("#imdb_rating", form).value,
          tmdb_rating: U_qs("#tmdb_rating", form).value,
          catalogue_status: U_qs("#status", form).value,
        });
        MF.ui.toast("Movie updated.", "success");
      } catch (err) { MF.ui.toast(err.message, "error"); }
    });
  }

  function buildAvailabilityManager(movie) {
    var panel = MF.util.el("div", { class: "admin-panel" }, [
      MF.util.el("h2", { text: "Streaming Availability" }),
      MF.util.el("p", { class: "muted" }, ["Add or update legal availability records for this movie."]),
    ]);
    var list = MF.util.el("div", { class: "provider-list mb" });
    panel.appendChild(list);

    function renderList() {
      U_clear(list);
      var av = MF.streaming.allForMovie(movie.id);
      if (!av.length) { list.appendChild(MF.util.el("p", { class: "muted", text: "No availability records." })); return; }
      av.forEach(function (a) {
        var p = MF.streaming.providerById(a.provider_id);
        var c = MF.streaming.countryById(a.country_id);
        list.appendChild(MF.util.el("div", { class: "provider-item" }, [
          MF.util.el("div", { class: "provider-info" }, [
            MF.util.el("div", { class: "provider-name", text: (p ? p.provider_name : "?") + " · " + (c ? c.country_name : "?") }),
            MF.util.el("div", { class: "provider-type", text: MF.util.titleCase(a.availability_type) + " · " + a.verification_status + (a.provider_url ? " · " + a.provider_url : "") }),
          ]),
          statusBadge(a.verification_status),
          MF.util.el("button", { class: "btn btn-danger btn-sm", type: "button", "data-rm": a.id }, ["Remove"]),
        ]));
      });
      U_qsa("[data-rm]", list).forEach(function (b) { b.addEventListener("click", function () { MF.streaming.remove(b.dataset.rm); MF.ui.toast("Removed.", "info"); renderList(); }); });
    }

    var form = MF.util.el("form", { class: "form" });
    form.appendChild(MF.util.el("div", { class: "row" }, [
      selectField("Provider", "av-provider", MF.streaming.providers().map(function (p) { return { value: p.id, label: p.provider_name }; })),
      selectField("Country", "av-country", MF.streaming.countries().map(function (c) { return { value: c.id, label: c.country_name }; }), MF.config.defaultCountryId),
    ]));
    form.appendChild(MF.util.el("div", { class: "row" }, [
      selectField("Type", "av-type", MF.streaming.types.map(function (t) { return { value: t, label: MF.util.titleCase(t) }; }), "SUBSCRIPTION"),
      selectField("Verification", "av-ver", [{ value: "VERIFIED", label: "Verified" }, { value: "UNVERIFIED", label: "Unverified" }], "UNVERIFIED"),
    ]));
    form.appendChild(field("Provider URL", "av-url", "url", ""));
    form.appendChild(MF.util.el("div", {}, [MF.util.el("button", { class: "btn btn-primary btn-sm", type: "submit" }, ["Save Availability"])]));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      try {
        MF.streaming.upsert({
          movie_id: movie.id,
          provider_id: U_qs("#av-provider", form).value,
          country_id: U_qs("#av-country", form).value,
          availability_type: U_qs("#av-type", form).value,
          provider_url: U_qs("#av-url", form).value,
          verification_status: U_qs("#av-ver", form).value,
          data_source: "Admin",
          last_verified_at: new Date().toISOString(),
        });
        MF.admin.log("AVAILABILITY_UPDATE", "movie", movie.id, {});
        MF.ui.toast("Availability saved.", "success");
        form.reset();
        renderList();
      } catch (err) { MF.ui.toast(err.message, "error"); }
    });
    panel.appendChild(form);
    renderList();
    return panel;
  }

  /* ============================== Import =============================== */
  function renderImport(main) {
    main.appendChild(topbar("Import Catalogue", "Upload CSV/XLSX, map columns, preview and import"));
    var steps = MF.util.el("div", { class: "steps" }, [
      MF.util.el("span", { class: "step active", text: "1. Upload" }),
      MF.util.el("span", { class: "step", text: "2. Map columns" }),
      MF.util.el("span", { class: "step", text: "3. Preview & validate" }),
      MF.util.el("span", { class: "step", text: "4. Import" }),
    ]);
    main.appendChild(steps);

    var parsed = null;
    var mapping = {};

    var uploadPanel = MF.util.el("div", { class: "admin-panel" }, [
      MF.util.el("h2", { text: "Upload file" }),
      MF.util.el("p", { class: "muted" }, ["Supported: .csv and .xlsx. The first row should contain column headers."]),
      MF.util.el("input", { type: "file", id: "file", accept: ".csv,.xlsx" }),
      MF.util.el("div", { id: "upload-status", class: "muted mt" }),
    ]);
    main.appendChild(uploadPanel);

    var mapPanel = MF.util.el("div", { class: "admin-panel", style: "display:none" }, [MF.util.el("h2", { text: "Map columns" })]);
    main.appendChild(mapPanel);
    var mapGrid = MF.util.el("div", { class: "map-grid" });
    mapPanel.appendChild(mapGrid);
    mapPanel.appendChild(MF.util.el("div", { class: "mt" }, [MF.util.el("button", { class: "btn btn-primary", type: "button", id: "to-preview" }, ["Preview & Validate"])]));

    var previewPanel = MF.util.el("div", { class: "admin-panel", style: "display:none" });
    main.appendChild(previewPanel);

    U_qs("#file").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      if (file.size > MF.config.maxUploadBytes * 10) { MF.ui.toast("File too large.", "error"); return; }
      var status = U_qs("#upload-status");
      status.textContent = "Reading file…";
      var ext = file.name.split(".").pop().toLowerCase();
      var done = function (res) {
        parsed = res;
        mapping = MF.importer.autoMap(parsed.headers);
        status.textContent = "Loaded " + parsed.rows.length + " rows, " + parsed.headers.length + " columns.";
        buildMapping();
        mapPanel.style.display = "block";
      };
      if (ext === "csv") {
        var reader = new FileReader();
        reader.onload = function () { done(MF.importer.parseCSV(reader.result)); };
        reader.onerror = function () { MF.ui.toast("Could not read file.", "error"); };
        reader.readAsText(file);
      } else if (ext === "xlsx") {
        var r2 = new FileReader();
        r2.onload = function () { MF.importer.parseXLSX(r2.result).then(done).catch(function (err) { MF.ui.toast(err.message, "error"); }); };
        r2.onerror = function () { MF.ui.toast("Could not read file.", "error"); };
        r2.readAsArrayBuffer(file);
      } else {
        MF.ui.toast("Unsupported file type.", "error");
      }
    });

    function buildMapping() {
      U_clear(mapGrid);
      var fields = ["title", "original_title", "release_date", "release_year", "country", "language", "genres", "runtime", "director", "writers", "cast", "synopsis", "poster", "backdrop", "trailer", "imdb", "tmdb", "imdb_rating", "tmdb_rating", "provider", "availability_type", "provider_url", "availability_country", "verification_status", "last_verified"];
      fields.forEach(function (f) {
        var sel = MF.util.el("select", { class: "input", "data-map": f });
        sel.appendChild(MF.util.el("option", { value: "" }, ["(none)"]));
        parsed.headers.forEach(function (h) {
          var o = MF.util.el("option", { value: h }, [h]);
          if (mapping[f] === h) o.selected = true;
          sel.appendChild(o);
        });
        mapGrid.appendChild(MF.util.el("div", { class: "map-item" }, [MF.util.el("label", { text: f }), sel]));
      });
    }

    U_qs("#to-preview").addEventListener("click", function () {
      U_qsa("#mapGrid select").forEach(function (s) { if (s.value) mapping[s.dataset.map] = s.value; else delete mapping[s.dataset.map]; });
      if (!mapping.title) { MF.ui.toast("Map a title column first.", "error"); return; }
      var result = MF.importer.validate(parsed.rows, mapping);
      renderPreview(result);
      steps.children[1].className = "step done";
      steps.children[2].className = "step active";
      previewPanel.style.display = "block";
      previewPanel.scrollIntoView({ behavior: "smooth" });
    });

    function renderPreview(result) {
      U_clear(previewPanel);
      previewPanel.appendChild(MF.util.el("h2", { text: "Import report" }));
      previewPanel.appendChild(MF.util.el("div", { class: "report-summary" }, [
        MF.util.el("div", {}, [MF.util.el("div", { class: "n", text: parsed.rows.length }), MF.util.el("div", { class: "l dim", text: "Total rows" })]),
        MF.util.el("div", {}, [MF.util.el("div", { class: "n ok", text: result.valid.length }), MF.util.el("div", { class: "l dim", text: "Valid" })]),
        MF.util.el("div", {}, [MF.util.el("div", { class: "n bad", text: result.errors.length }), MF.util.el("div", { class: "l dim", text: "Invalid" })]),
      ]));
      if (result.errors.length) {
        var errRows = result.errors.slice(0, 50).map(function (e) {
          return [e.row_number, e.field_name, e.error_message];
        });
        previewPanel.appendChild(MF.util.el("h3", { text: "Rejected rows" }));
        previewPanel.appendChild(dataTable(["Row", "Field", "Problem"], errRows));
      }
      var actions = MF.util.el("div", { class: "row mt" });
      var btn = MF.util.el("button", { class: "btn btn-primary", type: "button", disabled: result.valid.length ? null : "disabled" }, ["Import " + result.valid.length + " valid rows"]);
      btn.addEventListener("click", function () {
        MF.ui.confirm({ title: "Import valid rows?", message: result.valid.length + " records will be added as DRAFT movies.", confirmLabel: "Import" }).then(function (ok) {
          if (!ok) return;
          var res = MF.importer.commit(result.valid, "upload");
          steps.children[2].className = "step done";
          steps.children[3].className = "step active";
          MF.ui.toast("Imported " + res.imported + " movies.", "success");
          renderPreview(result);
          previewPanel.appendChild(MF.util.el("p", { class: "muted" }, ["Import job #" + res.job.id + " completed. Imported: " + res.job.successful_rows + ", Failed: " + res.job.failed_rows + "."]));
          btn.remove();
        });
      });
      actions.appendChild(btn);
      previewPanel.appendChild(actions);
    }
  }

  /* ============================== Users ================================ */
  function renderUsers(main) {
    main.appendChild(topbar("Users", "Manage accounts and access"));
    var wrap = MF.util.el("div", {});
    main.appendChild(wrap);
    function render() {
      U_clear(wrap);
      var users = MF.admin.users();
      var rows = users.map(function (u) {
        return [
          MF.util.el("div", { class: "flex gap", style: "align-items:center" }, [
            MF.util.el("span", { class: "avatar avatar-xs", text: (u.full_name || "?").charAt(0) }),
            MF.util.el("div", {}, [MF.util.el("div", { style: "font-weight:600", text: u.full_name }), MF.util.el("div", { class: "dim", style: "font-size:0.78rem", text: "@" + u.username })]),
          ]),
          u.email,
          MF.ui.badge(u.role, u.role === "ADMIN" ? "gold" : "default"),
          statusBadge(u.account_status),
          u.role === "ADMIN"
            ? MF.util.el("span", { class: "muted", text: "—" })
            : MF.util.el("button", { class: "btn btn-sm " + (u.account_status === "ACTIVE" ? "btn-danger" : "btn-primary"), type: "button", "data-toggle": u.id }, [u.account_status === "ACTIVE" ? "Suspend" : "Reactivate"]),
        ];
      });
      wrap.appendChild(dataTable(["User", "Email", "Role", "Status", "Action"], rows));
      U_qsa("[data-toggle]", wrap).forEach(function (b) {
        b.addEventListener("click", function () {
          var u = MF.backend.api.byId("profiles", b.dataset.toggle);
          var next = u.account_status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
          MF.admin.setUserStatus(u.id, next);
          MF.ui.toast("User " + next.toLowerCase() + ".", "success");
          render();
        });
      });
    }
    render();
  }

  /* ============================== Moderation =========================== */
  function renderModeration(main) {
    main.appendChild(topbar("Review Moderation", "Approve, hide or reject reviews"));
    var filter = "PENDING";
    var controls = MF.util.el("div", { class: "row mb" }, [
      (function () {
        var sel = MF.util.el("select", { class: "input", id: "mod-status", style: "max-width:200px" });
        [["PENDING", "Pending"], ["PUBLISHED", "Published"], ["HIDDEN", "Hidden"], ["REJECTED", "Rejected"], ["", "All"]].forEach(function (o) {
          sel.appendChild(MF.util.el("option", { value: o[0] }, [o[1]]));
        });
        sel.value = "PENDING";
        return sel;
      })(),
    ]);
    main.appendChild(controls);
    var wrap = MF.util.el("div", {});
    main.appendChild(wrap);

    function render() {
      U_clear(wrap);
      var reviews = MF.reviews.allForModeration().filter(function (r) { return !filter || r.moderation_status === filter; });
      if (!reviews.length) { wrap.appendChild(MF.ui.emptyState("No reviews in this state.")); return; }
      reviews.forEach(function (r) {
        var movie = MF.movies.get(r.movie_id);
        var card = MF.util.el("div", { class: "review-card" }, [
          MF.util.el("div", { class: "review-head" }, [
            MF.util.el("span", { class: "review-author", text: r.author_name + " on " + (movie ? movie.title : "?") }),
            statusBadge(r.moderation_status),
          ]),
          r.contains_spoilers ? MF.ui.badge("Spoilers", "warning") : null,
          MF.util.el("div", { class: "review-title", text: r.review_title }),
          MF.util.el("div", { class: "review-body", text: r.review_content }),
          MF.util.el("div", { class: "table-actions mt" }, [
            MF.util.el("button", { class: "btn btn-primary btn-sm", type: "button", "data-act": "PUBLISHED" }, ["Approve"]),
            MF.util.el("button", { class: "btn btn-ghost btn-sm", type: "button", "data-act": "HIDDEN" }, ["Hide"]),
            MF.util.el("button", { class: "btn btn-danger btn-sm", type: "button", "data-act": "REJECTED" }, ["Reject"]),
          ]),
        ]);
        U_qsa("[data-act]", card).forEach(function (b) {
          b.addEventListener("click", function () {
            MF.admin.moderateReview(r.id, b.dataset.act);
            MF.ui.toast("Review " + b.dataset.act.toLowerCase() + ".", "success");
            render();
          });
        });
        wrap.appendChild(card);
      });
    }
    U_qs("#mod-status", controls).addEventListener("change", function (e) { filter = e.target.value; render(); });
    render();
  }

  /* ============================== Providers ============================ */
  function renderProviders(main) {
    main.appendChild(topbar("Streaming Providers", "Manage provider identities"));
    var wrap = MF.util.el("div", {});
    main.appendChild(wrap);
    var form = MF.util.el("form", { class: "form admin-panel" }, [
      MF.util.el("h2", { text: "Add / Update Provider" }),
      MF.util.el("input", { type: "hidden", id: "pv-id" }),
      field("Provider name *", "pv-name"),
      field("Website URL", "pv-url", "url"),
      field("Brand color", "pv-color", "text", "#444444"),
      MF.util.el("label", { class: "checkbox" }, [MF.util.el("input", { type: "checkbox", id: "pv-active", checked: "checked" }), " Active"]),
      MF.util.el("div", { class: "row" }, [
        MF.util.el("button", { class: "btn btn-primary", type: "submit" }, ["Save Provider"]),
        MF.util.el("button", { class: "btn btn-ghost", type: "button", id: "pv-clear" }, ["Clear"]),
      ]),
    ]);
    main.appendChild(form);

    function render() {
      U_clear(wrap);
      var provs = MF.backend.api.all("streaming_providers");
      var rows = provs.map(function (p) {
        return [
          MF.util.el("div", { class: "provider-logo", style: "background:" + (p.brand_color || "#444"), text: p.provider_name.charAt(0) }),
          p.provider_name,
          p.website_url || "—",
          statusBadge(p.is_active ? "ACTIVE" : "ARCHIVED"),
          MF.util.el("div", { class: "table-actions" }, [
            MF.util.el("button", { class: "btn btn-ghost btn-sm", type: "button", "data-edit": p.id }, ["Edit"]),
            MF.util.el("button", { class: "btn btn-danger btn-sm", type: "button", "data-del": p.id }, ["Delete"]),
          ]),
        ];
      });
      wrap.appendChild(dataTable(["Logo", "Name", "Website", "Status", "Actions"], rows));
      U_qsa("[data-edit]", wrap).forEach(function (b) { b.addEventListener("click", function () {
        var p = MF.backend.api.byId("streaming_providers", b.dataset.edit);
        U_qs("#pv-id").value = p.id; U_qs("#pv-name").value = p.provider_name; U_qs("#pv-url").value = p.website_url || ""; U_qs("#pv-color").value = p.brand_color || "#444"; U_qs("#pv-active").checked = !!p.is_active;
        form.scrollIntoView({ behavior: "smooth" });
      }); });
      U_qsa("[data-del]", wrap).forEach(function (b) { b.addEventListener("click", function () {
        MF.ui.confirm({ title: "Delete provider?", danger: true, confirmLabel: "Delete" }).then(function (ok) { if (!ok) return; MF.admin.deleteProvider(b.dataset.del); MF.ui.toast("Deleted.", "info"); render(); });
      }); });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      try {
        MF.admin.saveProvider({ id: U_qs("#pv-id").value || null, provider_name: U_qs("#pv-name").value, website_url: U_qs("#pv-url").value, brand_color: U_qs("#pv-color").value, is_active: U_qs("#pv-active").checked });
        MF.ui.toast("Provider saved.", "success");
        U_qs("#pv-id").value = ""; form.reset(); U_qs("#pv-color").value = "#444444";
        render();
      } catch (err) { MF.ui.toast(err.message, "error"); }
    });
    U_qs("#pv-clear").addEventListener("click", function () { U_qs("#pv-id").value = ""; form.reset(); U_qs("#pv-color").value = "#444444"; });
    render();
  }

  /* ============================== Availability ========================= */
  function renderAvailability(main) {
    main.appendChild(topbar("Streaming Availability", "Review all availability records"));
    var wrap = MF.util.el("div", {});
    main.appendChild(wrap);
    function render() {
      U_clear(wrap);
      var recs = MF.backend.api.all("streaming_availability");
      if (!recs.length) { wrap.appendChild(MF.ui.emptyState("No availability records.")); return; }
      var rows = recs.map(function (a) {
        var m = MF.movies.get(a.movie_id);
        var p = MF.streaming.providerById(a.provider_id);
        var c = MF.streaming.countryById(a.country_id);
        return [
          MF.util.el("a", { href: "edit-movie.html?id=" + a.movie_id }, [m ? m.title : "?"]),
          p ? p.provider_name : "?",
          c ? c.country_name : "?",
          MF.util.titleCase(a.availability_type),
          statusBadge(a.verification_status),
          MF.util.el("button", { class: "btn btn-danger btn-sm", type: "button", "data-del": a.id }, ["Remove"]),
        ];
      });
      wrap.appendChild(dataTable(["Movie", "Provider", "Country", "Type", "Status", "Action"], rows));
      U_qsa("[data-del]", wrap).forEach(function (b) { b.addEventListener("click", function () { MF.streaming.remove(b.dataset.del); MF.ui.toast("Removed.", "info"); render(); }); });
    }
    render();
  }

  /* ============================== Genres =============================== */
  function renderGenres(main) {
    main.appendChild(topbar("Genres", "Manage movie genres"));
    var wrap = MF.util.el("div", {});
    main.appendChild(wrap);
    var form = MF.util.el("form", { class: "form admin-panel" }, [
      MF.util.el("h2", { text: "Add / Update Genre" }),
      MF.util.el("input", { type: "hidden", id: "gn-id" }),
      field("Name *", "gn-name"),
      MF.util.el("div", { class: "row" }, [MF.util.el("button", { class: "btn btn-primary", type: "submit" }, ["Save Genre"]), MF.util.el("button", { class: "btn btn-ghost", type: "button", id: "gn-clear" }, ["Clear"])]),
    ]);
    main.appendChild(form);
    function render() {
      U_clear(wrap);
      var rows = MF.movies.genres().map(function (g) {
        return [g.name, g.slug, MF.util.el("div", { class: "table-actions" }, [
          MF.util.el("button", { class: "btn btn-ghost btn-sm", "data-edit": g.id, type: "button" }, ["Edit"]),
          MF.util.el("button", { class: "btn btn-danger btn-sm", "data-del": g.id, type: "button" }, ["Delete"]),
        ])];
      });
      wrap.appendChild(dataTable(["Name", "Slug", "Actions"], rows));
      U_qsa("[data-edit]", wrap).forEach(function (b) { b.addEventListener("click", function () { var g = MF.movies.genreById(b.dataset.edit); U_qs("#gn-id").value = g.id; U_qs("#gn-name").value = g.name; }); });
      U_qsa("[data-del]", wrap).forEach(function (b) { b.addEventListener("click", function () { MF.admin.deleteGenre(b.dataset.del); MF.ui.toast("Deleted.", "info"); render(); }); });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); try { MF.admin.saveGenre({ id: U_qs("#gn-id").value || null, name: U_qs("#gn-name").value }); MF.ui.toast("Saved.", "success"); U_qs("#gn-id").value = ""; form.reset(); render(); } catch (err) { MF.ui.toast(err.message, "error"); } });
    U_qs("#gn-clear").addEventListener("click", function () { U_qs("#gn-id").value = ""; form.reset(); });
    render();
  }

  /* ============================== Countries ============================ */
  function renderCountries(main) {
    main.appendChild(topbar("Countries", "Manage country reference data"));
    var wrap = MF.util.el("div", {});
    main.appendChild(wrap);
    var form = MF.util.el("form", { class: "form admin-panel" }, [
      MF.util.el("h2", { text: "Add / Update Country" }),
      MF.util.el("input", { type: "hidden", id: "cy-id" }),
      field("Country name *", "cy-name"),
      field("ISO code", "cy-iso"),
      MF.util.el("div", { class: "row" }, [MF.util.el("button", { class: "btn btn-primary", type: "submit" }, ["Save Country"]), MF.util.el("button", { class: "btn btn-ghost", type: "button", id: "cy-clear" }, ["Clear"])]),
    ]);
    main.appendChild(form);
    function render() {
      U_clear(wrap);
      var rows = MF.movies.countries().map(function (c) {
        return [c.country_name, c.iso_code, MF.util.el("div", { class: "table-actions" }, [
          MF.util.el("button", { class: "btn btn-ghost btn-sm", "data-edit": c.id, type: "button" }, ["Edit"]),
          MF.util.el("button", { class: "btn btn-danger btn-sm", "data-del": c.id, type: "button" }, ["Delete"]),
        ])];
      });
      wrap.appendChild(dataTable(["Country", "ISO", "Actions"], rows));
      U_qsa("[data-edit]", wrap).forEach(function (b) { b.addEventListener("click", function () { var c = MF.streaming.countryById(b.dataset.edit); U_qs("#cy-id").value = c.id; U_qs("#cy-name").value = c.country_name; U_qs("#cy-iso").value = c.iso_code; }); });
      U_qsa("[data-del]", wrap).forEach(function (b) { b.addEventListener("click", function () { MF.admin.deleteCountry(b.dataset.del); MF.ui.toast("Deleted.", "info"); render(); }); });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); try { MF.admin.saveCountry({ id: U_qs("#cy-id").value || null, country_name: U_qs("#cy-name").value, iso_code: U_qs("#cy-iso").value }); MF.ui.toast("Saved.", "success"); U_qs("#cy-id").value = ""; form.reset(); render(); } catch (err) { MF.ui.toast(err.message, "error"); } });
    U_qs("#cy-clear").addEventListener("click", function () { U_qs("#cy-id").value = ""; form.reset(); });
    render();
  }

  /* ============================== Logs ================================= */
  function renderLogs(main) {
    main.appendChild(topbar("Activity Logs", "Administrative and system actions"));
    var logs = MF.admin.logs();
    if (!logs.length) { main.appendChild(MF.ui.emptyState("No activity logged.")); return; }
    var rows = logs.map(function (l) {
      return [MF.util.formatDateTime(l.created_at), MF.ui.badge(l.action_type, "info"), l.target_type, l.target_id, l.actor_id];
    });
    main.appendChild(dataTable(["Time", "Action", "Target type", "Target ID", "Actor"], rows));
  }

  /* ============================== Settings ============================= */
  function renderAdminSettings(main, user) {
    main.appendChild(topbar("Admin Settings", "Role and environment information"));
    main.appendChild(MF.util.el("div", { class: "admin-panel" }, [
      MF.util.el("h2", { text: "Current session" }),
      MF.util.el("p", {}, ["Signed in as ", MF.util.el("strong", { text: user.full_name }), " (" + user.email + ")"]),
      MF.ui.badge("Role: " + user.role, "gold"),
      MF.util.el("p", { class: "muted mt" }, ["Role changes are performed only through a trusted database process and cannot be self-assigned."]),
    ]));
    main.appendChild(MF.util.el("div", { class: "admin-panel" }, [
      MF.util.el("h2", { text: "Environment" }),
      MF.util.el("p", {}, ["Backend mode: ", MF.util.el("code", { text: MF.backend.api.mode() })]),
      MF.util.el("p", { class: "muted" }, ["Set useSupabase=true and add your Supabase URL + anon key in js/config.js to switch to live data. TMDB is called through a Vercel serverless function to keep the key server-side."]),
      MF.backend.api.isMock() ? MF.util.el("button", { class: "btn btn-danger", type: "button", id: "reset-demo" }, ["Reset Demo Data"]) : null,
    ]));
    var rb = U_qs("#reset-demo");
    if (rb) rb.addEventListener("click", function () {
      MF.ui.confirm({ title: "Reset demo data?", message: "All local changes will be replaced by sample data.", danger: true, confirmLabel: "Reset" }).then(function (ok) {
        if (!ok) return; MF.backend.api.resetDemo(); MF.backend.session.clear(); MF.ui.toast("Demo data restored.", "success"); setTimeout(function () { location.href = "index.html"; }, 700);
      });
    });
  }

  /* ------------------------------ aliases ------------------------------ */
  function U_qs(s, r) { return MF.util.qs(s, r); }
  function U_qsa(s, r) { return MF.util.qsa(s, r); }
  function U_clear(n) { return MF.util.clear(n); }
});