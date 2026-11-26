// age.js — live decimal age (DOB 2011-07-07 Asia/Kolkata) + clocks
// The age uses a daudix.one-style odometer: each digit is a rolling column.
(function () {
  const dob = new Date('2011-07-07T00:00:00+05:30').getTime();
  const ageEl = document.getElementById('age');
  const timeEls = [document.getElementById('local-time'), document.getElementById('local-time-2')];
  const footEl = document.getElementById('footer-clock');

  // Roll from the middle outward so the digits cascade on hover.
  const delays = [0.95, 0.75, 0.6, 0.48, 0.4, 0.38, 0.4, 0.5, 0.65, 0.85];
  let lastValue = '';
  let pendingValue = '';
  let hovering = false;

  function digitColumn(digit, delay) {
    const col = document.createElement('span');
    col.className = 'char digit';
    col.style.setProperty('--delay', `${delay}s`);
    const start = Number(digit);
    for (let step = 0; step <= 10; step++) {
      const span = document.createElement('span');
      span.textContent = String((start + step) % 10);
      if (step === 0 || step === 10) {
        span.className = 'true';
      } else {
        span.setAttribute('aria-hidden', 'true');
      }
      col.appendChild(span);
    }
    return col;
  }

  function renderAge(value) {
    const fragment = document.createDocumentFragment();
    let digitIndex = 0;
    for (const char of value) {
      if (char >= '0' && char <= '9') {
        fragment.appendChild(digitColumn(char, delays[digitIndex] || 0.4));
        digitIndex += 1;
      } else {
        const dot = document.createElement('span');
        dot.className = 'char dot';
        dot.textContent = char;
        fragment.appendChild(dot);
      }
    }
    ageEl.replaceChildren(fragment);
    lastValue = value;
  }

  if (ageEl) {
    ageEl.addEventListener('mouseenter', () => { hovering = true; });
    ageEl.addEventListener('mouseleave', () => {
      hovering = false;
      if (pendingValue && pendingValue !== lastValue) renderAge(pendingValue);
    });
  }

  function tickAge() {
    if (!ageEl) return;
    const value = ((Date.now() - dob) / (365.2425 * 24 * 3600 * 1000)).toFixed(8);
    if (value === lastValue) return;
    // Don't rebuild the columns mid-roll; render the newest value on mouseleave.
    if (hovering) {
      pendingValue = value;
      return;
    }
    renderAge(value);
  }

  function tickClocks() {
    const now = new Date();
    const ist = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata',
    }).format(now);
    timeEls.forEach((el) => { if (el) el.textContent = ist; });
    if (footEl) footEl.textContent = now.toUTCString().slice(0, 25) + ' (UTC)';
  }

  tickAge();
  setInterval(tickAge, 250);
  tickClocks();
  setInterval(tickClocks, 1000);
})();
