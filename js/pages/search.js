/* MovieFlex - Search & filter page controller */
MF.ready(function () {
  MF.boot("search", function () {
    var U = MF.util;
    var main = U.clear(U.qs("#main"));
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

    main.appendChild(U.el("h1", { text: "Browse Movies" }));
    main.appendChild(U.el("p", { class: "muted" }, ["Search the catalogue and refine by any combination of filters."]));

    var layout = U.el("div", { class: "search-layout" });
    layout.appendChild(buildFilters());
    var results = U.el("div", { class: "search-results" });
    layout.appendChild(results);
    main.appendChild(layout);

    function buildFilters() {
      var panel = U.el("aside", { class: "panel" }, [U.el("h3", { text: "Filters" })]);

      var searchForm = U.el("form", { class: "form" });
      var qField = U.el("div", { class: "field" }, [
        U.el("label", { text: "Search", for: "f-q" }),
        U.el("input", { class: "input", id: "f-q", type: "search", placeholder: "Title, actor, director…", value: state.q }),
      ]);
      searchForm.appendChild(qField);

      function selectField(label, id, options, val) {
        var sel = U.el("select", { class: "input", id: id });
        sel.appendChild(U.el("option", { value: "" }, [label]));
        options.forEach(function (o) {
          var opt = U.el("option", { value: o.value }, [o.label]);
          if (String(val) === String(o.value)) opt.selected = true;
          sel.appendChild(opt);
        });
        return U.el("div", { class: "field" }, [U.el("label", { text: label, for: id }), sel]);
      }

      searchForm.appendChild(selectField("Genre", "f-genre", MF.movies.genres().map(function (g) { return { value: g.id, label: g.name }; }), state.genre));
      searchForm.appendChild(selectField("Country", "f-country", MF.movies.countries().map(function (c) { return { value: c.id, label: c.country_name }; }), state.country));
      searchForm.appendChild(selectField("Language", "f-language", MF.movies.languages().map(function (l) { return { value: l.id, label: l.language_name }; }), state.language));
      searchForm.appendChild(selectField("Release Year", "f-year", MF.movies.years().map(function (y) { return { value: y, label: y }; }), state.year));

      var yr = U.el("div", { class: "field" }, [
        U.el("label", { text: "Year range" }),
        U.el("div", { class: "row" }, [
          U.el("input", { class: "input", id: "f-yearFrom", type: "number", placeholder: "From", value: state.yearFrom }),
          U.el("input", { class: "input", id: "f-yearTo", type: "number", placeholder: "To", value: state.yearTo }),
        ]),
      ]);
      searchForm.appendChild(yr);

      var rt = U.el("div", { class: "field" }, [
        U.el("label", { text: "Runtime (minutes)" }),
        U.el("div", { class: "row" }, [
          U.el("input", { class: "input", id: "f-runtimeMin", type: "number", placeholder: "Min", value: state.runtimeMin }),
          U.el("input", { class: "input", id: "f-runtimeMax", type: "number", placeholder: "Max", value: state.runtimeMax }),
        ]),
      ]);
      searchForm.appendChild(rt);

      searchForm.appendChild(selectField("Min Rating", "f-minRating", [
        { value: "9", label: "9+ " }, { value: "8", label: "8+ " }, { value: "7", label: "7+ " },
        { value: "6", label: "6+ " }, { value: "5", label: "5+ " },
      ], state.minRating));

      searchForm.appendChild(selectField("Streaming Provider", "f-provider", MF.streaming.providers().map(function (p) { return { value: p.id, label: p.provider_name }; }), state.provider));
      searchForm.appendChild(selectField("Availability Type", "f-availabilityType", MF.streaming.types.map(function (t) { return { value: t, label: U.titleCase(t) }; }), state.availabilityType));

      var sortSel = U.el("select", { class: "input", id: "f-sort" });
      [["popularity", "Popularity"], ["rating", "CineVault Rating"], ["imdb", "IMDb Rating"], ["tmdb", "TMDB Rating"], ["release", "Release Date"], ["title", "A–Z"], ["recent", "Recently Added"]].forEach(function (o) {
        var opt = U.el("option", { value: o[0] }, [o[1]]);
        if (state.sort === o[0]) opt.selected = true;
        sortSel.appendChild(opt);
      });
      searchForm.appendChild(U.el("div", { class: "field" }, [U.el("label", { text: "Sort by", for: "f-sort" }), sortSel]));

      var actions = U.el("div", { class: "row" }, [
        U.el("button", { class: "btn btn-primary", type: "submit" }, ["Apply"]),
        U.el("button", { class: "btn btn-ghost", type: "button", id: "f-reset" }, ["Reset"]),
      ]);
      searchForm.appendChild(actions);
      panel.appendChild(searchForm);

      searchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        readForm();
        state.page = 1;
        render();
      });
      U.qs("#f-reset", panel).addEventListener("click", function () {
        state.q = state.genre = state.country = state.language = state.year = "";
        state.yearFrom = state.yearTo = state.runtimeMin = state.runtimeMax = "";
        state.minRating = state.provider = state.availabilityType = "";
        state.sort = "popularity";
        state.page = 1;
        buildFiltersRefresh();
      });
      return panel;
    }

    function readForm() {
      state.q = U.qs("#f-q").value.trim();
      state.genre = U.qs("#f-genre").value;
      state.country = U.qs("#f-country").value;
      state.language = U.qs("#f-language").value;
      state.year = U.qs("#f-year").value;
      state.yearFrom = U.qs("#f-yearFrom").value;
      state.yearTo = U.qs("#f-yearTo").value;
      state.runtimeMin = U.qs("#f-runtimeMin").value;
      state.runtimeMax = U.qs("#f-runtimeMax").value;
      state.minRating = U.qs("#f-minRating").value;
      state.provider = U.qs("#f-provider").value;
      state.availabilityType = U.qs("#f-availabilityType").value;
      state.sort = U.qs("#f-sort").value;
    }

    function buildFiltersRefresh() {
      var fresh = buildFilters();
      layout.replaceChild(fresh, layout.firstChild);
    }

    function render() {
      U.clear(results);
      var base = state.q ? MF.movies.search(state.q) : MF.movies.published();
      var list;
      if (hasCriteria()) {
        var filtered = MF.movies.filter(state);
        list = base.filter(function (m) { return filtered.indexOf(m) !== -1; });
      } else {
        list = base;
      }
      list = MF.movies.sort(list, state.sort);

      var head = U.el("div", { class: "between wrap mb" }, [
        U.el("div", {}, [
          U.el("h2", { text: state.q ? 'Results for "' + state.q + '"' : "All Movies", style: "margin:0" }),
          U.el("span", { class: "muted", text: list.length + " title" + (list.length === 1 ? "" : "s") }),
        ]),
      ]);
      results.appendChild(head);

      if (!list.length) {
        results.appendChild(MF.ui.emptyState("No movies match your search. Try removing a filter.", "Clear filters", "#"));
        var es = U.qs(".empty-state .btn", results);
        if (es) es.addEventListener("click", function (e) { e.preventDefault(); location.href = "search.html"; });
        return;
      }

      var start = (state.page - 1) * state.perPage;
      var pageItems = list.slice(start, start + state.perPage);
      results.appendChild(MF.ui.movieGrid(pageItems));

      var pager = MF.ui.pagination(list.length, state.page, state.perPage, function (p) {
        state.page = p;
        render();
        window.scrollTo({ top: 120, behavior: "smooth" });
      });
      if (pager) results.appendChild(pager);
    }

    function hasCriteria() {
      return [state.genre, state.country, state.language, state.year, state.yearFrom, state.yearTo, state.runtimeMin, state.runtimeMax, state.minRating, state.provider, state.availabilityType].some(Boolean);
    }

    render();
  });
});