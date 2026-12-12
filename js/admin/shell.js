/* =========================================================================
   MovieFlex - Admin shell (guard + sidebar layout)
   Exposes MF.adminShell(activePage) -> { main, user }
   ========================================================================= */
window.MF = window.MF || {};

MF.adminShell = function (activePage) {
  var U = MF.util;
  var user = MF.auth.requireAdmin();
  if (!user) return null;

  var layout = U.el("div", { class: "admin-layout" });

  var side = U.el("aside", { class: "admin-sidebar" }, [
    U.el("a", { class: "brand", href: "../index.html" }, [
      U.el("span", { class: "brand-mark", text: "M" }),
      U.el("span", { class: "brand-name", text: "Admin" }),
    ]),
  ]);
  function link(href, label, page, icon) {
    var a = U.el("a", { class: "admin-side-link" + (page === activePage ? " active" : ""), href: href }, [
      U.el("span", { text: icon }),
      U.el("span", { text: label }),
    ]);
    return a;
  }
  side.appendChild(link("index.html", "Dashboard", "dashboard", "▤"));
  side.appendChild(link("movies.html", "Movies", "movies", "🎬"));
  side.appendChild(link("add-movie.html", "Add Movie", "add-movie", "➕"));
  side.appendChild(U.el("div", { class: "admin-side-sep" }));
  side.appendChild(link("import.html", "Import", "import", "📥"));
  side.appendChild(link("providers.html", "Providers", "providers", "📺"));
  side.appendChild(link("availability.html", "Availability", "availability", "🌐"));
  side.appendChild(link("genres.html", "Genres", "genres", "🏷"));
  side.appendChild(link("countries.html", "Countries", "countries", "🗺"));
  side.appendChild(U.el("div", { class: "admin-side-sep" }));
  side.appendChild(link("users.html", "Users", "users", "👥"));
  side.appendChild(link("reviews.html", "Moderation", "reviews", "🛡"));
  side.appendChild(link("logs.html", "Activity Logs", "logs", "📜"));
  side.appendChild(link("settings.html", "Settings", "settings", "⚙"));
  side.appendChild(U.el("div", { class: "admin-side-sep" }));
  side.appendChild(U.el("a", { class: "admin-side-link", href: "../index.html" }, [U.el("span", { text: "↩" }), U.el("span", { text: "View Site" })]));

  var main = U.el("div", { class: "admin-main" });
  layout.appendChild(side);
  layout.appendChild(main);

  var host = U.qs("#admin-root") || document.body;
  U.clear(host);
  host.appendChild(layout);
  return { main: main, user: user };
};