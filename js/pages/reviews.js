/* MovieFlex - My reviews page controller */
MF.ready(function () {
  MF.boot("reviews", function () {
    var U = MF.util;
    var user = MF.auth.requireAuth();
    if (!user) return;
    var main = U.clear(U.qs("#main"));
    main.appendChild(U.el("h1", { text: "My Reviews" }));
    main.appendChild(U.el("p", { class: "muted" }, ["Manage the reviews you've written."]));

    var wrap = U.el("div", {});
    main.appendChild(wrap);

    function render() {
      U.clear(wrap);
      var reviews = MF.reviews.byUser(user.id);
      if (!reviews.length) {
        wrap.appendChild(MF.ui.emptyState("You haven't written any reviews yet.", "Browse Movies", "search.html"));
        return;
      }
      reviews.forEach(function (r) {
        var movie = MF.movies.get(r.movie_id);
        var card = U.el("div", { class: "review-card" }, [
          U.el("div", { class: "review-head" }, [
            U.el("a", { href: "movie.html?id=" + r.movie_id, class: "review-author" }, [movie ? movie.title : "Unknown movie"]),
            statusBadge(r.moderation_status),
          ]),
          U.el("div", { class: "review-title", text: r.review_title }),
          U.el("div", { class: "review-body", text: U.truncate(r.review_content, 220) }),
          U.el("div", { class: "table-actions mt" }, [
            U.el("button", { class: "btn btn-ghost btn-sm", type: "button", id: "edit-" + r.id }, ["Edit"]),
            U.el("button", { class: "btn btn-danger btn-sm", type: "button", id: "del-" + r.id }, ["Delete"]),
          ]),
        ]);
        wrap.appendChild(card);
        U.qs("#edit-" + r.id, card).addEventListener("click", function () { openEdit(r, movie); });
        U.qs("#del-" + r.id, card).addEventListener("click", function () {
          MF.ui.confirm({ title: "Delete review?", message: "This cannot be undone.", danger: true, confirmLabel: "Delete" }).then(function (ok) {
            if (!ok) return;
            MF.reviews.remove(user.id, r.id);
            MF.ui.toast("Review deleted.", "info");
            render();
          });
        });
      });
    }

    function openEdit(r, movie) {
      var U = MF.util;
      var overlay = U.el("div", { class: "modal-overlay" });
      var modal = U.el("div", { class: "modal" }, [
        U.el("h3", { text: "Edit Review" }),
        U.el("div", { class: "form" }, [
          U.el("div", { class: "field" }, [U.el("label", { text: "Title" }), U.el("input", { class: "input", id: "e-title", value: r.review_title })]),
          U.el("div", { class: "field" }, [U.el("label", { text: "Review" }), U.el("textarea", { class: "input", id: "e-body" }, [r.review_content])]),
          U.el("label", { class: "checkbox" }, [U.el("input", { type: "checkbox", id: "e-spoiler", checked: r.contains_spoilers ? "checked" : null }), " Contains spoilers"]),
          U.el("div", { class: "modal-actions" }, [
            U.el("button", { class: "btn btn-ghost", type: "button" }, ["Cancel"]),
            U.el("button", { class: "btn btn-primary", type: "button" }, ["Save"]),
          ]),
        ]),
      ]);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
      requestAnimationFrame(function () { overlay.classList.add("show"); });
      var btns = modal.querySelectorAll(".modal-actions button");
      function close() { overlay.classList.remove("show"); setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 200); }
      btns[0].addEventListener("click", close);
      btns[1].addEventListener("click", function () {
        try {
          MF.reviews.update(user.id, r.id, {
            review_title: U.qs("#e-title", modal).value,
            review_content: U.qs("#e-body", modal).value,
            contains_spoilers: U.qs("#e-spoiler", modal).checked,
          });
          MF.ui.toast("Review updated.", "success");
          close();
          render();
        } catch (err) {
          MF.ui.toast(err.message, "error");
        }
      });
    }

    function statusBadge(s) {
      var map = { PUBLISHED: "success", PENDING: "info", HIDDEN: "warning", REJECTED: "danger" };
      return MF.ui.badge(s, map[s] || "default");
    }

    render();
  });
});