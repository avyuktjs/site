// search.js — client-side search over the elasticlunr index
// Markup mirrors the Ametrine theme: #search-modal, #search-input, #search-results
(function () {
  "use strict";

  var modal = document.getElementById("search-modal");
  var box = document.getElementById("search-modal-content");
  var input = document.getElementById("search-input");
  var results = document.getElementById("search-results");
  var button = document.getElementById("search");
  if (!modal || !input || !results) return;

  // Zola writes the JSON index at the site root.
  var indexUrl = "/search_index." + (document.documentElement.lang || "en") + ".json";

  var index = null;
  var docs = [];
  var lastTerm = "";
  var loading = false;

  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (loading) return Promise.reject(new Error("loading"));
    loading = true;
    return fetch(indexUrl)
      .then(function (r) {
        if (!r.ok) throw new Error("index " + r.status);
        return r.json();
      })
      .then(function (data) {
        // `elasticlunr_json` is a serialized index, including its document store.
        index = elasticlunr.Index.load(data);
        var stored = (data.documentStore && data.documentStore.docs) || {};
        docs = Object.keys(stored).map(function (id) {
          var doc = stored[id];
          doc.url = doc.id || id;
          return doc;
        });
        loading = false;
        return index;
      });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function teaser(body, term) {
    // Zola stores a page's markdown in "path" when it has no date, and in "body" otherwise
    if (!body) return "";
    body = body.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"");
    var lower = body.toLowerCase();
    var idx = lower.indexOf(term.toLowerCase().split(" ")[0]);
    if (idx === -1) idx = 0;
    var start = Math.max(0, idx - 60);
    var text = body.slice(start, start + 170).trim();
    return (start > 0 ? "…" : "") + escapeHtml(text) + (start + 170 < body.length ? "…" : "");
  }

  function render(items, term, idx) {
    if (!items.length) {
      var noMatches = (window.__I18N && window.__I18N.no_matches) || 'No matches.';
      results.innerHTML = '<div class="item"><span>' + noMatches + '</span></div>';
      results.style.display = "flex";
      return;
    }
    results.innerHTML = items
      .map(function (r) {
        // elasticlunr returns only { ref, score }; look the doc up by url
        var doc = null;
        for (var i = 0; i < docs.length; i++) {
          if (docs[i].url === r.ref) { doc = docs[i]; break; }
        }
        doc = doc || r.doc || r;
        var title = doc.title || r.ref;
        var body = doc.body || doc.path || "";
        return (
          '<div class="item"><a href="' + escapeHtml(r.ref) + '">' +
          escapeHtml(title) +
          "</a><span>" + teaser(body, term) + "</span></div>"
        );
      })
      .join("");
    results.style.display = "flex";
  }

  var timer = null;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var term = input.value.trim();
      if (term === lastTerm) return;
      lastTerm = term;
      if (term.length < 2) {
        results.style.display = "none";
        results.innerHTML = "";
        return;
      }
      loadIndex()
        .then(function (idx) {
          var res = idx.search(term, {
            bool: "AND",
            expand: true,
            fields: { title: { boost: 2 }, description: { boost: 1.5 }, body: { boost: 1 }, path: { boost: 0.5 } },
          });
          render(res.slice(0, 10), term, idx);
        })
        .catch(function () {
          var unavailable = (window.__I18N && window.__I18N.search_unavailable) || 'Search is not available yet.';
          results.innerHTML = '<div class="item"><span>' + unavailable + '</span></div>';
          results.style.display = "flex";
        });
    }, 140);
  });

  function open() {
    modal.classList.add("active");
    setTimeout(function () { input.focus(); }, 60);
  }
  function close() {
    modal.classList.remove("active");
  }

  if (button) button.addEventListener("click", open);

  window.addEventListener("keydown", function (e) {
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
      e.preventDefault();
      open();
    }
    if (e.key === "Escape") close();
  });

  modal.addEventListener("click", function (e) {
    if (box && !box.contains(e.target)) close();
  });

  // Warm the index up so the first search is instant
  loadIndex().catch(function () {});
})();
