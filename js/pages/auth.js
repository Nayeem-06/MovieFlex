/* MovieFlex - Auth pages controller (login / register / forgot) */
MF.ready(function () {
  var page = document.body.dataset.page;
  MF.boot(page, function () {
    var U = MF.util;
    var main = U.clear(U.qs("#main"));
    if (page === "login") renderLogin();
    else if (page === "register") renderRegister();
    else renderForgot();
  });

  function nextParam() {
    return new URLSearchParams(location.search).get("next") || "index.html";
  }
  function goNext() {
    var next = nextParam();
    if (MF.auth.isAdmin() && next === "index.html") {
      location.href = "admin/index.html";
    } else {
      location.href = next;
    }
  }

  function renderLogin() {
    var U = MF.util;
    var main = U.qs("#main");
    var card = U.el("div", { class: "auth-wrap" }, [
      U.el("div", { class: "card" }, [
        U.el("h2", { text: "Welcome back" }),
        U.el("p", { class: "muted" }, ["Log in to rate, review and save movies."]),
        U.el("form", { class: "form", id: "login-form" }, [
          field("Email", "email", "email", "you@example.com"),
          field("Password", "password", "password", "••••••••"),
          U.el("div", { class: "between" }, [
            U.el("a", { href: "forgot-password.html", style: "font-size:0.86rem;color:var(--fg-muted)" }, ["Forgot password?"]),
          ]),
          U.el("button", { class: "btn btn-primary btn-block", type: "submit" }, ["Log In"]),
        ]),
        U.el("div", { class: "auth-alt" }, [
          "No account? ",
          U.el("a", { href: "register.html" }, ["Sign up"]),
        ]),
        MF.backend.api.isMock()
          ? U.el("div", { class: "demo-creds" }, [
              U.el("div", {}, ["Demo admin: ", U.el("code", { text: MF.config.demo.admin.email }), " / ", U.el("code", { text: MF.config.demo.admin.password })]),
              U.el("div", {}, ["Demo user: ", U.el("code", { text: MF.config.demo.user.email }), " / ", U.el("code", { text: MF.config.demo.user.password })]),
            ])
          : null,
      ]),
    ]);
    main.appendChild(card);

    U.qs("#login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      try {
        MF.auth.login(U.qs("#email").value, U.qs("#password").value);
        MF.ui.toast("Logged in successfully.", "success");
        setTimeout(goNext, 500);
      } catch (err) {
        MF.ui.toast(err.message, "error");
      }
    });
  }

  function renderRegister() {
    var U = MF.util;
    var main = U.qs("#main");
    var card = U.el("div", { class: "auth-wrap" }, [
      U.el("div", { class: "card" }, [
        U.el("h2", { text: "Create your account" }),
        U.el("p", { class: "muted" }, ["Join MovieFlex to rate, review and build watchlists."]),
        U.el("form", { class: "form", id: "reg-form" }, [
          field("Full name", "full_name", "text", "Jane Doe"),
          field("Username", "username", "text", "janedoe"),
          field("Email", "email", "email", "you@example.com"),
          field("Password", "password", "password", "At least 8 characters"),
          field("Confirm password", "confirm", "password", "Re-enter password"),
          U.el("button", { class: "btn btn-primary btn-block", type: "submit" }, ["Create Account"]),
        ]),
        U.el("div", { class: "auth-alt" }, [
          "Already registered? ",
          U.el("a", { href: "login.html" }, ["Log in"]),
        ]),
        U.el("p", { class: "dim", style: "font-size:0.78rem;margin-top:14px" }, [
          "By signing up you agree to our ",
          U.el("a", { href: "terms.html", style: "color:var(--primary)" }, ["Terms"]),
          " and ",
          U.el("a", { href: "privacy.html", style: "color:var(--primary)" }, ["Privacy Policy"]),
          ".",
        ]),
      ]),
    ]);
    main.appendChild(card);

    U.qs("#reg-form").addEventListener("submit", function (e) {
      e.preventDefault();
      try {
        MF.auth.register({
          full_name: U.qs("#full_name").value,
          username: U.qs("#username").value,
          email: U.qs("#email").value,
          password: U.qs("#password").value,
          confirm: U.qs("#confirm").value,
        });
        MF.ui.toast("Account created. Welcome!", "success");
        setTimeout(goNext, 600);
      } catch (err) {
        MF.ui.toast(err.message, "error");
      }
    });
  }

  function renderForgot() {
    var U = MF.util;
    var main = U.qs("#main");
    var card = U.el("div", { class: "auth-wrap" }, [
      U.el("div", { class: "card" }, [
        U.el("h2", { text: "Reset your password" }),
        U.el("p", { class: "muted" }, ["Enter your account email and we'll send reset instructions."]),
        U.el("form", { class: "form", id: "forgot-form" }, [
          field("Email", "email", "email", "you@example.com"),
          U.el("button", { class: "btn btn-primary btn-block", type: "submit" }, ["Send Reset Link"]),
        ]),
        U.el("div", { class: "auth-alt" }, [
          "Remembered it? ",
          U.el("a", { href: "login.html" }, ["Back to log in"]),
        ]),
      ]),
    ]);
    main.appendChild(card);

    U.qs("#forgot-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var email = U.qs("#email").value.trim();
      if (!U.isEmail(email)) return MF.ui.toast("Enter a valid email.", "error");
      var exists = MF.backend.api.one("profiles", function (p) { return p.email === email.toLowerCase(); });
      if (!exists) return MF.ui.toast("No account found with that email.", "error");
      if (MF.backend.api.isMock()) {
        MF.ui.toast("Local demo: password reset is not sent. Use the demo credentials shown on the login page.", "info");
      } else {
        MF.ui.toast("If the account exists, reset instructions have been sent.", "success");
      }
      setTimeout(function () { location.href = "login.html"; }, 1500);
    });
  }

  function field(label, id, type, placeholder) {
    var U = MF.util;
    return U.el("div", { class: "field" }, [
      U.el("label", { text: label, for: id }),
      U.el("input", { class: "input", id: id, name: id, type: type, placeholder: placeholder, autocomplete: id === "password" || id === "confirm" ? "current-password" : id }),
    ]);
  }
});