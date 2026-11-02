// theme-toggle: auto / light / dark / frutiger (Axenide-style, rebuilt)
(function(){
  const KEY='avyukt-theme'; const root=document.documentElement;
  const saved=localStorage.getItem(KEY)||'auto';
  function apply(v){
    const sys=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
    root.setAttribute('data-theme', v==='auto'?sys:v);
  }
  apply(saved);
  document.addEventListener('click',e=>{
    if(e.target.closest('#theme-toggle')){
      const order=['auto','light','dark','frutiger'];
      const cur=localStorage.getItem(KEY)||'auto';
      const next=order[(order.indexOf(cur)+1)%order.length];
      localStorage.setItem(KEY,next); apply(next);
      const b=document.getElementById('theme-label'); if(b)b.textContent=next;
    }
    if(e.target.closest('#expand-sidebar-btn')) document.body.classList.toggle('sidebar-open');
  });
})();
