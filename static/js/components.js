// components.js — age odometer, clocks, online indicator, beeper, github graph
(function () {
  "use strict";

  var IST = "Asia/Kolkata";
  var DOB = new Date("2011-07-07T00:00:00+05:30").getTime();
  var YEAR = 31556926;        // seconds (Zola/average year)

  // --- clocks (blinking colon, Asia/Kolkata, daudix-style) ---
  function setClock(el, hh, mm) {
    if (el.dataset.hh === hh && el.dataset.mm === mm) return;
    el.dataset.hh = hh;
    el.dataset.mm = mm;
    el.innerHTML = "";
    el.appendChild(document.createTextNode(hh));
    var c = document.createElement("span");
    c.className = "colon";
    c.setAttribute("aria-hidden", "true");
    c.textContent = ":";
    el.appendChild(c);
    el.appendChild(document.createTextNode(mm));
  }
  function tickClocks() {
    var now = new Date();
    var parts = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit", minute: "2-digit", timeZone: IST, hour12: false
    }).formatToParts(now);
    var hh = parts.find(function (p) { return p.type === "hour"; }).value;
    var mm = parts.find(function (p) { return p.type === "minute"; }).value;
    document.querySelectorAll("#clock, #clock-2").forEach(function (el) { setClock(el, hh, mm); });
    var foot = document.getElementById("footer-clock");
    if (foot) foot.textContent = now.toUTCString().slice(0, 25) + " (UTC)";
  }
  tickClocks();
  setInterval(tickClocks, 1000);

  // --- age odometer (flip digits) ---
  var odometers = document.querySelectorAll("#age");
  if (odometers.length) {
    var build = function () {
      var age = (Date.now() - DOB) / (YEAR * 1000);
      var str = age.toFixed(8);
      var html = "";
      str.split("").forEach(function (ch, i) {
        if (ch === ".") { html += '<span class="char dot" style="line-height:1.5rem">.</span>'; return; }
        var d = Number(ch);
        html += '<span class="char digit" style="--delay:' + (120 + (i * 73) % 620) +
          'ms;height:1.5rem;line-height:1.5rem;display:flex;flex-direction:column">';
        html += '<span class="true" style="height:1.5rem;line-height:1.5rem">' + d + "</span>";
        for (var o = 1; o < 10; o++)
          html += '<span aria-hidden="true" style="height:1.5rem;line-height:1.5rem">' + ((d + o) % 10) + "</span>";
        html += '<span aria-hidden="true" class="true" style="height:1.5rem;line-height:1.5rem">' + d + "</span></span>";
      });
      odometers.forEach(function (el) {
          el.style.height = "1.5rem";
          el.style.overflow = "hidden";
          el.style.display = "inline-flex";
          el.innerHTML = html;
        });
    };
    build();
    setInterval(build, 250);
  }

  // --- plain age pill ---
  var plain = document.getElementById("age-plain");
  if (plain) {
    var updatePlain = function () {
      plain.textContent = ((Date.now() - DOB) / (YEAR * 1000)).toFixed(8);
    };
    updatePlain();
    setInterval(updatePlain, 250);
  }

  // --- Discord presence via Lanyard (daudix-style), fallback to navigator.onLine ---
  var LANYARD_ID = "1269984634771607616";
  var I18N = window.__I18N || {};
  var LABELS = { online: I18N.presence_online || "Online", idle: I18N.presence_idle || "Idle", dnd: I18N.presence_dnd || "Do Not Disturb", offline: I18N.presence_offline || "Offline" };
  function renderPresence(status) {
    var label = LABELS[status] || "Offline";
    ["online-indicator", "online-indicator-2"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.classList.remove("online", "idle", "dnd", "offline");
      el.classList.add(status);
      el.setAttribute("data-presence", status);
      el.setAttribute("aria-label", (I18N.discord_status || "Discord status") + ": " + label);
      el.title = (I18N.discord_status || "Discord status") + ": " + label;
    });
    document.querySelectorAll("#online-indicator-text, #online-indicator-text-2")
      .forEach(function (el) { el.textContent = label; });
  }
  var presenceSocket = null;
  var heartbeatTimer = null;
  var reconnectTimer = null;

  function fallbackPresence() {
    // A failed Lanyard request cannot prove Discord presence. Stay honest.
    renderPresence("offline");
  }

  function applyPresence(data) {
    var status = data && data.discord_status;
    if (!status || !LABELS[status]) return false;
    renderPresence(status);
    return true;
  }

  function connectPresenceSocket() {
    if (
      presenceSocket &&
      (presenceSocket.readyState === WebSocket.CONNECTING || presenceSocket.readyState === WebSocket.OPEN)
    ) return;

    clearTimeout(reconnectTimer);
    presenceSocket = new WebSocket("wss://api.lanyard.rest/socket");

    presenceSocket.addEventListener("message", function (event) {
      var payload;
      try { payload = JSON.parse(event.data); } catch (error) { return; }

      if (payload.op === 1) {
        presenceSocket.send(JSON.stringify({ op: 2, d: { subscribe_to_id: LANYARD_ID } }));
        clearInterval(heartbeatTimer);
        heartbeatTimer = setInterval(function () {
          if (presenceSocket && presenceSocket.readyState === WebSocket.OPEN) {
            presenceSocket.send(JSON.stringify({ op: 3 }));
          }
        }, payload.d.heartbeat_interval);
        return;
      }

      if (payload.op === 0 && (payload.t === "INIT_STATE" || payload.t === "PRESENCE_UPDATE")) {
        applyPresence(payload.d);
      }
    });

    presenceSocket.addEventListener("close", function () {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
      presenceSocket = null;
      if (navigator.onLine) {
        reconnectTimer = setTimeout(connectPresenceSocket, 5000);
      }
    });

    presenceSocket.addEventListener("error", function () {
      if (presenceSocket) presenceSocket.close();
    });
  }

  function fetchPresence() {
    fetch("https://api.lanyard.rest/v1/users/" + LANYARD_ID, { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (response) {
        if (response && response.success && applyPresence(response.data)) {
          connectPresenceSocket();
        } else {
          fallbackPresence();
        }
      })
      .catch(fallbackPresence);
  }

  window.addEventListener("online", fetchPresence);
  window.addEventListener("offline", fallbackPresence);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && navigator.onLine) fetchPresence();
  });
  fallbackPresence();
  fetchPresence();
  setInterval(fetchPresence, 60000);

  // --- beeper ---
  var display = document.querySelector(".beeper-display");
  if (display) {
    var beeps = 0;
    var idleMessage = I18N.beeper_idle || "No messages were received today.\nYou can be the first!";
    var realTime = document.getElementById("beeper-real-time");
    var countdown = document.getElementById("beeper-countdown");
    var pattern = [".", ". .", ". . .", "-", "- -", "- - -"];
    var cycle = 0;

    function draw(quiet) {
      var idx = cycle % pattern.length;
      display.textContent = quiet ? idleMessage : pattern[idx].padEnd(8, " ");
      cycle++;
    }
    function beep(long) {
      beeps++;
      display.textContent = long ? "- - -" : ". .";
      if (realTime && realTime.checked) {
        draw(true);
      } else {
        clearTimeout(display._t);
        display._t = setTimeout(function () { draw(true); }, 1400);
      }
    }
    var b1 = document.getElementById("send-beep");
    var b2 = document.getElementById("send-beep-long");
    if (b1) b1.addEventListener("click", function () { beep(false); });
    if (b2) b2.addEventListener("click", function () { beep(true); });
    if (realTime && countdown) {
      realTime.addEventListener("change", function () {
        clearInterval(draw._i);
        if (realTime.checked) {
          countdown.textContent = "";
          draw();
          draw._i = setInterval(function () { draw(); }, 1400);
        } else {
          draw(true);
        }
      });
    }
    draw(true);
  }

  // --- github contributions grid (real data) ---
  var grid = document.getElementById("github-grid");
  if (grid && !grid.children.length) {
    var totalEl = document.getElementById("contrib-total");
    // tooltip element (reused for every cell)
    var tip = document.createElement("div");
    tip.className = "contrib-tip";
    tip.style.display = "none";
    document.body.appendChild(tip);

    function showTip(cell, text) {
      tip.textContent = text;
      tip.style.display = "block";
      var r = cell.getBoundingClientRect();
      tip.style.left = (window.scrollX + r.left + r.width / 2 - tip.offsetWidth / 2) + "px";
      tip.style.top = (window.scrollY + r.top - tip.offsetHeight - 6) + "px";
    }
    function hideTip() { tip.style.display = "none"; }

    fetch("https://github-contributions-api.jogruber.de/v4/avyuktjs?y=last")
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var days = (data && data.contributions) || [];
        var total = (data && data.total && data.total.lastYear) || 0;
        days.forEach(function (day) {
          var d = document.createElement("div");
          var lvl = (day && typeof day.level === "number") ? day.level : 0;
          d.className = "day level-" + lvl;
          var count = (day && day.count) || 0;
          var date = (day && day.date) || "";
          var label = count + " contribution" + (count === 1 ? "" : "s") + " on " + date;
          d.title = label;
          d.addEventListener("mouseenter", function () { showTip(d, label); });
          d.addEventListener("mouseleave", hideTip);
          grid.appendChild(d);
        });
        if (totalEl) totalEl.textContent = (total || 0).toLocaleString();
        // scroll so the most recent days (today) are visible
        grid.scrollLeft = grid.scrollWidth;
      })
      .catch(function () {
        for (var i = 0; i < 26 * 7; i++) {
          var d = document.createElement("div");
          d.className = "day level-0";
          d.title = "no data";
          grid.appendChild(d);
        }
        if (totalEl) totalEl.textContent = "—";
        grid.scrollLeft = grid.scrollWidth;
      });
  }
})();

