/* MovieFlex - Movie details page controller */
MF.ready(function () {
  MF.boot("movie", function () {
    var U = MF.util;
    var main = U.clear(U.qs("#main"));
    var id = new URLSearchParams(location.search).get("id") || new URLSearchParams(location.search).get("slug");
    var movie = MF.movies.get(id);

    if (!movie || !MF.movies.isPublished(movie)) {
      main.appendChild(MF.ui.emptyState("Movie not found or not available.", "Browse movies", "search.html"));
      return;
    }
    document.title = movie.title + " — MovieFlex";
    var genres = MF.movies._genresFor(movie.id);
    var countries = MF.movies._countriesFor(movie.id);
    var languages = MF.movies._languagesFor(movie.id);
    var credits = MF.movies._creditsFor(movie.id);
    var directors = credits.filter(function (c) { return c.credit_type === "DIRECTOR"; });
    var writers = credits.filter(function (c) { return c.credit_type === "WRITER"; });
    var cast = credits.filter(function (c) { return c.credit_type === "ACTOR"; });
    var agg = MF.movies.aggregate(movie.id);

    /* ---------------------------- Backdrop + head --------------------- */
    var head = U.el("div", {}, [
      U.el("div", { class: "detail-backdrop" }, [
        U.el("img", { src: movie.backdrop_path, alt: movie.title + " backdrop" }),
      ]),
      U.el("div", { class: "detail-head" }, [
        U.el("div", { class: "detail-poster" }, [
          U.el("img", { src: movie.poster_path, alt: movie.title + " poster" }),
        ]),
        U.el("div", { class: "detail-info" }, [
          U.el("h1", { class: "detail-title", text: movie.title }),
          movie.original_title && movie.original_title !== movie.title
            ? U.el("div", { class: "detail-orig", text: movie.original_title })
            : null,
          U.el("div", { class: "detail-meta" }, [
            U.el("span", { text: U.year(movie.release_date) || "TBA" }),
            U.el("span", { text: "•" }),
            U.el("span", { text: U.formatRuntime(movie.runtime_minutes) }),
            U.el("span", { text: "•" }),
            U.el("span", { text: countries.map(function (c) { return c.country_name; }).join(", ") || "Country unknown" }),
            U.el("span", { text: "•" }),
            U.el("span", { text: languages.map(function (l) { return l.language_name; }).join(", ") || "Language unknown" }),
          ]),
          U.el("div", { class: "chips" }, genres.map(function (g) {
            return U.el("a", { class: "chip", href: "search.html?genre=" + g.id }, [g.name]);
          })),
          U.el("div", { class: "rating-row" }, [
            ratingBlock("IMDb", movie.imdb_rating, "/10"),
            ratingBlock("TMDB", movie.tmdb_rating, "/10"),
            ratingBlock("CineVault", agg.avg, agg.count ? "(" + agg.count + ")" : "(no ratings)"),
          ]),
          U.el("div", { class: "hero-actions" }, [
            watchlistButton(),
            watchedButton(),
          ]),
        ]),
      ]),
    ]);
    main.appendChild(head);

    /* ------------------------------- Overview ------------------------- */
    main.appendChild(
      U.el("section", { class: "section" }, [
        U.el("h2", { text: "Overview" }),
        U.el("p", { text: movie.synopsis || "No synopsis available." }),
        directors.length
          ? U.el("p", { class: "muted" }, ["Director: " + directors.map(function (d) { return d.name; }).join(", ")])
          : null,
        writers.length
          ? U.el("p", { class: "muted" }, ["Writers: " + writers.map(function (d) { return d.name; }).join(", ")])
          : null,
      ])
    );

    /* -------------------------------- Trailer ------------------------- */
    var embed = U.youtubeEmbed(movie.trailer_url);
    main.appendChild(
      U.el("section", { class: "section", id: "trailer" }, [
        U.el("h2", { text: "Official Trailer" }),
        embed
          ? U.el("div", { class: "panel", style: "padding:0;overflow:hidden" }, [
              U.el("iframe", {
                width: "100%",
                height: "480",
                src: embed,
                title: movie.title + " trailer",
                frameborder: "0",
                allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
                allowfullscreen: "allowfullscreen",
                style: "border:0;width:100%;aspect-ratio:16/9;height:auto",
              }),
            ])
          : MF.ui.emptyState("No trailer available for this title."),
      ])
    );

    /* --------------------------------- Cast --------------------------- */
    if (cast.length || directors.length) {
      var castSec = U.el("section", { class: "section" }, [U.el("h2", { text: "Cast & Crew" })]);
      var grid = U.el("div", { class: "cast-grid" });
      credits.slice(0, 18).forEach(function (c) {
        var card = U.el("div", { class: "cast-card" }, [
          U.el("div", { class: "cast-avatar", text: c.name.charAt(0) }),
          U.el("div", { class: "cast-name", text: c.name }),
          U.el("div", { class: "cast-role", text: c.character_name || U.titleCase(c.credit_type) }),
        ]);
        grid.appendChild(card);
      });
      castSec.appendChild(grid);
      main.appendChild(castSec);
    }

    /* -------------------------- Streaming availability ---------------- */
    main.appendChild(buildStreaming());

    /* ------------------------------- Your rating ---------------------- */
    main.appendChild(buildRatingPanel(agg));

    /* ------------------------------- Reviews -------------------------- */
    main.appendChild(buildReviews());

    /* ------------------------------ Similar --------------------------- */
    var similar = MF.movies.similar(movie, 6);
    if (similar.length) {
      main.appendChild(
        U.el("section", { class: "section" }, [
          MF.ui.sectionHeader("Similar Movies", "Based on shared genres, cast and era"),
          MF.ui.movieGrid(similar),
        ])
      );
    }

    /* ============================ builders ============================ */
    function ratingBlock(label, value, suffix) {
      return U.el("div", { class: "rating-block" }, [
        U.el("div", { class: "value", text: (value != null ? U.rating1(value) : "—") + (value != null ? suffix : "") }),
        U.el("div", { class: "label", text: label }),
      ]);
    }

    function watchlistButton() {
      var user = MF.auth.currentUser();
      var btn = U.el("button", { class: "btn btn-ghost", type: "button" });
      function label() {
        btn.textContent = MF.watchlist.has(user.id, movie.id) ? "✓ In Watchlist" : "+ Watchlist";
      }
      if (!user) {
        btn.textContent = "+ Watchlist";
        btn.addEventListener("click", function () { location.href = "login.html?next=movie.html?id=" + movie.id; });
        return btn;
      }
      label();
      btn.addEventListener("click", function () {
        if (MF.watchlist.has(user.id, movie.id)) {
          MF.watchlist.remove(user.id, movie.id);
          MF.ui.toast("Removed from watchlist.", "info");
        } else {
          MF.watchlist.add(user.id, movie.id);
          MF.ui.toast("Added to watchlist.", "success");
        }
        label();
      });
      return btn;
    }

    function watchedButton() {
      var user = MF.auth.currentUser();
      var btn = U.el("button", { class: "btn btn-ghost", type: "button" });
      function label() {
        btn.textContent = MF.watched.has(user.id, movie.id) ? "✓ Watched" : "Mark Watched";
      }
      if (!user) {
        btn.textContent = "Mark Watched";
        btn.addEventListener("click", function () { location.href = "login.html?next=movie.html?id=" + movie.id; });
        return btn;
      }
      label();
      btn.addEventListener("click", function () {
        if (MF.watched.has(user.id, movie.id)) {
          MF.watched.unmark(user.id, movie.id);
          MF.ui.toast("Marked as unwatched.", "info");
        } else {
          MF.watched.mark(user.id, movie.id);
          MF.ui.toast("Marked as watched.", "success");
        }
        label();
      });
      return btn;
    }

    function buildStreaming() {
      var sec = U.el("section", { class: "section", id: "streaming" }, [U.el("h2", { text: "Where to Watch" })]);
      var controls = U.el("div", { class: "between wrap mb" }, [
        U.el("span", { class: "muted", text: "Streaming availability by country" }),
      ]);
      var sel = U.el("select", { class: "input", style: "max-width:240px" });
      MF.streaming.countries().forEach(function (c) {
        var opt = U.el("option", { value: c.id }, [c.country_name]);
        if (c.id === MF.ui.currentCountry()) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", function () {
        if (MF.auth.currentUser()) MF.auth.setPreferredCountry(sel.value);
        else MF.ui.setGuestCountry(sel.value);
        renderProviders();
      });
      controls.appendChild(sel);
      sec.appendChild(controls);
      var list = U.el("div", { class: "provider-list" });
      sec.appendChild(list);

      function renderProviders() {
        U.clear(list);
        var country = sel.value;
        var av = MF.streaming.availability(movie.id, country);
        if (!av.length) {
          list.appendChild(
            MF.ui.emptyState("Streaming availability information is currently unavailable.")
          );
          return;
        }
        av.forEach(function (a) {
          var verified = a.verification_status === "VERIFIED";
          var item = U.el("div", { class: "provider-item" }, [
            U.el("div", { class: "provider-logo", style: "background:" + (a.brand_color || "#444"), text: (a.provider_name || "?").charAt(0) }),
            U.el("div", { class: "provider-info" }, [
              U.el("div", { class: "provider-name", text: a.provider_name }),
              U.el("div", { class: "provider-type" }, [
                U.titleCase(a.availability_type) + " · " +
                  (verified ? "Verified " + U.formatDate(a.last_verified_at) : "Unverified"),
              ]),
            ]),
            a.provider_url
              ? U.el("a", { class: "btn btn-primary btn-sm", href: a.provider_url, target: "_blank", rel: "noopener noreferrer" }, ["Open"])
              : MF.ui.badge(verified ? "Verified" : "Unverified", verified ? "success" : "warning"),
          ]);
          if (!verified) item.appendChild(MF.ui.badge("Unverified", "warning"));
          list.appendChild(item);
        });
      }
      renderProviders();
      return sec;
    }

    function buildRatingPanel(agg) {
      var user = MF.auth.currentUser();
      var panel = U.el("section", { class: "section panel", id: "rating-panel" }, [
        U.el("h2", { text: "Rate This Movie" }),
        U.el("p", { class: "muted", id: "rating-summary" }, [
          "Community average: " + (agg.avg != null ? agg.avg + " / 10 (" + agg.count + " ratings)" : "no ratings yet"),
        ]),
      ]);
      if (!user) {
        panel.appendChild(U.el("p", {}, [
          "You must be signed in to rate. ",
          U.el("a", { href: "login.html?next=movie.html?id=" + movie.id, style: "color:var(--primary);font-weight:600" }, ["Log in"]),
        ]));
        return panel;
      }
      var mine = MF.ratings.forUser(user.id, movie.id);
      var stars = MF.ui.ratingStars(mine ? mine.rating : 0, function (v) {
        MF.ratings.rate(user.id, movie.id, v);
        MF.ui.toast("Rating saved: " + v + "/10", "success");
        refreshAggregate();
      });
      var row = U.el("div", { class: "between wrap" }, [
        stars,
        mine
          ? U.el("button", { class: "btn btn-ghost btn-sm", type: "button", id: "del-rating" }, ["Delete my rating"])
          : null,
      ]);
      panel.appendChild(row);
      if (mine) {
        U.qs("#del-rating", panel).addEventListener("click", function () {
          MF.ratings.remove(user.id, movie.id);
          MF.ui.toast("Rating deleted.", "info");
          location.reload();
        });
      }
      return panel;
    }

    function refreshAggregate() {
      var agg2 = MF.movies.aggregate(movie.id);
      var blocks = U.qsa(".rating-block");
      // CineVault block is the 3rd
      if (blocks[2]) {
        U.clear(blocks[2]);
        blocks[2].appendChild(U.el("div", { class: "value", text: (agg2.avg != null ? agg2.avg : "—") + (agg2.avg != null ? "/10" : "") }));
        blocks[2].appendChild(U.el("div", { class: "label", text: "CineVault" }));
      }
      var summary = U.qs("#rating-summary");
      if (summary) {
        summary.textContent = "Community average: " + (agg2.avg != null ? agg2.avg + " / 10 (" + agg2.count + " ratings)" : "no ratings yet");
      }
    }

    function buildReviews() {
      var user = MF.auth.currentUser();
      var sec = U.el("section", { class: "section", id: "reviews" }, [
        U.el("div", { class: "between wrap mb" }, [
          U.el("h2", { text: "User Reviews", style: "margin:0" }),
        ]),
      ]);
      var listWrap = U.el("div", {});
      sec.appendChild(listWrap);

      if (user) {
        var form = U.el("form", { class: "form panel mb" }, [
          U.el("h3", { text: "Write a Review", style: "margin:0" }),
          U.el("div", { class: "field" }, [
            U.el("label", { text: "Title", for: "rv-title" }),
            U.el("input", { class: "input", id: "rv-title", type: "text", placeholder: "Sum up your take" }),
          ]),
          U.el("div", { class: "field" }, [
            U.el("label", { text: "Review", for: "rv-body" }),
            U.el("textarea", { class: "input", id: "rv-body", placeholder: "Share your thoughts (min 10 characters)" }),
          ]),
          U.el("label", { class: "checkbox" }, [
            U.el("input", { type: "checkbox", id: "rv-spoiler" }),
            " This review contains spoilers",
          ]),
          U.el("div", {}, [U.el("button", { class: "btn btn-primary", type: "submit" }, ["Publish Review"])]),
        ]);
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          try {
            MF.reviews.create(user.id, movie.id, {
              review_title: U.qs("#rv-title", form).value,
              review_content: U.qs("#rv-body", form).value,
              contains_spoilers: U.qs("#rv-spoiler", form).checked,
            });
            MF.ui.toast("Review published.", "success");
            renderReviews();
            form.reset();
          } catch (err) {
            MF.ui.toast(err.message, "error");
          }
        });
        sec.insertBefore(form, listWrap);
      } else {
        sec.insertBefore(
          U.el("p", { class: "muted" }, [
            "Want to write a review? ",
            U.el("a", { href: "login.html?next=movie.html?id=" + movie.id, style: "color:var(--primary);font-weight:600" }, ["Log in"]),
          ]),
          listWrap
        );
      }

      function renderReviews() {
        U.clear(listWrap);
        var reviews = MF.reviews.listForMovie(movie.id);
        if (!reviews.length) {
          listWrap.appendChild(MF.ui.emptyState("No reviews yet. Be the first to share your thoughts."));
          return;
        }
        reviews.forEach(function (r) {
          var mine = user && r.user_id === user.id;
          var body = U.el("div", { class: "review-body" + (r.contains_spoilers ? " spoiler" : ""), text: r.review_content });
          if (r.contains_spoilers) {
            body.title = "Click to reveal spoilers";
            body.addEventListener("click", function () { body.classList.toggle("revealed"); });
          }
          var card = U.el("div", { class: "review-card" }, [
            U.el("div", { class: "review-head" }, [
              U.el("span", { class: "review-author", text: r.author_name }),
              U.el("span", { class: "muted", style: "font-size:0.8rem", text: U.formatDate(r.created_at) }),
            ]),
            r.contains_spoilers ? MF.ui.badge("Spoilers", "warning") : null,
            U.el("div", { class: "review-title", text: r.review_title }),
            body,
            mine
              ? U.el("div", { class: "table-actions mt" }, [
                  U.el("button", { class: "btn btn-ghost btn-sm", type: "button" }, ["Delete"]),
                ])
              : null,
          ]);
          if (mine) {
            var delBtn = U.qs(".table-actions .btn", card);
            delBtn.addEventListener("click", function () {
              MF.ui.confirm({ title: "Delete review?", message: "This cannot be undone.", danger: true, confirmLabel: "Delete" }).then(function (ok) {
                if (!ok) return;
                MF.reviews.remove(user.id, r.id);
                MF.ui.toast("Review deleted.", "info");
                renderReviews();
              });
            });
          }
          if (r.moderation_status !== "PUBLISHED") {
            card.appendChild(MF.ui.badge("Pending review", "info"));
          }
          listWrap.appendChild(card);
        });
      }
      renderReviews();
      return sec;
    }
  });
});