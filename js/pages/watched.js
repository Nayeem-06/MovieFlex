/* MovieFlex - Watched history page controller */
MF.ready(function () {
  MF.boot("watched", function () {
    var U = MF.util;
    var user = MF.auth.requireAuth();
    if (!user) return;
    var main = U.clear(U.qs("#main"));
    main.appendChild(U.el("h1", { text: "Watched Movies" }));
    main.appendChild(U.el("p", { class: "muted" }, ["A history of movies you've marked as watched."]));

    var wrap = U.el("div", {});
    main.appendChild(wrap);

    function render() {
      U.clear(wrap);
      var items = MF.watched.list(user.id);
      if (!items.length) {
        wrap.appendChild(MF.ui.emptyState("Nothing marked as watched yet.", "Browse Movies", "search.html"));
        return;
      }
      items.forEach(function (x) {
        var card = U.el("div", { class: "panel between wrap mb" }, [
          U.el("div", { class: "flex gap", style: "align-items:center" }, [
            U.el("img", { src: x.movie.poster_path, alt: x.movie.title, style: "width:56px;border-radius:8px" }),
            U.el("div", {}, [
              U.el("a", { href: "movie.html?id=" + x.movie.id, style: "font-weight:700" }, [x.movie.title]),
              U.el("div", { class: "dim", style: "font-size:0.82rem" }, ["Watched " + U.formatDate(x.watched.watched_at)]),
            ]),
          ]),
          U.el("button", { class: "btn btn-ghost btn-sm", type: "button" }, ["Mark Unwatched"]),
        ]);
        U.qs(".btn", card).addEventListener("click", function () {
          MF.watched.unmark(user.id, x.movie.id);
          MF.ui.toast("Marked as unwatched.", "info");
          render();
        });
        wrap.appendChild(card);
      });
    }
    render();
  });
});