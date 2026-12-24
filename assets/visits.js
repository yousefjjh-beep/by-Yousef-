/* Visit counter (GoatCounter). GitHub Pages copy only: it does nothing on the Claude page or on a local copy.
   Counts the register as "/" and each view as "/<view id>", once per visitor per view within 8 hours.
   No cookies, nothing stored about the visitor; GoatCounter keeps totals, with the country.
   Numbers: https://built-by-yousef.goatcounter.com
   To leave your own visits out, open …/by-Yousef-/#toggle-goatcounter once in your browser. */
(function(){
  if(!/\.github\.io$/.test(location.hostname)) return;
  const at = document.currentScript.src;
  let last = null;
  function hit(){
    const id = location.hash.replace(/^#/, ''), r = ROUTES.get(id), path = r ? '/' + id : '/';
    if(path === last) return;
    const first = last === null; last = path;
    const data = { path, title: r ? r.p.title + (r.p.views.length > 1 ? ' · ' + r.v.label : '') : 'Built by Yousef' };
    if(!first) data.referrer = ''; /* moving around inside the site is not a new source */
    window.goatcounter.count(data);
  }
  window.goatcounter = { no_onload:true, endpoint:'https://built-by-yousef.goatcounter.com/count' };
  const s = document.createElement('script'); s.async = true; s.src = new URL('count.js', at).href;
  s.onload = ()=>{
    const start = ()=>{ if(document.visibilityState === 'hidden') return; document.removeEventListener('visibilitychange', start); hit(); addEventListener('hashchange', hit); };
    document.addEventListener('visibilitychange', start); start();
  };
  document.head.appendChild(s);
})();
