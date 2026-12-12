/* MovieFlex - Movie Night Matcher controller (rule-based, no AI) */
MF.ready(function () {
  MF.boot("matcher", function () {
    var U = MF.util;
    var main = U.clear(U.qs("#main"));
    main.appendChild(U.el("h1", { text: "Movie Night Matcher" }));
    main.appendChild(U.el("p", { class: "muted" }, ["Pick your mood and constraints — we'll return matching movies using transparent rules (no AI)."]));

    var selectedGenres = [];

    var panel = U.el("div", { class: "panel mb" });
    var form = U.el("form", { class: "form" });

    // genres multi-select chips
    var genreWrap = U.el("div", { class: "field" }, [U.el("label", { text: "Preferred genres (pick any)" })]);
    var chips = U.el("div", { class: "chips" });
    MF.movies.genres().forEach(function (g) {
      var chip = U.el("button", { class: "chip", type: "button", "data-id": g.id }, [g.name]);
      chip.addEventListener("click", function () {
        var idx = selectedGenres.indexOf(g.id);
        if (idx === -1) { selectedGenres.push(g.id); chip.classList.add("active"); }
        else { selectedGenres.splice(idx, 1); chip.classList.remove("active"); }
      });
      chips.appendChild(chip);
    });
    genreWrap.appendChild(chips);
    form.appendChild(genreWrap);

    var row1 = U.el("div", { class: "row" });
    row1.appendChild(selectField("Release period", "period", [
      { value: "", label: "Any time" },
      { value: "2020-2026", label: "2020 – now" },
      { value: "2010-2019", label: "2010s" },
      { value: "2000-2009", label: "2000s" },
      { value: "1990-1999", label: "1990s" },
      { value: "classic", label: "Classics (pre-1990)" },
    ]));
    row1.appendChild(selectField("Country", "country", MF.movies.countries().map(function (c) { return { value: c.id, label: c.country_name }; })));
    row1.appendChild(selectField("Language", "language", MF.movies.languages().map(function (l) { return { value: l.id, label: l.language_name }; })));
    form.appendChild(row1);

    var row2 = U.el("div", { class: "row" });
    row2.appendChild(selectField("Minimum rating", "minRating", [
      { value: "", label: "Any" }, { value: "9", label: "9+" }, { value: "8", label: "8+" },
      { value: "7", label: "7+" }, { value: "6", label: "6+" },
    ]));
    var maxRuntime = U.el("div", { class: "field" }, [
      U.el("label", { text: "Maximum runtime (minutes)", for: "runtimeMax" }),
      U.el("input", { class: "input", id: "runtimeMax", type: "number", placeholder: "e.g. 150" }),
    ]);
    row2.appendChild(maxRuntime);
    row2.appendChild(selectField("Streaming provider", "provider", MF.streaming.providers().map(function (p) { return { value: p.id, label: p.provider_name }; })));
    row2.appendChild(selectField("Available in country", "availCountry", MF.streaming.countries().map(function (c) { return { value: c.id, label: c.country_name }; }), MF.ui.currentCountry()));
    form.appendChild(row2);

    form.appendChild(U.el("div", { class: "row" }, [
      U.el("button", { class: "btn btn-primary", type: "submit" }, ["Find Matches"]),
      U.el("button", { class: "btn btn-ghost", type: "button", id: "m-reset" }, ["Reset"]),
    ]));
    panel.appendChild(form);
    main.appendChild(panel);

    var results = U.el("div", {});
    main.appendChild(results);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      run();
    });
    U.qs("#m-reset", panel).addEventListener("click", function () {
      selectedGenres = [];
      U.qsa(".chip", chips).forEach(function (c) { c.classList.remove("active"); });
      form.reset();
      U.clear(results);
    });

    function run() {
      U.clear(results);
      var period = U.qs("#period", form).value;
      var crit = {
        country: U.qs("#country", form).value,
        language: U.qs("#language", form).value,
        minRating: U.qs("#minRating", form).value,
        runtimeMax: U.qs("#runtimeMax", form).value || "",
        provider: U.qs("#provider", form).value,
      };
      var list = MF.movies.published();

      if (selectedGenres.length) {
        list = list.filter(function (m) {
          var g = MF.movies._genresFor(m.id).map(function (x) { return x.id; });
          return selectedGenres.some(function (sg) { return g.indexOf(sg) !== -1; });
        });
      }
      if (crit.country) list = list.filter(function (m) { return MF.movies._countriesFor(m.id).some(function (c) { return c.id === crit.country; }); });
      if (crit.language) list = list.filter(function (m) { return MF.movies._languagesFor(m.id).some(function (l) { return l.id === crit.language; }); });
      if (crit.minRating) list = list.filter(function (m) {
        var best = Math.max(m.imdb_rating || 0, m.tmdb_rating || 0, MF.movies.aggregate(m.id).avg || 0);
        return best >= Number(crit.minRating);
      });
      if (crit.runtimeMax) list = list.filter(function (m) { return m.runtime_minutes && m.runtime_minutes <= Number(crit.runtimeMax); });
      if (period) list = list.filter(function (m) {
        var y = m.release_year || 0;
        if (period === "classic") return y < 1990;
        var parts = period.split("-");
        return y >= Number(parts[0]) && y <= Number(parts[1]);
      });
      var availCountry = U.qs("#availCountry", form).value;
      if (crit.provider || availCountry) {
        list = list.filter(function (m) {
          return MF.streaming.allForMovie(m.id).some(function (a) {
            if (crit.provider && a.provider_id !== crit.provider) return false;
            if (availCountry && a.country_id !== availCountry) return false;
            return true;
          });
        });
      }
      list = MF.movies.sort(list, "popularity");

      results.appendChild(U.el("div", { class: "between wrap mb" }, [
        U.el("h2", { text: "Matches", style: "margin:0" }),
        U.el("span", { class: "muted", text: list.length + " found" }),
      ]));
      if (!list.length) {
        results.appendChild(MF.ui.emptyState("No matches. Try relaxing a filter."));
        return;
      }
      results.appendChild(MF.ui.movieGrid(list.slice(0, 24)));
    }

    function selectField(label, id, options, val) {
      var sel = U.el("select", { class: "input", id: id });
      sel.appendChild(U.el("option", { value: "" }, [label]));
      options.forEach(function (o) {
        var opt = U.el("option", { value: o.value }, [o.label]);
        if (val != null && String(val) === String(o.value)) opt.selected = true;
        sel.appendChild(opt);
      });
      return U.el("div", { class: "field" }, [U.el("label", { text: label, for: id }), sel]);
    }
  });
});