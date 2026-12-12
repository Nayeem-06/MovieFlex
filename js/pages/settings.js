/* MovieFlex - Account settings controller */
MF.ready(function () {
  MF.boot("settings", function () {
    var U = MF.util;
    var user = MF.auth.requireAuth();
    if (!user) return;
    var main = U.clear(U.qs("#main"));
    main.appendChild(U.el("h1", { text: "Account Settings" }));

    var layout = U.el("div", { class: "grid-2" });

    // Preferred country
    var countryPanel = U.el("div", { class: "form panel" }, [
      U.el("h2", { text: "Streaming Preferences" }),
      U.el("p", { class: "muted" }, ["Choose the country used to show streaming availability."]),
      U.el("div", { class: "field" }, [U.el("label", { text: "Preferred country", for: "set-country" }), countrySelect(user.preferred_country_id)]),
      U.el("div", {}, [U.el("button", { class: "btn btn-primary", type: "button", id: "save-country" }, ["Save Country"])]),
    ]);
    layout.appendChild(countryPanel);

    // Security
    var secPanel = U.el("div", { class: "form panel" }, [
      U.el("h2", { text: "Security" }),
      U.el("p", { class: "muted" }, ["Password changes are handled on your profile page."]),
      U.el("div", {}, [U.el("a", { class: "btn btn-ghost", href: "profile.html" }, ["Go to Profile"])]),
    ]);
    layout.appendChild(secPanel);

    main.appendChild(layout);

    // Danger zone (mock only)
    if (MF.backend.api.isMock()) {
      var danger = U.el("div", { class: "panel mt" }, [
        U.el("h2", { text: "Demo Data" }),
        U.el("p", { class: "muted" }, ["This app is running in local demo mode. You can restore the sample catalogue at any time."]),
        U.el("button", { class: "btn btn-danger", type: "button", id: "reset-demo" }, ["Reset Demo Data"]),
      ]);
      main.appendChild(danger);
      U.qs("#reset-demo").addEventListener("click", function () {
        MF.ui.confirm({ title: "Reset demo data?", message: "All local changes (accounts, ratings, reviews, watchlists) will be replaced by the original sample data.", danger: true, confirmLabel: "Reset" }).then(function (ok) {
          if (!ok) return;
          MF.backend.api.resetDemo();
          MF.backend.session.clear();
          MF.ui.toast("Demo data restored.", "success");
          setTimeout(function () { location.href = "index.html"; }, 700);
        });
      });
    }

    U.qs("#save-country").addEventListener("click", function () {
      MF.auth.setPreferredCountry(U.qs("#set-country").value);
      MF.ui.toast("Preferred country saved.", "success");
    });

    function countrySelect(sel) {
      var s = U.el("select", { class: "input", id: "set-country" });
      MF.streaming.countries().forEach(function (c) {
        var o = U.el("option", { value: c.id }, [c.country_name]);
        if (c.id === sel) o.selected = true;
        s.appendChild(o);
      });
      return s;
    }
  });
});