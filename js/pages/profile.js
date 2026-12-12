/* MovieFlex - Profile page controller */
MF.ready(function () {
  MF.boot("profile", function () {
    var U = MF.util;
    var user = MF.auth.requireAuth();
    if (!user) return;
    var main = U.clear(U.qs("#main"));

    main.appendChild(U.el("h1", { text: "My Profile" }));
    var layout = U.el("div", { class: "grid-2" });

    /* ----- Edit profile ----- */
    var form = U.el("form", { class: "form panel", id: "profile-form" }, [
      U.el("h2", { text: "Account Details" }),
      field("Full name", "full_name", "text", user.full_name),
      field("Username", "username", "text", user.username),
      field("Email (read-only)", "email", "email", user.email, true),
      U.el("div", { class: "field" }, [
        U.el("label", { text: "Preferred country", for: "country" }),
        countrySelect(user.preferred_country_id),
      ]),
      U.el("div", {}, [U.el("button", { class: "btn btn-primary", type: "submit" }, ["Save Changes"])]),
      U.el("div", { class: "demo-creds" }, [
        "Role: ", U.el("code", { text: user.role }),
        " · Status: ", U.el("code", { text: user.account_status }),
      ]),
    ]);
    layout.appendChild(form);

    /* ----- Change password ----- */
    var pw = U.el("form", { class: "form panel", id: "pw-form" }, [
      U.el("h2", { text: "Change Password" }),
      field("Current password", "cur", "password", ""),
      field("New password", "next", "password", "At least 8 characters"),
      field("Confirm new password", "next2", "password", ""),
      U.el("div", {}, [U.el("button", { class: "btn btn-ghost", type: "submit" }, ["Update Password"])]),
    ]);
    layout.appendChild(pw);
    main.appendChild(layout);

    /* ----- Activity ----- */
    var activity = U.el("div", { class: "panel mt" }, [U.el("h2", { text: "Recent Activity" })]);
    var ratings = MF.ratings.history(user.id);
    var reviews = MF.reviews.byUser(user.id);
    var watched = MF.watched.list(user.id);
    activity.appendChild(
      U.el("div", { class: "stat-inline" }, [
        statItem(ratings.length, "Ratings"),
        statItem(reviews.length, "Reviews"),
        statItem(watched.length, "Watched"),
        statItem(MF.watchlist.list(user.id)[0].items.length, "Watchlist"),
      ])
    );
    main.appendChild(activity);

    /* ----- handlers ----- */
    U.qs("#profile-form").addEventListener("submit", function (e) {
      e.preventDefault();
      try {
        MF.auth.updateProfile({
          full_name: U.qs("#full_name", form).value,
          username: U.qs("#username", form).value,
          preferred_country_id: U.qs("#country", form).value,
        });
        MF.ui.toast("Profile updated.", "success");
      } catch (err) {
        MF.ui.toast(err.message, "error");
      }
    });
    U.qs("#pw-form").addEventListener("submit", function (e) {
      e.preventDefault();
      try {
        var n = U.qs("#next", pw).value;
        if (n !== U.qs("#next2", pw).value) return MF.ui.toast("New passwords do not match.", "error");
        MF.auth.changePassword(U.qs("#cur", pw).value, n);
        pw.reset();
        MF.ui.toast("Password updated.", "success");
      } catch (err) {
        MF.ui.toast(err.message, "error");
      }
    });

    function field(label, id, type, val, readonly) {
      return U.el("div", { class: "field" }, [
        U.el("label", { text: label, for: id }),
        U.el("input", { class: "input", id: id, type: type, value: val || "", readonly: readonly ? "readonly" : null }),
      ]);
    }
    function countrySelect(sel) {
      var s = U.el("select", { class: "input", id: "country" });
      MF.streaming.countries().forEach(function (c) {
        var o = U.el("option", { value: c.id }, [c.country_name]);
        if (c.id === sel) o.selected = true;
        s.appendChild(o);
      });
      return s;
    }
    function statItem(n, l) {
      return U.el("div", { class: "item" }, [
        U.el("div", { class: "n", text: n }),
        U.el("div", { class: "l", text: l }),
      ]);
    }
  });
});