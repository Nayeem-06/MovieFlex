/* MovieFlex - My ratings page controller */
MF.ready(function () {
  MF.boot("ratings", function () {
    var U = MF.util;
    var user = MF.auth.requireAuth();
    if (!user) return;
    var main = U.clear(U.qs("#main"));
    main.appendChild(U.el("h1", { text: "My Ratings" }));
    main.appendChild(U.el("p", { class: "muted" }, ["Your rating history. You can update or remove any rating."]));

    var wrap = U.el("div", {});
    main.appendChild(wrap);

    function render() {
      U.clear(wrap);
      var ratings = MF.ratings.history(user.id);
      if (!ratings.length) {
        wrap.appendChild(MF.ui.emptyState("You haven't rated any movies yet.", "Browse Movies", "search.html"));
        return;
      }
      ratings.forEach(function (r) {
        var movie = MF.movies.get(r.movie_id);
        if (!movie) return;
        var card = U.el("div", { class: "panel between wrap mb" }, [
          U.el("div", { class: "flex gap", style: "align-items:center" }, [
            U.el("img", { src: movie.poster_path, alt: movie.title, style: "width:52px;border-radius:8px" }),
            U.el("div", {}, [
              U.el("a", { href: "movie.html?id=" + movie.id, style: "font-weight:700" }, [movie.title]),
              U.el("div", { class: "dim", style: "font-size:0.82rem" }, ["Rated " + U.formatDate(r.updated_at)]),
            ]),
          ]),
          U.el("div", { class: "flex gap", style: "align-items:center" }, [
            U.el("span", { class: "badge badge-gold", text: r.rating + " / 10" }),
            U.el("button", { class: "btn btn-ghost btn-sm", type: "button" }, ["Update"]),
            U.el("button", { class: "btn btn-danger btn-sm", type: "button" }, ["Delete"]),
          ]),
        ]);
        var btns = card.querySelectorAll(".btn");
        btns[0].addEventListener("click", function () { openUpdate(r, movie); });
        btns[1].addEventListener("click", function () {
          MF.ratings.remove(user.id, r.movie_id);
          MF.ui.toast("Rating deleted.", "info");
          render();
        });
        wrap.appendChild(card);
      });
    }

    function openUpdate(r, movie) {
      var U = MF.util;
      var overlay = U.el("div", { class: "modal-overlay" });
      var modal = U.el("div", { class: "modal" }, [
        U.el("h3", { text: "Update rating for " + movie.title }),
        U.el("div", { class: "text-center" }, [MF.ui.ratingStars(r.rating, function (v) {
          MF.ratings.rate(user.id, movie.id, v);
          MF.ui.toast("Rating updated: " + v + "/10", "success");
          close();
          render();
        })]),
        U.el("div", { class: "modal-actions" }, [U.el("button", { class: "btn btn-ghost", type: "button" }, ["Cancel"])]),
      ]);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
      requestAnimationFrame(function () { overlay.classList.add("show"); });
      function close() { overlay.classList.remove("show"); setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 200); }
      modal.querySelector(".modal-actions button").addEventListener("click", close);
    }

    render();
  });
});