/* Year-at-a-glance calendar strip with per-day events. No dependencies. */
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
  var DAYS_FULL = {
    en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    es: ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"],
    hi: ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार"],
    ja: ["月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"]
  };

  var lang = document.documentElement.lang || "en";
  if (!Object.prototype.hasOwnProperty.call(MONTHS, lang)) lang = "en";
  var months = MONTHS[lang];
  var daysFull = DAYS_FULL[lang];
  var calendarEvents = window.CAL_EVENTS || [];

  var titleEl = document.getElementById("cal-title");
  var monthLabelEl = document.getElementById("cal-month-label");
  var stripEl = document.getElementById("cal-strip");
  var statusEl = document.getElementById("cal-status");
  var eventsDateEl = document.getElementById("cal-events-date");
  var eventsListEl = document.getElementById("cal-events-list");
  var prevBtn = document.getElementById("cal-prev");
  var nextBtn = document.getElementById("cal-next");
  var todayBtn = document.getElementById("cal-today");
  if (!titleEl || !stripEl || !statusEl || !eventsDateEl || !eventsListEl) return;

  var noEventsText = eventsListEl.getAttribute("data-no-events") || "Nothing on this day.";

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var state = { selected: today };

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

  function eventsFor(date) {
    var month = date.getMonth() + 1;
    var day = date.getDate();
    var year = date.getFullYear();
    return calendarEvents.filter(function (event) {
      if (!event || !event.month || !event.day) return false;
      if (event.year) {
        return event.year === year && event.month === month && event.day === day;
      }
      return event.month === month && event.day === day;
    });
  }

  function readHash() {
    var match = /^#(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(window.location.hash || "");
    if (!match) return;
    var year = parseInt(match[1], 10);
    var month = parseInt(match[2], 10) - 1;
    var day = parseInt(match[3], 10);
    if (year >= 100 && year <= 9999 && month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      state.selected = new Date(year, month, day);
    }
  }

  function writeHash() {
    if (!window.history || !window.history.replaceState) return;
    var date = state.selected;
    window.history.replaceState(null, "", "#" + date.getFullYear() + "-" +
      pad(date.getMonth() + 1) + "-" + pad(date.getDate()));
  }

  function renderEvents() {
    var date = state.selected;
    var events = eventsFor(date);
    eventsDateEl.textContent = longDate(date);
    var items = document.createDocumentFragment();

    if (!events.length) {
      var empty = document.createElement("li");
      empty.className = "cal-events-empty";
      empty.textContent = noEventsText;
      items.appendChild(empty);
    } else {
      events.forEach(function (event) {
        var item = document.createElement("li");
        item.className = "cal-event";
        var title = document.createElement("strong");
        title.textContent = event.title || "";
        var kind = document.createElement("span");
        kind.className = "cal-event-kind";
        kind.textContent = event.kind || "Event";
        item.appendChild(title);
        item.appendChild(kind);
        if (event.note) {
          var note = document.createElement("span");
          note.className = "cal-event-note";
          note.textContent = event.note;
          item.appendChild(note);
        }
        items.appendChild(item);
      });
    }
    eventsListEl.replaceChildren(items);
  }

  function makeDay(year, month, day) {
    var date = new Date(year, month, day);
    var button = document.createElement("button");
    button.type = "button";
    button.className = "cal-day";
    button.textContent = String(day);
    button.setAttribute("data-month", String(month + 1));
    button.setAttribute("data-day", String(day));
    var events = eventsFor(date);
    button.setAttribute("aria-label", events.length
      ? longDate(date) + ": " + events[0].title
      : longDate(date));
    if (events.length) button.classList.add("has-event");
    if (sameDay(date, today)) button.classList.add("is-today");
    if (sameDay(date, state.selected)) button.classList.add("is-selected");

    button.addEventListener("click", function () {
      state.selected = date;
      render();
      writeHash();
    });
    return button;
  }

  function render() {
    var year = state.selected.getFullYear();
    titleEl.textContent = String(year);
    if (monthLabelEl) monthLabelEl.textContent = months[state.selected.getMonth()];

    var rows = document.createDocumentFragment();
    for (var month = 0; month < 12; month++) {
      var row = document.createElement("div");
      row.className = "cal-row";
      if (month === state.selected.getMonth()) row.classList.add("is-current");

      var label = document.createElement("span");
      label.className = "cal-row-label";
      label.textContent = months[month].slice(0, 3);
      row.appendChild(label);

      var days = document.createElement("div");
      days.className = "cal-row-days";
      var count = daysInMonth(year, month);
      for (var day = 1; day <= count; day++) {
        days.appendChild(makeDay(year, month, day));
      }
      row.appendChild(days);
      rows.appendChild(row);
    }
    stripEl.replaceChildren(rows);

    statusEl.textContent = longDate(state.selected);
    renderEvents();
  }

  function shiftYear(amount) {
    var date = state.selected;
    state.selected = new Date(date.getFullYear() + amount, date.getMonth(), date.getDate());
    render();
    writeHash();
  }

  function goToday() {
    state.selected = today;
    render();
    writeHash();
  }

  if (prevBtn) prevBtn.addEventListener("click", function () { shiftYear(-1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { shiftYear(1); });
  if (todayBtn) todayBtn.addEventListener("click", goToday);

  root.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") { shiftYear(-1); event.preventDefault(); }
    else if (event.key === "ArrowRight") { shiftYear(1); event.preventDefault(); }
    else if (event.key === "t" || event.key === "T") { goToday(); event.preventDefault(); }
  });

  readHash();
  render();
  writeHash();
})();
