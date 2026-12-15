(()=>{
 const booking = 'https://dikidi.ru/2139200';
 const telegram = 'https://t.me/byNipuxaNipera_laser';
 const plane = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path fill="currentColor" d="M21.98 4.59c.24-1.11-.39-1.56-1.28-1.23L2.79 10.27c-1.19.46-1.17 1.12-.2 1.42l4.6 1.44 10.67-6.74c.5-.3.95-.14.57.2l-8.65 7.8-.33 4.75c.49 0 .71-.23.98-.5l2.26-2.2 4.7 3.48c.87.48 1.49.23 1.71-.81Z"/></svg>';
 function group(link,kind,label,chat){
   const wrap=document.createElement('span');
   wrap.className='pair31 '+kind;
   link.before(wrap);
   link.classList.add('di31');
   link.textContent=label;
   link.setAttribute('aria-label','Записаться в DIKIDI');
   if(!chat){
     chat=document.createElement('a');
     chat.href=telegram;
   }
   chat.title='Написать Александре в Telegram';
   chat.setAttribute('aria-label',chat.title);
   chat.classList.add('tg31');
   chat.innerHTML=plane;
   wrap.append(link,chat);
 }
 const forEach=(selector,fn)=>document.querySelectorAll(selector).forEach(fn);
 const main=document.querySelector('main#home');
 if(main){
   const laser=document.querySelector('#laser .laser-actions');
   const book=document.createElement('a');
   book.href=booking;
   laser.append(book);
   forEach('a[href="'+booking+'"]',a=>{
     if(a.closest('.footer,.gc-cost'))return;
     if(a.closest('.head-inner'))group(a,'desk31','DIKIDI ↗');
     else if(a.matches('.topic-book'))group(a,'head31','DIKIDI');
     else if(a.closest('.v31-option'))a.textContent='Записаться →';
     else if(a.closest('#laser-info'))group(a,'info31','DIKIDI ↗');
     else if(a.closest('.topic-end'))group(a,'end31','DIKIDI ↗');
     else if(a.closest('.laser-actions'))group(a,'visit31','DIKIDI ↗');
     else if(a.closest('#mobile-menu'))group(a,'menu31','Записаться в DIKIDI');
     else if(a.closest('.feed-deal'))group(a,'deal31 light31','Выбрать время в DIKIDI');
     else if(a.closest('.phone-lead,.last31,.hero-actions,.trio'))group(a,'light31','Записаться в DIKIDI');
     else group(a,'plain31','Записаться в DIKIDI');
   });
   forEach('#prep .care-head a, #contacts a[href="'+telegram+'"].outline',a=>a.insertAdjacentHTML('afterbegin',plane));
 }else{
   const chat=document.querySelector('#contact .channels .action');
   const reserve=document.querySelector('#contact .channels a[href="'+booking+'"]');
   if(chat&&reserve)group(reserve,'receipt31','Записаться в DIKIDI',chat);
   const ask=document.querySelector('#courses a[href="'+telegram+'"]');
   if(ask){
     const record=document.createElement('a');
     record.href=booking;
     ask.before(record);
     group(record,'passes31','Записаться в DIKIDI',ask);
   }
 }
})();
