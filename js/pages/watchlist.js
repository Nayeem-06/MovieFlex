/* MovieFlex - Watchlist page controller */
MF.ready(function () {
  MF.boot("watchlist", function () {
    var U = MF.util;
    var user = MF.auth.requireAuth();
    if (!user) return;
    var main = U.clear(U.qs("#main"));
    main.appendChild(U.el("h1", { text: "My Watchlist" }));
    main.appendChild(U.el("p", { class: "muted" }, ["Movies you've saved to watch later."]));

    var wrap = U.el("div", {});
    main.appendChild(wrap);

    function render() {
      U.clear(wrap);
      var lists = MF.watchlist.list(user.id);
      var items = lists[0] ? lists[0].items : [];
      if (!items.length) {
        wrap.appendChild(MF.ui.emptyState("Your watchlist is empty. Browse movies and tap “+ Watchlist”.", "Browse Movies", "search.html"));
        return;
      }
      var grid = U.el("div", { class: "movie-grid" });
      items.forEach(function (x) {
        var card = MF.ui.movieCard(x.movie);
        var rm = U.el("button", { class: "btn btn-ghost btn-sm", type: "button", style: "margin-top:8px;width:100%" }, ["Remove"]);
        rm.addEventListener("click", function () {
          MF.watchlist.remove(user.id, x.movie.id);
          MF.ui.toast("Removed from watchlist.", "info");
          render();
        });
        card.appendChild(rm);
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
    }
    render();
  });
});