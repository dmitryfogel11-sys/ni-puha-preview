(()=>{
 const $=selector=>document.querySelector(selector);
 const menu=$('#mobile-menu');
 const menuNav=menu.querySelector('nav');
 document.querySelectorAll('.header .nav a').forEach(item=>menuNav.append(item.cloneNode(true)));
 menuNav.insertAdjacentHTML('beforeend','<a href="gift-preview.html#passes">Абонементы</a><a href="#faq">Частые вопросы</a>');
 const mobile=matchMedia('(max-width:950px)');
 $('.menu-toggle').onclick=()=>menu.showModal();
 menu.onclick=e=>{
   if(e.target===menu||e.target.closest('a'))menu.close();
 };
 const title=document.title;
 function refresh(){
   const key=location.hash||'#home';
   const current=Array.from(menuNav.children).find(a=>a.hash===key);
   for(const a of menuNav.children){
     if(a===current)a.setAttribute('aria-current','page');
     else a.removeAttribute('aria-current');
   }
   document.title=current && key!=='#home'?current.textContent+' — Ни пуха ни пера':title;
   if(menu.open)menu.close();
 }
 refresh();
 addEventListener('hashchange',refresh);
 mobile.addEventListener('change',()=>menu.close());
 document.querySelectorAll('dialog:not(#mobile-menu)').forEach(dialog=>{
   dialog.addEventListener('click',e=>{
     if(e.target!==dialog)return;
     const r=dialog.getBoundingClientRect();
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
   });
 });
 // Сохраняем один источник цен для всех размеров экрана.
 function switcher(container,items,names,label,initial=0){
   const controls=document.createElement('div');
   controls.className='mobile-options';
   controls.setAttribute('role','group');
   controls.setAttribute('aria-label',label);
   container.before(controls);
   const buttons=items.map((item,i)=>{
     const button=document.createElement('button');
     button.textContent=names[i];
     button.type='button';
     controls.append(button);
     button.onclick=()=>{choose(i);
     const pinned=parseFloat(getComputedStyle(controls).top)||0;
     if(controls.getBoundingClientRect().top<=pinned+8){
       // Scroll to the new content without reintroducing the offers above the sticky tabs.
       window.scrollTo({top:Math.max(0,scrollY+container.getBoundingClientRect().top-pinned-controls.offsetHeight-12),behavior:'instant'});
     }};
     return button;
   });
   function choose(n){
     items.forEach((item,i)=>{
       item.classList.toggle('phone-inactive',i!==n);
       buttons[i].setAttribute('aria-pressed',String(i===n));
     });
   }
   controls.selectIndex=choose;
   choose(Math.max(0,initial));
 }
 const query=new URLSearchParams(location.search);
 const grid=$('#price .p26-grid');
 // Keep one set of promotion links and match DOM order to the reading order.
 const promos=$('#price .p26-promos');
 function placePromos(){
   if(mobile.matches)(grid.previousElementSibling?.classList.contains('mobile-options')?grid.previousElementSibling:grid).before(promos);
   else grid.after(promos);
 }
 placePromos();
 mobile.addEventListener('change',placePromos);
 switcher(grid,[grid.querySelector('.v28-zone-column'),grid.querySelector('.p26-complex')],['Отдельные зоны','Комплексы'],'Раздел прайса',query.get('view')==='sets'?1:0);
 const catalog=$('.gc-body');
 const cards=Array.from(catalog.children);
 switcher(catalog,cards,cards.map(c=>c.querySelector('b').textContent),'Выбери комплекс',['S','M','L','XL'].indexOf(query.get('set')));
 switcher($('.care-panels'),Array.from($('.care-panels').children),['До процедуры','После процедуры'],'Этап ухода');
})();
document.querySelectorAll('.mobile-options').forEach(group=>{
 group.addEventListener('click',event=>{
   const button=event.target.closest('button');
   if(!button)return;
   const url=new URL(location.href);
   if(group.closest('#gift'))url.searchParams.set('set',button.textContent.replace(/^SET\s*/,''));
   else if(group.closest('#price'))url.searchParams.set('view',button===group.firstElementChild?'zones':'sets');
   else if(group.closest('#prep'))url.searchParams.set('care',button===group.firstElementChild?'before':'after');
   else return;
   // file: only permits changes to the fragment in some desktop browsers.
   const state={...history.state,phoneY:scrollY,selection:url.search};
   try{history.replaceState(state,'',location.protocol==='file:'?location.href:url);}catch{/* Embedded previews can restrict history updates. */}
 });
});
(()=>{
 const header=document.querySelector('body>.header');
 const home=document.querySelector('.phone-home');
 const menu=document.querySelector('#mobile-menu');
 const media=matchMedia('(max-width:950px)');
 const sections=[...document.querySelectorAll('main>.section:not(#passes)')];
 const target=hash=>sections.find(el=>'#'+el.id===hash);
 const offer=document.querySelector('.feed-deal');
 const set=document.querySelector('#price .p26-set');
 offer.querySelector('p').textContent=set.querySelector('p').textContent;
 offer.querySelector('strong').textContent=set.querySelector('.v31-option strong').textContent;
 offer.querySelector('.feed-saving').textContent='По отдельности '+set.querySelector('del').textContent+set.querySelector('.v31-option small').lastChild.textContent;
 header.insertAdjacentHTML('beforeend','<a class="to-top" href="#home" aria-label="На главную"></a><a class="topic-book" href="https://dikidi.ru/2139200">Запись →</a>');
 home.insertAdjacentHTML('beforeend','<a href="#offer-title" class="scroll-cue" aria-label="К предложению студии"></a>');
 document.querySelector('main').insertAdjacentHTML('beforeend','<nav class="topic-end" aria-label="Конец раздела"><a href="#home">← На главную</a><a href="https://dikidi.ru/2139200">Записаться →</a></nav>');
 menu.addEventListener('close',()=>menu.querySelector('nav').scrollTop=0);
 const cue=home.querySelector('.scroll-cue');
 cue.onclick=e=>{
   e.preventDefault();
   document.querySelector('.home-feed').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 function update(){
   document.body.classList.toggle('reading',media.matches&&(document.body.classList.contains('topic')||scrollY>home.offsetHeight*.6));
 }
 function jump(){
   if(!media.matches)return;
   for(const d of document.querySelectorAll('dialog[open]'))d.close();
   const block=target(location.hash);
   const params=new URLSearchParams(history.state?.selection??location.search);
   const controls=block?.querySelector('.mobile-options');
   if(controls){
     const key=block.id==='gift'?['S','M','L','XL'].indexOf(params.get('set')):block.id==='price'?Number(params.get('view')==='sets'):Number(params.get('care')==='after');
     controls.selectIndex(Math.max(0,key));
   }
   const top=history.state?.phoneY||0;
   scrollTo({top,behavior:'instant'});
   update();
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(!media.matches||!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)return;
   const block=target(a.hash);
   if(a.hash!=='#home'&&!block)return;
   e.preventDefault();
   menu.close();
   if(a.hash!==location.hash){
     try{history.replaceState({...history.state,phoneY:scrollY},'');}catch{/* Embedded previews can restrict history updates. */}
     const next=new URL(location.href);
     for(const key of ['view','set','care','mode'])next.searchParams.delete(key);
     next.hash=a.hash;
     const local=location.protocol==='file:';
     try{history.pushState(local?{selection:next.search}:null,'',local?a.hash:next);}catch{location.hash=a.hash;return}
     dispatchEvent(new HashChangeEvent('hashchange'));
   }else{
     scrollTo({top:0,behavior:'instant'});
     update();
   }
   const focus=block||home;
   focus.tabIndex=-1;
   focus.focus({preventScroll:true});
 });
 addEventListener('scroll',update,{passive:true});
 // При возврате между URL с разными query WebKit может послать только popstate.
 addEventListener('popstate',()=>{
   if(!media.matches)return;
   dispatchEvent(new HashChangeEvent('hashchange'));
   const url=location.href, y=history.state?.phoneY;
   if(y!==undefined)requestAnimationFrame(()=>{
     if(url===location.href)scrollTo({top:y,behavior:'instant'});
   });
 });
 addEventListener('hashchange',jump);
 media.addEventListener('change',jump);
 addEventListener('pageshow',update);
 jump();
})();
