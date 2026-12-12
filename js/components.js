/* =========================================================================
   MovieFlex - Reusable UI components + app bootstrap
   Exposes MF.ui.* and MF.boot(pageName, initFn)
   ========================================================================= */
window.MF = window.MF || {};

MF.ui = (function () {
  "use strict";
  var U = MF.util;

  /* ------------------------------- Toast --------------------------------- */
  var toastHost = null;
  function toast(message, type) {
    if (!toastHost) {
      toastHost = U.el("div", { class: "toast-host", id: "toast-host" });
      document.body.appendChild(toastHost);
    }
    var t = U.el("div", { class: "toast toast-" + (type || "info") }, [
      U.el("span", { class: "toast-msg", text: message }),
    ]);
    toastHost.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () {
      t.classList.remove("show");
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
    }, 3200);
  }

  /* ------------------------------ Country -------------------------------- */
  function guestCountry() {
    try {
      return localStorage.getItem("movieflex_country") || MF.config.defaultCountryId;
    } catch (e) {
      return MF.config.defaultCountryId;
    }
  }
  function setGuestCountry(id) {
    try { localStorage.setItem("movieflex_country", id); } catch (e) {}
  }
  function currentCountry() {
    var u = MF.auth.currentUser();
    if (u && u.preferred_country_id) return u.preferred_country_id;
    return guestCountry();
  }

  /* -------------------------------- Nav ---------------------------------- */
  function navLink(href, label, page, active) {
    var a = U.el("a", { class: "nav-link" + (page === active ? " active" : ""), href: href }, [label]);
    return a;
  }
  function buildNav(active) {
    var header = U.el("header", { class: "site-header" });
    var inner = U.el("div", { class: "nav-inner container" });

    var brand = U.el("a", { class: "brand", href: "index.html" }, [
      U.el("span", { class: "brand-mark", text: "M" }),
      U.el("span", { class: "brand-name", text: "MovieFlex" }),
    ]);

    var links = U.el("nav", { class: "nav-links", id: "nav-links" }, [
      navLink("index.html", "Home", "home", active),
      navLink("search.html", "Browse", "search", active),
      navLink("matcher.html", "Matcher", "matcher", active),
      navLink("compare.html", "Compare", "compare", active),
    ]);

    var actions = U.el("div", { class: "nav-actions" });
    var user = MF.auth.currentUser();
    if (user) {
      var watch = navLink("watchlist.html", "Watchlist", "watchlist", active);
      var menu = U.el("div", { class: "nav-user" }, [
        U.el("button", { class: "btn btn-ghost btn-sm", type: "button", id: "user-menu-btn" }, [
          U.el("span", { class: "avatar avatar-xs", text: (user.full_name || "?").charAt(0).toUpperCase() }),
          U.el("span", { class: "user-name", text: user.username }),
          U.el("span", { class: "caret", text: "▾" }),
        ]),
      ]);
      var dropdown = U.el("div", { class: "dropdown", id: "user-dropdown" }, [
        U.el("a", { href: "profile.html", class: "dropdown-item" }, ["Profile"]),
        U.el("a", { href: "watchlist.html", class: "dropdown-item" }, ["Watchlist"]),
        U.el("a", { href: "watched.html", class: "dropdown-item" }, ["Watched"]),
        U.el("a", { href: "reviews.html", class: "dropdown-item" }, ["My Reviews"]),
        U.el("a", { href: "ratings.html", class: "dropdown-item" }, ["My Ratings"]),
        U.el("a", { href: "settings.html", class: "dropdown-item" }, ["Settings"]),
      ]);
      if (user.role === "ADMIN") {
        dropdown.appendChild(U.el("a", { href: "admin/index.html", class: "dropdown-item dropdown-admin" }, ["Admin Dashboard"]));
      }
      dropdown.appendChild(U.el("button", { class: "dropdown-item danger", type: "button", id: "logout-btn" }, ["Log Out"]));
      menu.appendChild(dropdown);
      actions.appendChild(watch);
      actions.appendChild(menu);
    } else {
      actions.appendChild(navLink("login.html", "Log In", "login", active));
      actions.appendChild(
        U.el("a", { class: "btn btn-primary btn-sm", href: "register.html" }, ["Sign Up"])
      );
    }

    var toggle = U.el("button", { class: "nav-toggle", type: "button", id: "nav-toggle", "aria-label": "Toggle menu" }, ["☰"]);

    inner.appendChild(brand);
    inner.appendChild(links);
    inner.appendChild(actions);
    inner.appendChild(toggle);
    header.appendChild(inner);

    // wire interactions after insertion
    header._wire = function () {
      var t = U.qs("#nav-toggle", header);
      var l = U.qs("#nav-links", header);
      if (t) t.addEventListener("click", function () { l.classList.toggle("open"); });
      var um = U.qs("#user-menu-btn", header);
      var dd = U.qs("#user-dropdown", header);
      if (um && dd) {
        um.addEventListener("click", function (e) {
          e.stopPropagation();
          dd.classList.toggle("open");
        });
        document.addEventListener("click", function () { dd.classList.remove("open"); });
      }
      var lo = U.qs("#logout-btn", header);
      if (lo)
        lo.addEventListener("click", function () {
          MF.auth.logout();
          toast("Logged out.", "success");
          setTimeout(function () { window.location.href = "index.html"; }, 400);
        });
    };
    return header;
  }

  /* ------------------------------- Footer -------------------------------- */
  function buildFooter() {
    var f = U.el("footer", { class: "site-footer" });
    var inner = U.el("div", { class: "container footer-inner" }, [
      U.el("div", { class: "footer-brand" }, [
        U.el("span", { class: "brand-mark", text: "M" }),
        U.el("span", { text: MF.config.appName }),
        U.el("p", { class: "muted", text: MF.config.tagline }),
      ]),
      U.el("nav", { class: "footer-links" }, [
        U.el("a", { href: "about.html" }, ["About"]),
        U.el("a", { href: "contact.html" }, ["Contact"]),
        U.el("a", { href: "privacy.html" }, ["Privacy"]),
        U.el("a", { href: "terms.html" }, ["Terms"]),
      ]),
    ]);
    inner.appendChild(
      U.el("p", { class: "footer-note muted" }, [
        "MovieFlex is a movie discovery platform. It does not host or stream copyrighted films. All trailers are official embeds; streaming links lead to legitimate external providers.",
      ])
    );
    f.appendChild(inner);
    return f;
  }

  /* ---------------------------- Mount shell ------------------------------ */
  function mountShell(active) {
    var nav = buildNav(active);
    var footer = buildFooter();
    var headerSlot = U.qs("#site-nav");
    var footerSlot = U.qs("#site-footer");
    if (headerSlot) { headerSlot.innerHTML = ""; headerSlot.appendChild(nav); }
    else document.body.insertBefore(nav, document.body.firstChild);
    if (footerSlot) { footerSlot.innerHTML = ""; footerSlot.appendChild(footer); }
    else document.body.appendChild(footer);
    if (nav._wire) nav._wire();
  }

  /* ----------------------------- Movie card ------------------------------ */
  function movieCard(movie, opts) {
    opts = opts || {};
    var agg = MF.movies.aggregate(movie.id);
    var card = U.el("article", { class: "movie-card" });
    var link = U.el("a", { class: "movie-card-link", href: "movie.html?id=" + encodeURIComponent(movie.id) });
    var posterWrap = U.el("div", { class: "movie-poster" }, [
      U.el("img", { src: movie.poster_path, alt: movie.title + " poster", loading: "lazy" }),
      U.el("span", { class: "rating-badge", text: U.rating1(movie.imdb_rating != null ? movie.imdb_rating : agg.avg) }),
    ]);
    link.appendChild(posterWrap);
    link.appendChild(U.el("h3", { class: "movie-title", text: movie.title }));
    link.appendChild(
      U.el("p", { class: "movie-meta", text: (U.year(movie.release_date) || "TBA") + " · " + U.formatRuntime(movie.runtime_minutes) })
    );
    card.appendChild(link);
    return card;
  }
  function movieGrid(movies) {
    var g = U.el("div", { class: "movie-grid" });
    movies.forEach(function (m) { g.appendChild(movieCard(m)); });
    return g;
  }

  /* ---------------------------- Rating stars ----------------------------- */
  // Interactive 1–10 star row. onChange(value) fires on click.
  function ratingStars(value, onChange, opts) {
    opts = opts || {};
    var wrap = U.el("div", { class: "stars" + (opts.readOnly ? " readonly" : "") });
    var current = value || 0;
    function render(v) {
      U.clear(wrap);
      for (var i = 1; i <= 10; i++) {
        (function (n) {
          var s = U.el("span", { class: "star" + (n <= v ? " filled" : ""), text: "★" });
          if (!opts.readOnly) {
            s.addEventListener("mouseenter", function () { render(n); });
            s.addEventListener("click", function () { if (onChange) onChange(n); });
          }
          wrap.appendChild(s);
        })(i);
      }
      if (!opts.readOnly) {
        wrap.onmouseleave = function () { render(current); };
      }
    }
    render(current);
    wrap._set = function (v) { current = v; render(v); };
    return wrap;
  }

  /* ----------------------------- Empty/Load ------------------------------ */
  function emptyState(message, actionLabel, actionHref) {
    var box = U.el("div", { class: "empty-state" }, [
      U.el("div", { class: "empty-icon", text: "🍿" }),
      U.el("p", { text: message || "Nothing here yet." }),
    ]);
    if (actionLabel && actionHref) {
      box.appendChild(U.el("a", { class: "btn btn-primary btn-sm", href: actionHref }, [actionLabel]));
    }
    return box;
  }
  function spinner(label) {
    return U.el("div", { class: "loading" }, [
      U.el("span", { class: "spinner" }),
      U.el("span", { text: label || "Loading…" }),
    ]);
  }
  function sectionHeader(title, subtitle, href, linkLabel) {
    var h = U.el("div", { class: "section-head" }, [
      U.el("div", {}, [
        U.el("h2", { text: title }),
        subtitle ? U.el("p", { class: "muted", text: subtitle }) : null,
      ]),
      href ? U.el("a", { class: "section-link", href: href }, [linkLabel || "View all →"]) : null,
    ]);
    return h;
  }

  /* ------------------------------- Modal --------------------------------- */
  function confirm(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var overlay = U.el("div", { class: "modal-overlay" });
      var modal = U.el("div", { class: "modal" }, [
        U.el("h3", { text: opts.title || "Are you sure?" }),
        U.el("p", { class: "muted", text: opts.message || "" }),
        U.el("div", { class: "modal-actions" }, [
          U.el("button", { class: "btn btn-ghost", type: "button" }, ["Cancel"]),
          U.el("button", { class: "btn " + (opts.danger ? "btn-danger" : "btn-primary"), type: "button" }, [opts.confirmLabel || "Confirm"]),
        ]),
      ]);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
      requestAnimationFrame(function () { overlay.classList.add("show"); });
      var btns = modal.querySelectorAll(".modal-actions button");
      function close(val) {
        overlay.classList.remove("show");
        setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 200);
        resolve(val);
      }
      btns[0].addEventListener("click", function () { close(false); });
      btns[1].addEventListener("click", function () { close(true); });
      overlay.addEventListener("click", function (e) { if (e.target === overlay) close(false); });
    });
  }

  /* ----------------------------- Pagination ------------------------------ */
  function pagination(total, page, perPage, onGo) {
    var pages = Math.max(1, Math.ceil(total / perPage));
    if (pages <= 1) return null;
    var wrap = U.el("div", { class: "pagination" });
    function btn(label, p, disabled, active) {
      var b = U.el("button", {
        class: "page-btn" + (active ? " active" : ""),
        type: "button",
        disabled: disabled || null,
      }, [label]);
      if (!disabled) b.addEventListener("click", function () { onGo(p); });
      return b;
    }
    wrap.appendChild(btn("‹", page - 1, page <= 1, false));
    var start = Math.max(1, page - 2);
    var end = Math.min(pages, start + 4);
    for (var i = start; i <= end; i++) wrap.appendChild(btn(String(i), i, false, i === page));
    wrap.appendChild(btn("›", page + 1, page >= pages, false));
    return wrap;
  }

  /* ------------------------------ Badges --------------------------------- */
  function badge(text, kind) {
    return U.el("span", { class: "badge badge-" + (kind || "default"), text: text });
  }

  return {
    toast: toast,
    currentCountry: currentCountry,
    setGuestCountry: setGuestCountry,
    mountShell: mountShell,
    movieCard: movieCard,
    movieGrid: movieGrid,
    ratingStars: ratingStars,
    emptyState: emptyState,
    spinner: spinner,
    sectionHeader: sectionHeader,
    confirm: confirm,
    pagination: pagination,
    badge: badge,
  };
})();

/* ============================ App bootstrap ============================== */
MF.boot = function (pageName, initFn) {
  Promise.resolve(MF.backend.api.init())
    .then(function () {
      // Admin pages render their own shell (sidebar layout); skip the public nav/footer.
      if (!document.getElementById("admin-root")) {
        MF.ui.mountShell(pageName);
      }
      if (typeof initFn === "function") initFn();
    })
    .catch(function (err) {
      console.error(err);
      var main = document.getElementById("main") || document.body;
      MF.util.clear(main);
      main.appendChild(
        MF.util.el("div", { class: "container" }, [
          MF.util.el("h1", { text: "Something went wrong" }),
          MF.util.el("p", { class: "muted", text: "Please refresh the page and try again." }),
        ])
      );
    });
};

/* ------------------------- small DOM-ready helper ------------------------ */
MF.ready = function (fn) {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", fn);
  else fn();
};