// --- Last.fm now/last played ---
(function () {
  "use strict";
  var I18N = window.__I18N || {};
  var KEY = "326187ec09dde7ee978ef857f2783297";
  var USER = "vishalOnTop";
  var STORAGE_KEY = "vishy-lastfm-last-observed";
  var COVER_STORE_KEY = "vishy-cover-cache";
  var COVER_STORE_LIMIT = 60;
  var NO_COVER_HASH = "2a96cbd8b46e442fc41c2b86b821562f";
  var FALLBACK_COVER = "/images/cd.svg";
  var failedImages = {};
  var coverCache = {};
  var lastIdentity = null;
  var card = document.getElementById("player");
  var titleEl = document.getElementById("player-title");
  var artistEl = document.getElementById("player-artist");
  var goEl = document.getElementById("player-go");
  var coverEl = document.getElementById("cover");
  var requestNumber = 0;
  if (!card || !titleEl || !artistEl) return;

  // Last.fm returns a transparent 1x1 PNG with this hash when a track has no
  // album art. It loads "successfully", so onerror never catches it and the
  // player ends up with a blank cover and an empty blurred background.
  function isUsableImage(url) {
    return !!url && url.indexOf(NO_COVER_HASH) === -1 && !failedImages[url];
  }

  function pickImage(images) {
    if (!images || !images.length) return null;
    var want = ["extralarge", "large", "medium", "small"];
    for (var w = 0; w < want.length; w++) {
      for (var i = 0; i < images.length; i++) {
        if (images[i].size === want[w] && isUsableImage(images[i]["#text"])) return images[i]["#text"];
      }
    }
    return null;
  }

  function normalise(track) {
    return {
      name: track.name || I18N.unknown_track || "Unknown track",
      artist: (track.artist && (track.artist["#text"] || track.artist.name)) || I18N.unknown_artist || "Unknown artist",
      url: track.url || "https://www.last.fm/user/" + USER,
      image: pickImage(track.image),
      album: (track.album && (track.album["#text"] || track.album.name)) || "",
      scrobbledAt: Number(track.date && track.date.uts ? track.date.uts : 0) * 1000
    };
  }

  function identity(track) {
    return (track.artist + "\n" + track.name).toLocaleLowerCase();
  }

  function matchKey(value) {
    return (value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  }

  function primaryArtist(artist) {
    return (artist || "").split(/[,/&]|\bfeat\.?\b/i)[0].trim();
  }

  function artwork(url) {
    return url ? url.replace("100x100bb", "300x300bb") : null;
  }

  function artistMatches(wanted, candidate) {
    return wanted.length > 2 && candidate.length > 2 &&
      (candidate.indexOf(wanted) !== -1 || wanted.indexOf(candidate) !== -1);
  }

  // MusicBrainz sometimes answers 503 when it is busy; retry once before
  // giving up so a temporary hiccup does not leave the CD fallback showing.
  function fetchJSON(url, retry) {
    return fetch(url).then(function (r) {
      if ((r.status === 429 || r.status === 503) && retry !== false) {
        return new Promise(function (resolve) { setTimeout(resolve, 1200); })
          .then(function () { return fetchJSON(url, false); });
      }
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    });
  }

  // Last.fm often has no art for a scrobble. Only accept an exact title match
  // with a matching artist, so we never show artwork from a different song.
  function lookupITunesCover(track) {
    var wantedName = matchKey(track.name);
    var wantedArtist = matchKey(primaryArtist(track.artist));
    var term = track.name + " " + primaryArtist(track.artist);

    return fetchJSON("https://itunes.apple.com/search?term=" + encodeURIComponent(term) + "&entity=song&limit=10")
      .then(function (data) {
        var results = (data || {}).results || [];
        for (var i = 0; i < results.length; i++) {
          var result = results[i];
          if (
            matchKey(result.trackName) === wantedName &&
            artistMatches(wantedArtist, matchKey(result.artistName))
          ) {
            return artwork(result.artworkUrl100);
          }
        }
        return null;
      })
      .then(function (url) {
        if (url || !track.album) return url;

        // The exact song may be absent from iTunes while its album is there.
        // Using the matching release's cover is still the real album art.
        var wantedAlbum = matchKey(track.album);
        var albumTerm = track.album + " " + primaryArtist(track.artist);
        return fetchJSON("https://itunes.apple.com/search?term=" + encodeURIComponent(albumTerm) + "&entity=song&limit=25")
          .then(function (data) {
            var results = (data || {}).results || [];
            for (var i = 0; i < results.length; i++) {
              var result = results[i];
              var collection = matchKey(result.collectionName);
              if (
                artistMatches(wantedArtist, matchKey(result.artistName)) &&
                collection.length > 2 &&
                (collection.indexOf(wantedAlbum) !== -1 || wantedAlbum.indexOf(collection) !== -1)
              ) {
                return artwork(result.artworkUrl100);
              }
            }
            return null;
          });
      })
      .catch(function () { return null; });
  }

  // iTunes misses a lot of independent releases. MusicBrainz plus the Cover
  // Art Archive usually has them, and both APIs allow browser requests.
  function lookupMusicBrainzCover(track) {
    var wantedName = matchKey(track.name);
    var wantedArtist = matchKey(primaryArtist(track.artist));
    var query = 'recording:"' + track.name.replace(/"/g, "") +
      '" AND artist:"' + primaryArtist(track.artist).replace(/"/g, "") + '"';

    return fetchJSON("https://musicbrainz.org/ws/2/recording?query=" + encodeURIComponent(query) + "&fmt=json&limit=5")
      .then(function (data) {
        var recordings = (data || {}).recordings || [];
        var releaseGroupId = null;
        for (var i = 0; i < recordings.length; i++) {
          var recording = recordings[i];
          var credits = recording["artist-credit"] || [];
          var recordedArtist = matchKey(credits.length && credits[0].name);
          if (
            matchKey(recording.title) !== wantedName ||
            !artistMatches(wantedArtist, recordedArtist)
          ) continue;

          var releases = recording.releases || [];
          for (var j = 0; j < releases.length; j++) {
            var group = releases[j]["release-group"];
            if (group && group.id) { releaseGroupId = group.id; break; }
          }
          if (releaseGroupId) break;
        }
        if (!releaseGroupId) return null;

        return fetchJSON("https://coverartarchive.org/release-group/" + encodeURIComponent(releaseGroupId))
          .then(function (data) {
            var images = (data || {}).images || [];
            for (var i = 0; i < images.length; i++) {
              if (!images[i].front) continue;
              var thumbs = images[i].thumbnails || {};
              return thumbs["250"] || thumbs.small || thumbs["500"] || images[i].image || null;
            }
            return null;
          });
      })
      .catch(function () { return null; });
  }

  function readCoverStore() {
    try {
      var value = JSON.parse(localStorage.getItem(COVER_STORE_KEY));
      return value && typeof value === "object" ? value : {};
    } catch (error) {
      return {};
    }
  }

  function saveCover(id, url) {
    if (!url) return;
    try {
      var store = readCoverStore();
      store[id] = url;
      var keys = Object.keys(store);
      while (keys.length > COVER_STORE_LIMIT) delete store[keys.shift()];
      localStorage.setItem(COVER_STORE_KEY, JSON.stringify(store));
    } catch (error) { /* optional cache */ }
  }

  function lookupCover(track) {
    var id = identity(track);
    if (Object.prototype.hasOwnProperty.call(coverCache, id)) return Promise.resolve(coverCache[id]);

    var stored = readCoverStore()[id];
    if (stored && isUsableImage(stored)) {
      coverCache[id] = stored;
      return Promise.resolve(stored);
    }

    // Run both backup sources at once and use whichever finds a cover first.
    return new Promise(function (resolve) {
      var pending = 2;
      var settled = false;
      function finish(url) {
        if (settled) return;
        if (url) {
          settled = true;
          coverCache[id] = url;
          saveCover(id, url);
          resolve(url);
          return;
        }
        if (--pending === 0) {
          settled = true;
          coverCache[id] = null;
          resolve(null);
        }
      }
      lookupITunesCover(track).then(finish, function () { finish(null); });
      lookupMusicBrainzCover(track).then(finish, function () { finish(null); });
    });
  }

  function readRemembered() {
    try {
      var value = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!value || !value.name || !value.artist) return null;
      // Covers cached before the placeholder fix may still hold the blank image.
      if (!isUsableImage(value.image)) value.image = null;
      return value;
    } catch (error) {
      return null;
    }
  }

  function remember(track, observedAt) {
    var value = {
      name: track.name,
      artist: track.artist,
      url: track.url,
      image: track.image,
      album: track.album || "",
      observedAt: observedAt || track.scrobbledAt || Date.now()
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch (error) { /* optional cache */ }
    return value;
  }

  function updateMarquee(container, el) {
    if (!container || !el) return;
    container.classList.remove("overshoot-row");
    container.style.removeProperty("--text-width");
    container.style.removeProperty("--container-width");
    // measure after the new text has been painted
    requestAnimationFrame(function () {
      var textWidth = el.scrollWidth;
      var containerWidth = container.clientWidth;
      if (textWidth > containerWidth + 2) {
        container.classList.add("overshoot-row");
        container.style.setProperty("--text-width", String(textWidth));
        container.style.setProperty("--container-width", String(containerWidth));
      }
    });
  }

  function renderCover(track) {
    if (!coverEl) return;

    var showFallback = function () {
      coverEl.onerror = null;
      if (coverEl.getAttribute("src") !== FALLBACK_COVER) coverEl.src = FALLBACK_COVER;
      card.classList.remove("has-cover");
      card.style.removeProperty("--blurnail");
    };

    if (track.image && !failedImages[track.image]) {
      var requested = track.image;
      coverEl.onerror = function () {
        failedImages[requested] = true;
        showFallback();
      };
      if (coverEl.getAttribute("src") !== requested) coverEl.src = requested;
      card.classList.add("has-cover");
      card.style.setProperty("--blurnail", 'url("' + requested + '")');
      return;
    }

    showFallback();
    if (!track.image) resolveCover(track);
  }

  function resolveCover(track) {
    var id = identity(track);
    lookupCover(track).then(function (url) {
      if (!url || lastIdentity !== id || track.image === url) return;
      track.image = url;
      remember(track, track.observedAt);
      renderCover(track);
    });
  }

  function render(track, playing) {
    lastIdentity = identity(track);
    titleEl.textContent = track.name;
    artistEl.textContent = track.artist;
    card.classList.toggle("playing", playing);
    if (goEl) goEl.href = track.url;

    updateMarquee(titleEl.parentElement, titleEl);
    updateMarquee(artistEl.parentElement, artistEl);
    renderCover(track);
  }

  function refresh() {
    if (document.hidden) return;
    var thisRequest = ++requestNumber;
    fetch(
      "https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks" +
        "&user=" + encodeURIComponent(USER) +
        "&api_key=" + KEY + "&format=json&limit=2&_=" + Date.now(),
      { cache: "no-store" }
    )
      .then(function (r) { if (!r.ok) throw new Error("fm " + r.status); return r.json(); })
      .then(function (data) {
        if (thisRequest !== requestNumber) return;
        var tracks = ((data || {}).recenttracks || {}).track || [];
        var raw = Array.isArray(tracks) ? tracks[0] : tracks;
        if (!raw) return;

        var playing = raw["@attr"] && raw["@attr"].nowplaying === "true";
        var latest = normalise(raw);
        var remembered = readRemembered();

        if (playing) {
          remembered = remember(latest, Date.now());
          render(remembered, true);
          return;
        }

        // Last.fm can briefly return the previous scrobble after playback stops.
        // Keep the track we actually observed playing until an equal or newer
        // scrobble reaches the API.
        if (
          remembered &&
          identity(remembered) !== identity(latest) &&
          (!latest.scrobbledAt || latest.scrobbledAt < remembered.observedAt)
        ) {
          render(remembered, false);
          return;
        }

        remembered = remember(latest, latest.scrobbledAt || Date.now());
        render(remembered, false);
      })
      .catch(function () { /* retain the last successfully rendered state */ });
  }

  // Paint the last known state immediately instead of waiting for Last.fm.
  var remembered = readRemembered();
  if (remembered) render(remembered, false);
  refresh();
  setInterval(refresh, 5000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) refresh();
  });
})();

// Blog images expand in a native dialog without changing the article layout.
(function () {
  var dialog = document.getElementById("article-lightbox");
  var expanded = document.getElementById("article-lightbox-image");
  if (!dialog || !expanded || typeof dialog.showModal !== "function") return;

  document.querySelectorAll("article figure img, article > p > img").forEach(function (image) {
    image.setAttribute("data-lightbox", "");
    image.setAttribute("tabindex", "0");
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", (image.alt || "Article image") + " — open full size");

    function openImage() {
      expanded.src = image.currentSrc || image.src;
      expanded.alt = image.alt || "";
      dialog.showModal();
    }

    image.addEventListener("click", openImage);
    image.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openImage();
      }
    });
  });

  dialog.querySelector(".article-lightbox-close").addEventListener("click", function () {
    dialog.close();
  });
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });
})();

