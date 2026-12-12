/* MovieFlex - Movie comparison controller */
MF.ready(function () {
  MF.boot("compare", function () {
    var U = MF.util;
    var main = U.clear(U.qs("#main"));
    var params = new URLSearchParams(location.search);
    main.appendChild(U.el("h1", { text: "Compare Movies" }));
    main.appendChild(U.el("p", { class: "muted" }, ["Select two movies to compare their details side by side."]));

    var movies = MF.movies.sort(MF.movies.published(), "title");

    var controls = U.el("div", { class: "row mb" });
    var selA = movieSelect("a", params.get("a"));
    var selB = movieSelect("b", params.get("b"));
    controls.appendChild(U.el("div", { class: "field", style: "flex:1" }, [U.el("label", { text: "First movie", for: "sel-a" }), selA]));
    controls.appendChild(U.el("div", { class: "field", style: "flex:1" }, [U.el("label", { text: "Second movie", for: "sel-b" }), selB]));
    main.appendChild(controls);

    var out = U.el("div", {});
    main.appendChild(out);

    function render() {
      U.clear(out);
      var a = MF.movies.get(selA.value);
      var b = MF.movies.get(selB.value);
      if (!a || !b) {
        out.appendChild(MF.ui.emptyState("Pick two movies to see a comparison."));
        return;
      }
      if (a.id === b.id) {
        out.appendChild(MF.ui.emptyState("Choose two different movies."));
        return;
      }
      var rows = [
        ["Poster", posterCell(a), posterCell(b)],
        ["Release year", U.year(a.release_date) || "—", U.year(b.release_date) || "—"],
        ["Runtime", U.formatRuntime(a.runtime_minutes), U.formatRuntime(b.runtime_minutes)],
        ["Genres", genreCell(a), genreCell(b)],
        ["Country", countryCell(a), countryCell(b)],
        ["Language", languageCell(a), languageCell(b)],
        ["IMDb rating", ratingCell(a.imdb_rating), ratingCell(b.imdb_rating)],
        ["TMDB rating", ratingCell(a.tmdb_rating), ratingCell(b.tmdb_rating)],
        ["CineVault rating", cineCell(a), cineCell(b)],
        ["Streaming platforms", platformCell(a), platformCell(b)],
      ];
      var table = U.el("table", { class: "data" }, [
        U.el("thead", {}, [U.el("tr", {}, [U.el("th", { text: "Field" }), U.el("th", { text: a.title }), U.el("th", { text: b.title })])]),
        U.el("tbody", {}, rows.map(function (r) {
          return U.el("tr", {}, [U.el("td", { style: "font-weight:600", text: r[0] }), U.el("td", {}, [r[1]]), U.el("td", {}, [r[2]])]);
        })),
      ]);
      out.appendChild(U.el("div", { class: "table-wrap" }, [table]));
    }

    selA.addEventListener("change", render);
    selB.addEventListener("change", render);
    render();

    function movieSelect(which, selected) {
      var s = U.el("select", { class: "input", id: "sel-" + which });
      s.appendChild(U.el("option", { value: "" }, ["Select a movie…"]));
      movies.forEach(function (m) {
        var o = U.el("option", { value: m.id }, [m.title + " (" + (U.year(m.release_date) || "TBA") + ")"]);
        if (selected === m.id) o.selected = true;
        s.appendChild(o);
      });
      return s;
    }
    function posterCell(m) {
      return U.el("img", { src: m.poster_path, alt: m.title, style: "width:90px;border-radius:8px" });
    }
    function genreCell(m) { return U.el("span", { text: MF.movies._genresFor(m.id).map(function (g) { return g.name; }).join(", ") || "—" }); }
    function countryCell(m) { return U.el("span", { text: MF.movies._countriesFor(m.id).map(function (c) { return c.country_name; }).join(", ") || "—" }); }
    function languageCell(m) { return U.el("span", { text: MF.movies._languagesFor(m.id).map(function (l) { return l.language_name; }).join(", ") || "—" }); }
    function ratingCell(v) { return U.el("span", { class: v != null ? "badge badge-gold" : "", text: v != null ? U.rating1(v) + " / 10" : "—" }); }
    function cineCell(m) { var a = MF.movies.aggregate(m.id); return U.el("span", { text: a.avg != null ? a.avg + " / 10 (" + a.count + ")" : "No ratings" }); }
    function platformCell(m) {
      var av = MF.streaming.allForMovie(m.id);
      if (!av.length) return U.el("span", { class: "muted", text: "Information unavailable" });
      var wrap = U.el("div", { class: "chips" });
      av.forEach(function (a) {
        var p = MF.streaming.providerById(a.provider_id);
        wrap.appendChild(MF.ui.badge(p ? p.provider_name : "?", "info"));
      });
      return wrap;
    }
  });
});