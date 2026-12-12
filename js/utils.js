/* =========================================================================
   MovieFlex - Shared utilities (DOM, formatting, validation, ids, images)
   Exposes window.MF.util
   ========================================================================= */
window.MF = window.MF || {};

MF.util = (function () {
  "use strict";

  /* ----------------------------- DOM helpers ----------------------------- */
  function qs(sel, root) {
    return (root || document).querySelector(sel);
  }
  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "class") node.className = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else if (k === "text") node.textContent = attrs[k];
        else if (k.indexOf("on") === 0 && typeof attrs[k] === "function") {
          node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        } else if (attrs[k] != null) {
          node.setAttribute(k, attrs[k]);
        }
      });
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }
  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
    return node;
  }
  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
  function debounce(fn, wait) {
    var t;
    return function () {
      var ctx = this,
        args = arguments;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(ctx, args);
      }, wait || 250);
    };
  }
  function on(node, evt, handler) {
    if (node) node.addEventListener(evt, handler);
    return node;
  }

  /* --------------------------- Formatting -------------------------------- */
  function formatDate(value) {
    if (!value) return "";
    var d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
  function formatDateTime(value) {
    if (!value) return "";
    var d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  function formatRuntime(mins) {
    if (mins == null || mins === "" || isNaN(mins)) return "Unknown";
    var h = Math.floor(mins / 60),
      m = mins % 60;
    if (h && m) return h + "h " + m + "m";
    if (h) return h + "h";
    return m + "m";
  }
  function year(value) {
    if (!value) return "";
    var d = new Date(value);
    if (!isNaN(d.getTime())) return String(d.getFullYear());
    var m = String(value).match(/\d{4}/);
    return m ? m[0] : "";
  }
  function truncate(str, n) {
    str = String(str == null ? "" : str);
    return str.length > n ? str.slice(0, n - 1) + "…" : str;
  }
  function titleCase(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/\b\w/g, function (c) {
        return c.toUpperCase();
      });
  }
  function rating1(value) {
    if (value == null || value === "" || isNaN(value)) return "—";
    return Number(value).toFixed(1);
  }

  /* ----------------------------- Validation ------------------------------ */
  function isEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
  }
  function isUrl(v) {
    try {
      var u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch (e) {
      return false;
    }
  }
  // Accepts youtube watch, youtu.be, and embed URLs; returns embed URL or null.
  function youtubeEmbed(v) {
    if (!v) return null;
    var id = null;
    var m;
    m = String(v).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
    if (m) id = m[1];
    if (!id) return null;
    return "https://www.youtube.com/embed/" + id;
  }
  function passwordProblem(pw) {
    pw = String(pw || "");
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(pw)) return "Add at least one uppercase letter.";
    if (!/[a-z]/.test(pw)) return "Add at least one lowercase letter.";
    if (!/[0-9]/.test(pw)) return "Add at least one number.";
    return null;
  }

  /* ------------------------------- IDs ----------------------------------- */
  function uid(prefix) {
    var rnd =
      Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return (prefix ? prefix + "_" : "") + rnd;
  }
  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  /* --------------------- Inline SVG poster generator --------------------- */
  // Produces a dependency-free SVG data-URI so the app works fully offline.
  // Creates realistic-looking movie poster placeholders with genre-themed styling.
  function poster(title, c1, c2) {
    c1 = c1 || "#1a1a2e";
    c2 = c2 || "#0f0f1a";
    var safe = escapeHtml(truncate(title, 32));
    var safeUpper = safe.toUpperCase();
    var year = "";
    var m = String(title).match(/\b(19|20)\d{2}\b/);
    if (m) year = m[0];
    var rating = (Math.random() * 2 + 7).toFixed(1); // 7.0-9.0
    var genres = ["ACTION", "DRAMA", "SCI-FI", "THRILLER", "COMEDY", "HORROR", "ROMANCE", "ADVENTURE"];
    var genreTag = genres[Math.floor(Math.random() * genres.length)];
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">' +
      '<defs>' +
      '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + c1 + '"/>' +
      '<stop offset="100%" stop-color="' + c2 + '"/>' +
      '</linearGradient>' +
      '<linearGradient id="titleGrad" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0%" stop-color="#22d3ee"/>' +
      '<stop offset="100%" stop-color="#a855f7"/>' +
      '</linearGradient>' +
      '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%">' +
      '<feGaussianBlur stdDeviation="8" result="col"/>' +
      '<feMerge><feMergeNode in="col"/><feMergeNode in="SourceGraphic"/></feMerge>' +
      '</filter>' +
      '<filter id="textShadow"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-opacity="0.6"/></filter>' +
      '</defs>' +
      '<rect width="500" height="750" fill="url(#bg)"/>' +
      '<rect x="0" y="0" width="500" height="750" fill="url(#vignette)" opacity="0.4"/>' +
      '<defs><radialGradient id="vignette" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="transparent"/><stop offset="100%" stop-color="#000"/></radialGradient></defs>' +
      '<rect x="30" y="30" width="440" height="70" rx="8" fill="rgba(0,0,0,0.5)" filter="url(#glow)"/>' +
      '<text x="250" y="80" font-family="Georgia, serif" font-size="14" font-weight="bold" fill="#22d3ee" text-anchor="middle" letter-spacing="3">' + genreTag + '</text>' +
      '<text x="250" y="220" font-family="Georgia, serif" font-size="42" font-weight="900" fill="url(#titleGrad)" text-anchor="middle" filter="url(#textShadow)">' + safeUpper + '</text>' +
      (year ? '<text x="250" y="270" font-family="Arial, sans-serif" font-size="20" fill="#94a3b8" text-anchor="middle" font-weight="600">' + year + '</text>' : '') +
      '<g transform="translate(250, 380)">' +
      '<circle r="60" fill="rgba(34,211,238,0.15)" stroke="#22d3ee" stroke-width="2" stroke-dasharray="8,4"/>' +
      '<text x="0" y="10" font-family="Arial, sans-serif" font-size="28" font-weight="800" fill="#22d3ee" text-anchor="middle">' + rating + '</text>' +
      '<text x="0" y="35" font-family="Arial, sans-serif" font-size="11" fill="#64748b" text-anchor="middle" letter-spacing="1">IMDb</text>' +
      '</g>' +
      '<rect x="60" y="500" width="380" height="120" rx="12" fill="rgba(0,0,0,0.4)" stroke="rgba(34,211,238,0.3)" stroke-width="1"/>' +
      '<text x="250" y="540" font-family="Arial, sans-serif" font-size="13" fill="#94a3b8" text-anchor="middle" letter-spacing="1.5">DIRECTED BY</text>' +
      '<text x="250" y="570" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#e2e8f0" text-anchor="middle">[Director]</text>' +
      '<text x="250" y="600" font-family="Arial, sans-serif" font-size="12" fill="#64748b" text-anchor="middle">STARRING [Cast]</text>' +
      '<rect x="30" y="650" width="440" height="70" rx="8" fill="rgba(34,211,238,0.1)" stroke="#22d3ee" stroke-width="1"/>' +
      '<text x="250" y="685" font-family="Arial, sans-serif" font-size="11" fill="#22d3ee" text-anchor="middle" letter-spacing="2" font-weight="600">COMING SOON TO THEATERS</text>' +
      '<text x="250" y="720" font-family="Arial, sans-serif" font-size="10" fill="#475569" text-anchor="middle">MovieFlex</text>' +
      "</svg>";
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }
  function backdrop(c1, c2) {
    c1 = c1 || "#0f172a";
    c2 = c2 || "#020617";
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">' +
      '<defs>' +
      '<linearGradient id="bbg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + c1 + '"/>' +
      '<stop offset="50%" stop-color="#1e1b4b"/>' +
      '<stop offset="100%" stop-color="' + c2 + '"/>' +
      '</linearGradient>' +
      '<radialGradient id="spot" cx="30%" cy="40%" r="60%">' +
      '<stop offset="0%" stop-color="rgba(34,211,238,0.15)"/>' +
      '<stop offset="100%" stop-color="transparent"/>' +
      '</radialGradient>' +
      '<radialGradient id="spot2" cx="70%" cy="60%" r="50%">' +
      '<stop offset="0%" stop-color="rgba(168,85,247,0.12)"/>' +
      '<stop offset="100%" stop-color="transparent"/>' +
      '</radialGradient>' +
      '</defs>' +
      '<rect width="1280" height="720" fill="url(#bbg)"/>' +
      '<ellipse cx="384" cy="288" rx="400" ry="250" fill="url(#spot)"/>' +
      '<ellipse cx="896" cy="432" rx="350" ry="220" fill="url(#spot2)"/>' +
      '<g fill="none" stroke="#22d3ee" stroke-width="0.5" opacity="0.3">' +
      '<line x1="0" y1="180" x2="1280" y2="180"/>' +
      '<line x1="0" y1="360" x2="1280" y2="360"/>' +
      '<line x1="0" y1="540" x2="1280" y2="540"/>' +
      '</g>' +
      '<text x="640" y="360" font-family="Georgia, serif" font-size="72" font-weight="900" fill="rgba(34,211,238,0.08)" text-anchor="middle">MovieFlex</text>' +
      "</svg>";
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  return {
    qs: qs,
    qsa: qsa,
    el: el,
    clear: clear,
    escapeHtml: escapeHtml,
    debounce: debounce,
    on: on,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    formatRuntime: formatRuntime,
    year: year,
    truncate: truncate,
    titleCase: titleCase,
    rating1: rating1,
    isEmail: isEmail,
    isUrl: isUrl,
    youtubeEmbed: youtubeEmbed,
    passwordProblem: passwordProblem,
    uid: uid,
    slugify: slugify,
    poster: poster,
    backdrop: backdrop,
  };
})();