// --- Status Cafe: live fetch + tick ---
(function () {
  "use strict";
  var content = document.getElementById("statuscafe-content");
  var timeAgo = document.getElementById("statuscafe-time-ago");
  var face = document.getElementById("statuscafe-face");
  if (!content || !timeAgo || !face) return;
  var feedUrl = "https://status.cafe/users/avyuktjs.atom";
  var published = null;

  function renderAgo() {
    if (!published) return;
    var secs = Math.floor((Date.now() - published) / 1000);
    var text;
    if (secs < 60) text = "just now";
    else if (secs < 3600) { var m = Math.floor(secs / 60); text = m + (m === 1 ? " minute ago" : " minutes ago"); }
    else if (secs < 86400) { var h = Math.floor(secs / 3600); text = h + (h === 1 ? " hour ago" : " hours ago"); }
    else if (secs < 2592000) { var d = Math.floor(secs / 86400); text = d + (d === 1 ? " day ago" : " days ago"); }
    else { var mo = Math.floor(secs / 2592000); text = mo + (mo === 1 ? " month ago" : " months ago"); }
    timeAgo.textContent = text;
  }

  function refresh() {
    fetch(feedUrl, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(new Error("fetch failed")); })
      .then(function (xml) {
        var doc = new DOMParser().parseFromString(xml, "application/xml");
        var entry = doc.querySelector("entry");
        if (!entry) return;
        var c = entry.querySelector("content");
        var t = entry.querySelector("title");
        var p = entry.querySelector("published");
        var body = (c && c.textContent) ? c.textContent.trim() : "";
        var title = (t && t.textContent) ? t.textContent.trim() : "";
        var faceToken = title.split(/\s+/)[1] || "🙂";
        var when = p ? Date.parse(p.textContent) : NaN;
        if (body) content.textContent = body;
        face.textContent = faceToken;
        if (!isNaN(when)) {
          published = when;
          timeAgo.setAttribute("data-published", new Date(when).toISOString());
          renderAgo();
        }
      })
      .catch(function () {
        /* leave whatever was there (SSR content, or keep "Loading…") */
      });
  }

  refresh();
  setInterval(renderAgo, 30000);
  // Poll the feed every 2 minutes so open tabs surface new statuses
  setInterval(refresh, 120000);
})();
