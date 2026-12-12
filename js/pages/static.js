/* MovieFlex - Static informational pages controller */
MF.ready(function () {
  var page = document.body.dataset.page;
  MF.boot(page, function () {
    var U = MF.util;
    var main = U.clear(U.qs("#main"));
    var content = {
      about: {
        title: "About MovieFlex",
        html:
          "<p class='lead'>MovieFlex is a centralized movie discovery and information platform. Discover movies, explore details, watch official trailers, read community reviews, and find where to watch legally.</p>" +
          "<h2>What we do</h2><p>We bring together movie metadata, ratings, reviews, watchlists and streaming availability in one clean, responsive interface. Our catalogue is maintained by administrators and can be seeded from spreadsheets or enriched through authorized metadata services.</p>" +
          "<h2>What we don't do</h2><p>MovieFlex is <strong>not</strong> a streaming service. We do not host, upload, distribute or stream copyrighted full-length films. Trailers are official embeds and all viewing links lead to legitimate external providers.</p>" +
          "<h2>Our principles</h2><ul><li>Accuracy — we never fabricate metadata or availability.</li><li>Attribution — external ratings and data keep their source.</li><li>Privacy — we collect only what the service needs.</li></ul>",
      },
      contact: {
        title: "Contact",
        html:
          "<p>Questions, corrections or data enquiries? Reach the MovieFlex team.</p>" +
          "<div class='panel'><p><strong>Email:</strong> support@movieflex.local</p><p><strong>Project:</strong> Desktop &amp; Web Programming Course Project</p><p class='muted'>This is a course project demonstration. Contact details are placeholders.</p></div>" +
          "<h2>Report a problem</h2><p>If you spot incorrect movie information or an outdated streaming link, please contact us so an administrator can verify and correct it.</p>",
      },
      privacy: {
        title: "Privacy Policy",
        html:
          "<p class='muted'>Last updated: project demonstration build.</p>" +
          "<h2>Information we collect</h2><p>We store the account details you provide (name, username, email), your ratings, reviews, watchlist and watched history, and your preferred country. We do not collect payment information.</p>" +
          "<h2>How we use it</h2><p>Your data powers your profile and personal features. Aggregated, anonymized ratings may be shown as community averages. We never sell personal data.</p>" +
          "<h2>Storage &amp; security</h2><p>Authentication and data are handled by Supabase with Row Level Security. In local demo mode, data is stored only in your browser's localStorage.</p>" +
          "<h2>Your choices</h2><p>You can update your profile, delete your own ratings and reviews, and reset demo data from the settings page.</p>",
      },
      terms: {
        title: "Terms of Use",
        html:
          "<p class='muted'>Last updated: project demonstration build.</p>" +
          "<h2>Using MovieFlex</h2><p>You may browse, rate and review movies and maintain personal watchlists. You must not post unlawful, abusive or infringing content.</p>" +
          "<h2>No copyrighted streaming</h2><p>MovieFlex does not provide full-length films. All trailers are official embeds and streaming links point to third-party providers governed by their own terms.</p>" +
          "<h2>Content accuracy</h2><p>Metadata and availability are provided for discovery purposes and may change. We distinguish verified from unverified information and are not liable for third-party availability.</p>" +
          "<h2>Accounts</h2><p>You are responsible for keeping your credentials secure. Administrator privileges are assigned only through a trusted process.</p>",
      },
    }[page] || { title: "MovieFlex", html: "<p>Content unavailable.</p>" };

    main.appendChild(U.el("h1", { text: content.title }));
    main.appendChild(U.el("div", { class: "panel", html: content.html, style: "max-width:820px" }));
  });
});