/* Approved 2 Jan 2027: a contact button in a bar that stays on top, a WhatsApp button, a contact section
   at the end, and a colour for each type. Both languages stay side by side; the rest is in the private draft. */
(function(){
 const home=$('#home'), wa='https://wa.me/966505599896?text='+encodeURIComponent('السلام عليكم، بخصوص موقعك Built by Yousef');
 const bar=document.createElement('nav');bar.id='top';bar.setAttribute('aria-label','Site');
 bar.innerHTML='<a class="name" href="#home"><span lang="ar" dir="rtl">يوسف بن جبارهـ</span></a><span class="sp"></span><a class="wk" href="#works">Works <span lang="ar">الأعمال</span></a><a class="cta" href="#talk">Contact <span lang="ar">تواصل</span></a>';
 home.before(bar);
 $('#regH').parentElement.id='works';
 const talk=document.createElement('section');talk.className='talk';talk.id='talk';
 talk.innerHTML='<div><h2><span class="e">Get in touch</span><span lang="ar" dir="rtl">نتواصل؟</span></h2><div class="two"><p>A note on a project, a question about an idea, or permission to use something here. Write to me directly.</p><p lang="ar" dir="rtl">ملاحظة على مشروع، أو سؤال عن فكرة، أو إذن باستخدام شيء من الموقع. أرسل لي مباشرة.</p></div></div><div class="go2"><a class="w" href="'+wa+'" target="_blank" rel="noopener"><span>WhatsApp <span lang="ar">واتساب</span></span><span aria-hidden="true">→</span></a><a href="https://x.com/yousefJhar" target="_blank" rel="noopener"><span>X</span><bdi>@yousefJhar</bdi></a></div>';
 home.querySelector('footer').before(talk);
 const f=document.createElement('a');f.id='wa';f.href=wa;f.target='_blank';f.rel='noopener';f.setAttribute('aria-label','Contact on WhatsApp · تواصل واتساب');
 f.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2A9.7 9.7 0 0 0 3.7 17l-1.4 4.9 5-1.3A9.7 9.7 0 1 0 12 2.2zm0 1.8a7.9 7.9 0 1 1-4.2 14.6l-.4-.2-2.6.7.7-2.5-.2-.4A7.9 7.9 0 0 1 12 4zM8.6 7.6c-.2 0-.5 0-.7.3-.3.3-1 .9-1 2.2s1 2.600 1.100 2.800c.1.2 1.900 3 4.700 4.100 2.300.9 2.800.7 3.300.7.5-.1 1.600-.7 1.800-1.300.2-.6.2-1.200.2-1.300-.1-.1-.3-.2-.5-.3l-1.900-.9c-.3-.1-.5-.1-.7.1l-.8 1.100c-.2.2-.3.2-.6.1-.3-.2-1.200-.4-2.200-1.400-.8-.7-1.400-1.600-1.500-1.900-.2-.3 0-.4.1-.6l.5-.5.3-.5v-.5l-.9-2c-.2-.5-.4-.5-.6-.5z"/></svg>';document.body.append(f);
 /* plain hash links would be read as project addresses, so these scroll by hand */
 bar.querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const k=a.getAttribute('href').slice(1);k==='home'?scrollTo(0,0):document.getElementById(k).scrollIntoView({block:'start'})}));
 function colour(){document.querySelectorAll('#projects .cat-h').forEach(h=>{const c='c-'+h.id.slice(4);h.classList.add(c);for(let a=h.nextElementSibling;a&&a.matches('article');a=a.nextElementSibling)a.classList.add(c)});
  document.querySelectorAll('#filters .chip').forEach(b=>{const t=b.querySelector('b').textContent.trim().toLowerCase(),c=CATS.find(c=>c.name.toLowerCase()===t);if(c)b.classList.add('c-'+c.key)})}
 /* the name in the bar of an open project takes its type's colour too */
 const V=$('#viewer');function bar2(){const r=ROUTES.get(location.hash.slice(1));CATS.forEach(c=>V.classList.toggle('c-'+c.key,!!r&&r.p.cat===c.key))}
 addEventListener('hashchange',bar2);bar2();
 $('#filters').addEventListener('click',colour);colour();
})();
