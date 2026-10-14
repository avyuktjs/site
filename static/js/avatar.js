// avatar.js — polaroid parallax tilt
(function(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pol = document.querySelector("#polaroid");
  if(!pol) return;
  pol.addEventListener("pointermove", e => {
    const r = pol.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - r.left)/r.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - r.top)/r.height, 0), 1);
    pol.style.rotate = `${(x - 0.5) * 3}deg`;
  });
  pol.addEventListener("pointerleave", () => { pol.style.rotate = "0deg"; });
})();
