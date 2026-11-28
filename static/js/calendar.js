/* Minimal monochrome calendar. No dependencies, no events — just days. */
(function () {
  "use strict";

  var root = document.getElementById("calendar");
  if (!root) return;

  var MONTHS = {
    en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
    ja: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]
  };
  /* Weeks start on Monday. */
  var DAYS_SHORT = {
    en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    es: ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"],
    hi: ["सोम", "मंग", "बुध", "गुरु", "शुक्र", "शनि", "रवि"],
    ja: ["月", "火", "水", "木", "金", "土", "日"]
  };
  var DAYS_FULL = {
    en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    es: ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"],
    hi: ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार"],
    ja: ["月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"]
  };

  var lang = document.documentElement.lang || "en";
  if (!Object.prototype.hasOwnProperty.call(MONTHS, lang)) lang = "en";
  var months = MONTHS[lang];
  var daysShort = DAYS_SHORT[lang];
  var daysFull = DAYS_FULL[lang];

  var titleEl = document.getElementById("cal-title");
  var weekdaysEl = document.getElementById("cal-weekdays");
  var bodyEl = document.getElementById("cal-body");
  var statusEl = document.getElementById("cal-status");
  var prevBtn = document.getElementById("cal-prev");
  var nextBtn = document.getElementById("cal-next");
  var todayBtn = document.getElementById("cal-today");
  if (!titleEl || !weekdaysEl || !bodyEl || !statusEl) return;

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var state = { year: today.getFullYear(), month: today.getMonth(), selected: today };

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function mondayIndex(date) {
    return (date.getDay() + 6) % 7;
  }

  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function sameDay(a, b) {
    return !!a && !!b &&
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function longDate(date) {
    return daysFull[mondayIndex(date)] + " " + date.getDate() + " " +
      months[date.getMonth()] + " " + date.getFullYear();
  }

  function readHash() {
    var match = /^#(\d{4})-(\d{1,2})$/.exec(window.location.hash || "");
    if (!match) return;
    var year = parseInt(match[1], 10);
    var month = parseInt(match[2], 10) - 1;
    if (year >= 100 && year <= 9999 && month >= 0 && month <= 11) {
      state.year = year;
      state.month = month;
    }
  }

  function writeHash() {
    if (!window.history || !window.history.replaceState) return;
    window.history.replaceState(null, "", "#" + state.year + "-" + pad(state.month + 1));
  }

  function makeDay(date) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "cal-day";
    button.textContent = String(date.getDate());
    button.setAttribute("aria-label", longDate(date));
    if (date.getMonth() !== state.month || date.getFullYear() !== state.year) {
      button.classList.add("is-muted");
    }
    if (sameDay(date, today)) {
      button.classList.add("is-today");
      button.setAttribute("aria-current", "date");
    }
    if (sameDay(date, state.selected)) button.classList.add("is-selected");

    button.addEventListener("click", function () {
      state.selected = date;
      state.year = date.getFullYear();
      state.month = date.getMonth();
      render();
      writeHash();
    });
    return button;
  }

  function render() {
    titleEl.textContent = months[state.month] + " " + state.year;

    var header = document.createDocumentFragment();
    for (var w = 0; w < 7; w++) {
      var th = document.createElement("th");
      th.scope = "col";
      th.abbr = daysFull[w];
      th.textContent = daysShort[w];
      header.appendChild(th);
    }
    weekdaysEl.replaceChildren(header);

    var leading = mondayIndex(new Date(state.year, state.month, 1));
    var total = Math.ceil((leading + daysInMonth(state.year, state.month)) / 7) * 7;
    var start = new Date(state.year, state.month, 1 - leading);

    var rows = document.createDocumentFragment();
    for (var i = 0; i < total; i += 7) {
      var tr = document.createElement("tr");
      for (var j = 0; j < 7; j++) {
        var td = document.createElement("td");
        var date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i + j);
        td.appendChild(makeDay(date));
        tr.appendChild(td);
      }
      rows.appendChild(tr);
    }
    bodyEl.replaceChildren(rows);

    statusEl.textContent = longDate(state.selected);
  }

  function shift(amount) {
    var first = new Date(state.year, state.month + amount, 1);
    state.year = first.getFullYear();
    state.month = first.getMonth();
    render();
    writeHash();
  }

  function goToday() {
    state.year = today.getFullYear();
    state.month = today.getMonth();
    state.selected = today;
    render();
    writeHash();
  }

  if (prevBtn) prevBtn.addEventListener("click", function () { shift(-1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { shift(1); });
  if (todayBtn) todayBtn.addEventListener("click", goToday);

  root.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") { shift(-1); event.preventDefault(); }
    else if (event.key === "ArrowRight") { shift(1); event.preventDefault(); }
    else if (event.key === "t" || event.key === "T") { goToday(); event.preventDefault(); }
  });

  readHash();
  render();
  writeHash();
})();
