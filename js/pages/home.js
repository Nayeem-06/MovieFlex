/* MovieFlex - Home page controller (all movies + filters on one page) */
MF.ready(function () {
  MF.boot("home", function () {
    var U = MF.util;
    var main = U_clear(U.qs("#main"));
    var params = new URLSearchParams(location.search);

    var state = {
      q: params.get("q") || "",
      genre: params.get("genre") || "",
      country: params.get("country") || "",
      language: params.get("language") || "",
      year: params.get("year") || "",
      yearFrom: params.get("yearFrom") || "",
      yearTo: params.get("yearTo") || "",
      runtimeMin: params.get("runtimeMin") || "",
      runtimeMax: params.get("runtimeMax") || "",
      minRating: params.get("minRating") || "",
      provider: params.get("provider") || "",
      availabilityType: params.get("availabilityType") || "",
      sort: params.get("sort") || "popularity",
      page: 1,
      perPage: MF.config.itemsPerPage,
    };

    /* --------------------------- Hero slideshow (featured) ------------------------------ */
    var allPub = MF.movies.published();
    var slideMovies = MF.movies.sort(allPub, "popularity").slice(0, 5);
    if (slideMovies.length) main.appendChild(buildSlideshow(slideMovies));

    function buildSlideshow(movies) {
      var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var idx = 0;
      var timer = null;
      var paused = false;
      var slides = [];
      var dots = [];
      var counter = null;
      var playBtn = null;

      var section = U.el("section", {
        class: "hero hero-slideshow",
        "aria-roledescription": "carousel",
        "aria-label": "Featured movies",
      });

      movies.forEach(function (f, i) {
        var agg = MF.movies.aggregate(f.id);
        var slide = U.el(
          "div",
          {
            class: "hero-slide" + (i === 0 ? " active" : ""),
            "aria-roledescription": "slide",
            "aria-label": (i + 1) + " of " + movies.length + ": " + f.title,
            "aria-hidden": i === 0 ? "false" : "true",
          },
          [
            U.el("div", { class: "hero-backdrop" }, [
              U.el("img", { src: f.backdrop_path, alt: "" }),
            ]),
            f.poster_path
              ? U.el("img", {
                  class: "hero-poster",
                  src: f.poster_path,
                  alt: f.title + " poster",
                  loading: i === 0 ? "eager" : "lazy",
                })
              : null,
            U.el("div", { class: "hero-content" }, [
              U.el("div", { class: "chips mb" }, [
                U.el("span", { class: "badge badge-gold", text: i === 0 ? "Featured" : "Trending" }),
                U.el("span", { class: "badge badge-default", text: U.year(f.release_date) || "TBA" }),
              ]),
              U.el(i === 0 ? "h1" : "h2", { class: "hero-title", text: f.title }),
              U.el("div", { class: "hero-meta" }, [
                "★ " + U.rating1(f.imdb_rating != null ? f.imdb_rating : agg.avg) + "  ·  " +
                  U.formatRuntime(f.runtime_minutes) + "  ·  " +
                  MF.movies._genresFor(f.id).map(function (g) { return g.name; }).join(", "),
              ]),
              U.el("p", { class: "muted", text: U.truncate(f.synopsis, 180) }),
              U.el("div", { class: "hero-actions" }, [
                U.el("a", { class: "btn btn-primary btn-lg", href: "movie.html?id=" + f.id }, ["View Details"]),
                f.trailer_url
                  ? U.el("a", { class: "btn btn-ghost btn-lg", href: "movie.html?id=" + f.id + "#trailer" }, ["▶ Watch Trailer"])
                  : null,
              ]),
            ]),
          ],
        );
        slides.push(slide);
        section.appendChild(slide);
      });

      if (movies.length > 1) {
        var prevBtn = U.el("button", { class: "hero-nav-btn", type: "button", "aria-label": "Previous slide" }, ["❮"]);
        var nextBtn = U.el("button", { class: "hero-nav-btn", type: "button", "aria-label": "Next slide" }, ["❯"]);
        playBtn = U.el(
          "button",
          { class: "hero-nav-btn", type: "button", "aria-label": reduceMotion ? "Play slideshow" : "Pause slideshow" },
          [reduceMotion ? "▶" : "❚❚"],
        );
        if (reduceMotion) paused = true;

        var dotsWrap = U.el("div", { class: "hero-dots" });
        movies.forEach(function (f, i) {
          var dot = U.el("button", {
            class: "hero-dot" + (i === 0 ? " active" : ""),
            type: "button",
            "aria-label": "Go to slide " + (i + 1) + ": " + f.title,
          });
          if (i === 0) dot.setAttribute("aria-current", "true");
          dot.addEventListener("click", function () {
            goTo(i);
            restart();
          });
          dots.push(dot);
          dotsWrap.appendChild(dot);
        });

        counter = U.el("span", { class: "hero-counter", "aria-hidden": "true" }, ["1 / " + movies.length]);

        prevBtn.addEventListener("click", function () {
          goTo(idx - 1);
          restart();
        });
        nextBtn.addEventListener("click", function () {
          goTo(idx + 1);
          restart();
        });
        playBtn.addEventListener("click", function () {
          paused = !paused;
          playBtn.textContent = paused ? "▶" : "❚❚";
          playBtn.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
          if (paused) stopTimer();
          else startTimer();
        });

        section.appendChild(
          U.el("div", { class: "hero-controls" }, [prevBtn, nextBtn, dotsWrap, counter, playBtn]),
        );

        section.addEventListener("mouseenter", stopTimer);
        section.addEventListener("mouseleave", function () {
          if (!paused) startTimer();
        });
        section.addEventListener("focusin", stopTimer);
        section.addEventListener("focusout", function (e) {
          if (!paused && !section.contains(e.relatedTarget)) startTimer();
        });
        document.addEventListener("visibilitychange", function () {
          if (document.hidden) stopTimer();
          else if (!paused) startTimer();
        });
        window.addEventListener("pagehide", stopTimer);
      }

      function goTo(n) {
        idx = ((n % movies.length) + movies.length) % movies.length;
        slides.forEach(function (s, i) {
          s.classList.toggle("active", i === idx);
          s.setAttribute("aria-hidden", i === idx ? "false" : "true");
        });
        dots.forEach(function (d, i) {
          d.classList.toggle("active", i === idx);
          if (i === idx) d.setAttribute("aria-current", "true");
          else d.removeAttribute("aria-current");
        });
        if (counter) counter.textContent = idx + 1 + " / " + movies.length;
      }
      function stopTimer() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }
      function startTimer() {
        stopTimer();
        if (!reduceMotion && !paused && movies.length > 1 && !document.hidden) {
          timer = setInterval(function () {
            goTo(idx + 1);
          }, 5000);
        }
      }
      function restart() {
        if (!paused) startTimer();
      }

      startTimer();
      return section;
    }

    /* ------------------------------- Filters + All Movies ----------------------------- */
    var filterPanel = U.el("aside", { class: "panel mb" }, [U.el("h3", { text: "Filter & Search" })]);

    var form = U.el("form", { class: "form" });

    // Search
    form.appendChild(U.el("div", { class: "field" }, [
      U.el("label", { text: "Search title, actor, director, genre…", for: "h-q" }),
      U.el("input", { class: "input", id: "h-q", type: "search", placeholder: "Type to search…", value: state.q }),
    ]));

    // Genre / Country / Language row
    form.appendChild(U.el("div", { class: "row" }, [
      selectField("Genre", "h-genre", MF.movies.genres().map(function (g) { return { value: g.id, label: g.name }; }), state.genre),
      selectField("Country", "h-country", MF.movies.countries().map(function (c) { return { value: c.id, label: c.country_name }; }), state.country),
      selectField("Language", "h-language", MF.movies.languages().map(function (l) { return { value: l.id, label: l.language_name }; }), state.language),
    ]));

    // Year range / runtime row
    form.appendChild(U.el("div", { class: "row" }, [
      yearRangeField(),
      U.el("div", { class: "field", style: "flex:1" }, [
        U.el("label", { text: "Runtime (minutes)", for: "h-runtimeMin" }),
        U.el("div", { class: "row" }, [
          U.el("input", { class: "input", id: "h-runtimeMin", type: "number", placeholder: "Min", value: state.runtimeMin }),
          U.el("input", { class: "input", id: "h-runtimeMax", type: "number", placeholder: "Max", value: state.runtimeMax }),
        ]),
      ]),
    ]));

    // Rating / provider / sort row
    form.appendChild(U.el("div", { class: "row" }, [
      selectField("Min Rating", "h-minRating", [
        { value: "9", label: "9+" }, { value: "8", label: "8+" }, { value: "7", label: "7+" },
        { value: "6", label: "6+" }, { value: "5", label: "5+" },
      ], state.minRating),
      selectField("Streaming Provider", "h-provider", MF.streaming.providers().map(function (p) { return { value: p.id, label: p.provider_name }; }), state.provider),
      selectField("Sort by", "h-sort", [
        ["popularity", "Popularity"], ["rating", "CineVault Rating"], ["imdb", "IMDb Rating"],
        ["tmdb", "TMDB Rating"], ["release", "Release Date"], ["title", "A–Z"], ["recent", "Recently Added"],
      ].map(function (o) { return { value: o[0], label: o[1] }; }), state.sort),
    ]));

    form.appendChild(U.el("div", { class: "row mt" }, [
      U.el("button", { class: "btn btn-primary", type: "submit" }, ["Apply Filters"]),
      U.el("button", { class: "btn btn-ghost", type: "button", id: "h-reset" }, ["Reset"]),
    ]));

    filterPanel.appendChild(form);
    main.appendChild(filterPanel);

    /* ------------------------------- Results area ------------------------------- */
    var resultsWrap = U.el("div", {});
    var resultsHead = U.el("div", { class: "between wrap mb" }, [
      U.el("div", {}, [
        U.el("h2", { text: "All Movies", style: "margin:0" }),
        U.el("span", { class: "muted", id: "h-count", text: allPub.length + " movies" }),
      ]),
    ]);
    main.appendChild(resultsHead);
    main.appendChild(resultsWrap);

    function render() {
      U_clear(resultsWrap);

      var base = state.q ? MF.movies.search(state.q) : allPub;
      var list;
      if (hasCriteria()) {
        var filtered = MF.movies.filter(state);
        list = base.filter(function (m) { return filtered.indexOf(m) !== -1; });
      } else {
        list = base;
      }
      list = MF.movies.sort(list, state.sort);

      var countEl = U.qs("#h-count");
      if (countEl) countEl.textContent = list.length + " movie" + (list.length === 1 ? "" : "s");

      if (!list.length) {
        resultsWrap.appendChild(MF.ui.emptyState("No movies match your filters.", "Reset filters", "#"));
        var btn = U.qs(".empty-state .btn", resultsWrap);
        if (btn) btn.addEventListener("click", function (e) { e.preventDefault(); resetState(); render(); });
        return;
      }

      var start = (state.page - 1) * state.perPage;
      var pageItems = list.slice(start, start + state.perPage);
      resultsWrap.appendChild(MF.ui.movieGrid(pageItems));

      var pager = MF.ui.pagination(list.length, state.page, state.perPage, function (p) {
        state.page = p;
        render();
        window.scrollTo({ top: 200, behavior: "smooth" });
      });
      if (pager) resultsWrap.appendChild(pager);
    }

    function readForm() {
      state.q = U.qs("#h-q", filterPanel).value.trim();
      state.genre = U.qs("#h-genre", filterPanel).value;
      state.country = U.qs("#h-country", filterPanel).value;
      state.language = U.qs("#h-language", filterPanel).value;
      state.year = U.qs("#h-year", filterPanel).value;
      state.yearFrom = U.qs("#h-yearFrom", filterPanel).value;
      state.yearTo = U.qs("#h-yearTo", filterPanel).value;
      state.runtimeMin = U.qs("#h-runtimeMin", filterPanel).value;
      state.runtimeMax = U.qs("#h-runtimeMax", filterPanel).value;
      state.minRating = U.qs("#h-minRating", filterPanel).value;
      state.provider = U.qs("#h-provider", filterPanel).value;
      state.sort = U.qs("#h-sort", filterPanel).value;
    }

    function resetState() {
      state.q = state.genre = state.country = state.language = state.year = "";
      state.yearFrom = state.yearTo = state.runtimeMin = state.runtimeMax = "";
      state.minRating = state.provider = "";
      state.sort = "popularity";
      state.page = 1;
      buildFormRefresh();
    }

    function buildFormRefresh() {
      var fresh = buildFiltersPanel();
      filterPanel.parentNode.replaceChild(fresh, filterPanel);
      filterPanel = fresh;
    }

    function yearRangeField() {
      var yrs = MF.movies.years();
      var fromSel = U.el("select", { class: "input", id: "h-yearFrom" });
      fromSel.appendChild(U.el("option", { value: "" }, ["From"]));
      yrs.forEach(function (y) {
        var o = U.el("option", { value: y }, [y]);
        if (String(state.yearFrom) === y) o.selected = true;
        fromSel.appendChild(o);
      });
      var toSel = U.el("select", { class: "input", id: "h-yearTo" });
      toSel.appendChild(U.el("option", { value: "" }, ["To"]));
      yrs.forEach(function (y) {
        var o = U.el("option", { value: y }, [y]);
        if (String(state.yearTo) === y) o.selected = true;
        toSel.appendChild(o);
      });
      return U.el("div", { class: "field", style: "flex:1" }, [
        U.el("label", { text: "Release year", for: "h-yearRange" }),
        U.el("div", { class: "row" }, [fromSel, toSel]),
      ]);
    }

    function selectField(label, id, options, val) {
      var sel = U.el("select", { class: "input", id: id });
      sel.appendChild(U.el("option", { value: "" }, [label]));
      (options || []).forEach(function (o) {
        var opt = U.el("option", { value: o.value }, [o.label]);
        if (String(val) === String(o.value)) opt.selected = true;
        sel.appendChild(opt);
      });
      return U.el("div", { class: "field" }, [U.el("label", { text: label, for: id }), sel]);
    }

    function buildFiltersPanel() {
      var panel = U.el("aside", { class: "panel mb" }, [U.el("h3", { text: "Filter & Search" })]);
      var form = U.el("form", { class: "form" });

      form.appendChild(U.el("div", { class: "field" }, [
        U.el("label", { text: "Search title, actor, director, genre…", for: "h-q" }),
        U.el("input", { class: "input", id: "h-q", type: "search", placeholder: "Type to search…", value: state.q }),
      ]));

      form.appendChild(U.el("div", { class: "row" }, [
        selectField("Genre", "h-genre", MF.movies.genres().map(function (g) { return { value: g.id, label: g.name }; }), state.genre),
        selectField("Country", "h-country", MF.movies.countries().map(function (c) { return { value: c.id, label: c.country_name }; }), state.country),
        selectField("Language", "h-language", MF.movies.languages().map(function (l) { return { value: l.id, label: l.language_name }; }), state.language),
      ]));

      form.appendChild(U.el("div", { class: "row" }, [
        yearRangeField(),
        U.el("div", { class: "field", style: "flex:1" }, [
          U.el("label", { text: "Runtime (minutes)", for: "h-runtimeMin" }),
          U.el("div", { class: "row" }, [
            U.el("input", { class: "input", id: "h-runtimeMin", type: "number", placeholder: "Min", value: state.runtimeMin }),
            U.el("input", { class: "input", id: "h-runtimeMax", type: "number", placeholder: "Max", value: state.runtimeMax }),
          ]),
        ]),
      ]));

      form.appendChild(U.el("div", { class: "row" }, [
        selectField("Min Rating", "h-minRating", [
          { value: "9", label: "9+" }, { value: "8", label: "8+" }, { value: "7", label: "7+" },
          { value: "6", label: "6+" }, { value: "5", label: "5+" },
        ], state.minRating),
        selectField("Streaming Provider", "h-provider", MF.streaming.providers().map(function (p) { return { value: p.id, label: p.provider_name }; }), state.provider),
        selectField("Sort by", "h-sort", [
          ["popularity", "Popularity"], ["rating", "CineVault Rating"], ["imdb", "IMDb Rating"],
          ["tmdb", "TMDB Rating"], ["release", "Release Date"], ["title", "A–Z"], ["recent", "Recently Added"],
        ].map(function (o) { return { value: o[0], label: o[1] }; }), state.sort),
      ]));

      form.appendChild(U.el("div", { class: "row mt" }, [
        U.el("button", { class: "btn btn-primary", type: "submit" }, ["Apply Filters"]),
        U.el("button", { class: "btn btn-ghost", type: "button", id: "h-reset" }, ["Reset"]),
      ]));

      panel.appendChild(form);
      return panel;
    }

    function hasCriteria() {
      return [state.genre, state.country, state.language, state.year, state.yearFrom, state.yearTo, state.runtimeMin, state.runtimeMax, state.minRating, state.provider].some(Boolean);
    }

    /* wire events after DOM insertion */
    setTimeout(function () {
      U.qs("#h-reset", filterPanel).addEventListener("click", function () {
        resetState();
        render();
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        readForm();
        state.page = 1;
        render();
      });
    }, 0);

    render();

    /* ------------------------ Streaming discovery (kept) --------------------- */
    var disc = U.el("section", { class: "section panel mt" }, [
      U.el("h2", { text: "Find Where to Watch" }),
      U.el("p", { class: "muted" }, [
        "Select your country to see legal streaming availability for every movie.",
      ]),
      buildCountryInline(),
    ]);
    main.appendChild(disc);

    if (MF.backend.api.isMock()) {
      main.appendChild(
        U.el("p", { class: "dim text-center", style: "font-size:0.8rem;margin-top:20px" }, [
          "Local demo mode — all 100 movies loaded from your CSV file.",
        ])
      );
    }
  });

  function buildCountryInline() {
    var U = MF.util;
    var wrap = U.el("div", { class: "row wrap" });
    var sel = U.el("select", { class: "input", style: "max-width:260px" });
    MF.streaming.countries().forEach(function (c) {
      sel.appendChild(U.el("option", { value: c.id }, [c.country_name]));
    });
    sel.value = MF.ui.currentCountry();
    sel.addEventListener("change", function () {
      if (MF.auth.currentUser()) MF.auth.setPreferredCountry(sel.value);
      else MF.ui.setGuestCountry(sel.value);
      MF.ui.toast("Country set to " + MF.streaming.countryById(sel.value).country_name, "success");
    });
    wrap.appendChild(sel);
    return wrap;
  }

  function U_clear(node) {
    return MF.util.clear(node);
  }
});
