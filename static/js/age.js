// age.js — live decimal age (DOB 2011-07-07 Asia/Kolkata) + clocks
(function(){
  const dob = new Date('2011-07-07T00:00:00+05:30').getTime();
  const ageEl = document.getElementById('age');
  const timeEls = [document.getElementById('local-time'), document.getElementById('local-time-2')];
  const footEl = document.getElementById('footer-clock');

  function tickAge(){
    if(!ageEl) return;
    const yrs = (Date.now() - dob) / (365.2425 * 24 * 3600 * 1000);
    ageEl.textContent = yrs.toFixed(8);
  }
  function tickClocks(){
    const now = new Date();
    const ist = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(now);
    timeEls.forEach(el => { if(el) el.textContent = ist; });
    if(footEl) footEl.textContent = now.toUTCString().slice(0,25) + ' (UTC)';
  }
  tickAge(); setInterval(tickAge, 250);
  tickClocks(); setInterval(tickClocks, 1000);
})();