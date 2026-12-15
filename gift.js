'use strict';
const prices={S:2000,M:2500,L:3000,XL:4500};
const zones={S:'Подмышки, тотальное бикини',M:'Подмышки, тотальное бикини, голени',L:'Подмышки, тотальное бикини, ноги полностью',XL:'Всё тело без ограничений'};
const key=new URLSearchParams(location.search).get('set');
const chosen=Object.hasOwn(prices,key)?key:'S';
const rub=n=>n.toLocaleString('ru-RU')+' ₽';
const find=q=>document.querySelector(q);
const params=new URLSearchParams(location.search);
const count=[3,5,8].find(n=>String(n)===params.get('count'))||1;
const title=count>1?'Подарочный абонемент':'Подарочный сертификат';
const discount={1:10,3:15,5:20,8:25};
const cost=(set,n=count)=>prices[set]*n*(100-discount[n])/100;
const personal=params.get('mode')==='self';
if(personal&&count===1){ location.replace('index.html?mode=self&set='+chosen+'#gift'); }
const description=(set,n=count)=>'SET '+set+(n>1?' · '+n+' процедур'+(n===3?'ы':''):'');
function validWish(value){
 return value.length<=64 && !/[<>@\p{Cc}\p{Cf}]|https?:|www\.|[\p{L}\d]\.[\p{L}]{2,}|(?:\d\D*){5}/iu.test(value);
}
const greetings={none:'С любовью к твоей коже',care:'С любовью и заботой о тебе!',birthday:'С днём рождения!',year:'С Новым годом!',joy:'Пусть каждый день приносит радость!'};
// The preview and the issued gift share one layout. Never print the purchase amount here.
const card=find('.keepsake');
card.innerHTML=` <div class="paper-content">
  <div class="studio"><img src="assets/feather.svg" alt="">Ни пуха ни пера</div>
  <div class="kind"></div><div class="dedication"><div class="person"></div><div class="wish"></div></div>
  <div class="details"><strong></strong><div class="included" aria-live="polite"></div></div>
 </div>`;
function showCard({recipient,set,count:n,personal:self,greeting}){
 const person=card.querySelector('.person');
 const line=self?recipient:'Для '+FirstNames.genitive(recipient);
 person.textContent=line;
 person.style.fontSize=Math.max(3.55,Math.min(12,136/Math.max(1,line.length)))+'cqw';
 card.querySelector('.wish').textContent=self?'Время для себя':greeting?.startsWith('text:')?greeting.slice(5):greetings[greeting]||greetings.none;
 card.querySelector('.kind').textContent=self?(n>1?'Абонемент':'Сертификат'):n>1?'Подарочный абонемент':'Подарочный сертификат';
 card.querySelector('.included').textContent=zones[set]||'';
 card.querySelector('strong').textContent=set?description(set,n):'Лазерная эпиляция';
}
 if(personal)document.title=(count>1?'Абонемент':'Сертификат')+' для себя · Ни пуха ни пера';
 const source=['price','passes'].includes(params.get('from'))?params.get('from'):'catalog';
 function setBack(){
   const back=find('.return');
   if(source==='price'){
     back.href='index.html?view=sets#price';
     return;
   }
   back.href=source==='passes'?'gift-preview.html?set='+chosen+'#passes':'index.html?set='+chosen+(personal?'&mode=self':'')+'#gift';
   back.textContent=source==='passes'?'← К абонементам':'← К сертификатам';
 }
if(find('.scene')){
 const start=find('button');
 const token=location.hash.slice(1);
 // A different recipient link in the same tab must start with a closed envelope.
 addEventListener('hashchange',()=>location.reload());
 const checkout=!token && params.has('checkout');
 if(token || params.has('demo'))document.body.classList.add('delivered');
 find('.intro small').textContent=title+' · пример';
 if(!token && (checkout || params.has('demo'))){
   setBack();
 }
 if(!token)showCard({recipient:'Александра',set:chosen,count,greeting:'care'});
 if(token){
   find('.intro h1').textContent='Загружаем подарок…';
   fetch('/api/gift',{headers:{Authorization:'Bearer '+token}}).then(r=>{
     if(!r.ok)throw Error();
     return r.json();
   }).then(g=>{
     find('.intro h1').textContent=g.recipient+', для тебя подарок!';
     find('.intro small').textContent='Отправитель · '+g.buyer;
     showCard(g);
     if(g.personal){
       find('.intro small').textContent=g.count>1?'Абонемент':'Сертификат';
       find('.intro h1').textContent=g.recipient+(g.count>1?', твой абонемент':', твой сертификат');

       start.textContent=g.count>1?'Открыть абонемент →':'Открыть сертификат →';
     }
     start.disabled=false;
   }).catch(()=>{find('.intro h1').textContent='Подарок недоступен. Проверь ссылку у Александры.'});
 }
 const replay=document.createElement('button');
 replay.type='button';
 replay.className='replay';
 replay.textContent='Повторить открытие';
 replay.hidden=true;
 start.after(replay);
 const query=new URLSearchParams({set:chosen,count,from:source});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const go=()=>location.replace('gift-preview.html?'+query);
 let timer;
 function openEnvelope(){
   clearTimeout(timer);
   replay.hidden=true;
   if(checkout)start.disabled=true;
   document.body.classList.remove('play');
   // Force the closed pose to render before starting another run.
   void find('.mail').offsetWidth;
   document.body.classList.add('play');
 }
 find('.insert').addEventListener('animationend',event=>{
   if(event.animationName!=='present')return;
   replay.textContent='Повторить открытие';
   replay.hidden=false;
   if(checkout)start.disabled=false;
   else if(!token && !params.has('demo'))timer=setTimeout(go,2400);
 });
 replay.onclick=openEnvelope;
 if(checkout){
   document.body.classList.add('checkout');
   find('.intro h1').textContent=description(chosen);
   start.textContent='Перейти к оформлению →';
   start.disabled=!reduced;
   if(personal){
     query.set('mode','self');
     find('.intro small').textContent=count>1?'Абонемент · пример':'Сертификат · пример';
     showCard({recipient:'Александра',set:chosen,count,personal:true});
   }
   start.onclick=go;
   if(reduced){
     // Offer the same full animation on explicit request.
     replay.textContent='Открыть с анимацией';
     replay.hidden=false;
     start.before(replay);
   }else{
     requestAnimationFrame(()=>{timer=setTimeout(openEnvelope,300)});
   }
 }else{
   start.disabled=!!token;
   start.onclick=()=>{
     if(start.disabled)return;
     start.hidden=true;
     openEnvelope();
   };
 }
}else{
 if(params.has('from'))setBack();
 const form=find('form'),select=form.elements.set;
 for(const k of Object.keys(prices)){
   select.add(new Option('SET '+k,k));
 }
 select.value=chosen;
 if(count>1){


   find('.catalog .note').textContent='Скидка '+discount[count]+'% до 15.01.2027 включительно';
   if(!params.has('from'))find('.return').href='gift-preview.html#passes';
 }
 if(personal){

   find('#name-rule').textContent='Введи имя без фамилии, например Виктория.';
   find('form h2').textContent=count>1?'Оформление абонемента':'Оформление сертификата';
   form.elements.buyer.parentNode.firstChild.nodeValue='Твоё имя';
   form.elements.buyer.parentNode.classList.add('wide');
   for(const input of [form.elements.recipient,form.elements.greeting]){
     input.parentNode.hidden=true;
     input.disabled=true;
   }
 }
 function preview(){
   const input=personal?form.elements.buyer:form.elements.recipient;
   const name=FirstNames.canonical(input.value);
   const previewLabel=find('#display-name');
   previewLabel.hidden=personal||!name;
   previewLabel.textContent=name?'На сертификате «Для '+FirstNames.genitive(name)+'»':'';
   if(count>1&&name)previewLabel.textContent='На абонементе «Для '+FirstNames.genitive(name)+'»';
   const example=!name||!input.validity.valid;
   find('#caption').textContent=example?'Пример оформления':personal?(count>1?'Твой абонемент':'Твой сертификат'):'Так получатель увидит подарок';
   showCard({recipient:example?'Александра':name,set:select.value,count,personal,greeting:form.elements.greeting.value});
 }
 const message=find('#message'), templates=find('#templates');
 function updateWish(){
   const value=message.value.trim().replace(/\s+/gu,' ');
   const invalid=!validWish(value);
   message.setCustomValidity(invalid?'Убери контакты и ссылки из поздравления.':'');
   find('#wishInfo').textContent=invalid?'Убери контакты и ссылки':message.value.length+' / 64';
   form.elements.greeting.value=value&&!invalid?'text:'+value:'none';
   preview();
 }
 message.oninput=updateWish;
 templates.onchange=()=>{
   if(!templates.value)return;
   message.value=greetings[templates.value];
   templates.value='';
   message.dispatchEvent(new Event('input',{bubbles:true}));
   message.focus();
 };
 select.onchange=()=>{
   const set=select.value;
   if(set){
     const link=new URL(location.href);
     link.searchParams.set('set',set);
     if(location.protocol!=='file:')try{history.replaceState(history.state,'',link);}catch{/* Embedded previews can restrict history updates. */}
   }
   if(source==='catalog' && params.has('from'))find('.return').href='index.html?set='+set+(personal?'&mode=self':'')+'#gift';
   if(source==='passes')find('.return').href='gift-preview.html?set='+set+'#passes';
   preview();
   find('form button[type=submit] span').textContent=set?rub(cost(set)):'→';
   find('#summary').textContent=select.value?description(select.value):'Выбери комплекс';
   find('output').value=select.value?rub(cost(select.value)):'—';
 };
 select.onchange();
 for(const input of [form.elements.buyer,form.elements.recipient]){
   const error=document.getElementById(input.name+'-error');
   function validate(announce=true){
     const ok=FirstNames.canonical(input.value);
     const suggested=ok?null:FirstNames.suggestion(input.value);
     const msg=ok||!input.value?'':suggested?'Введи имя в начальной форме.':'Укажи одно имя без фамилии. Если его нет в списке, напиши Александре.';
     input.setCustomValidity(msg);
     input.setAttribute('aria-invalid',String(announce&&!!msg));
     error.textContent=announce?msg:'';
     if(announce&&suggested){
       const fix=document.createElement('button');
       fix.type='button';
       fix.textContent='Использовать «'+suggested+'»';
       fix.onclick=event=>{
         event.preventDefault();
         input.value=suggested;
         input.dispatchEvent(new Event('input',{bubbles:true}));
         input.focus({preventScroll:true});
       };
       error.append(fix);
     }else if(announce&&msg){
       const link=document.createElement('a');
       link.href='https://t.me/byNipuxaNipera_laser';
       link.textContent=' Написать в Telegram ↗︎︎';
       error.append(link);
     }
     preview();
   }
   function trimName(){input.value=FirstNames.canonical(input.value)||input.value.trim().normalize('NFC');validate()}
   input.addEventListener('blur',trimName);
   input.addEventListener('input',()=>validate(!!error.textContent));
   form.addEventListener('submit',trimName);
   input.addEventListener('change',()=>validate());
   input.addEventListener('invalid',()=>validate());
 }
 const send=find('form button[type=submit]'),status=find('[role=status]');
 let ready=false,busy=false;
 const refresh=()=>{
   send.disabled=busy;
   send.firstChild.nodeValue=busy?'Сохраняем… ':ready?'Оформить заказ ':'Оформить заказ · пример ';
   find('form .sample').disabled=busy;
 };
 refresh();
 select.addEventListener('change',refresh);
 if(location.origin==='http://127.0.0.1:4321' && location.pathname==='/gift-preview.html'){
   fetch('/api/ready').then(r=>r.json()).then(data=>{
     if(!data.local)return;
     ready=true;
     status.textContent='Тестовый режим · используй вымышленные имена.';
     find('form .sample').hidden=true;
     refresh();
   }).catch(()=>{});
 }
 const product=personal&&count>1?'абонемент':count>1?'подарочный абонемент':'сертификат';
 function guide(){
   const payment=form.elements.payment.value;
   const step=payment==='cash'?'Договорись с Александрой о встрече.':payment==='transfer'?'Запроси реквизиты у Александры.':'Согласуй оплату с Александрой.';
   find('.guidance').textContent=step+' После оплаты она пришлёт ссылку на '+product+'. Сайт деньги не списывает.';
 }
 guide();
 for(const radio of form.elements.payment)radio.addEventListener('change',guide);
 function receipt({id,amount},payload){
   const demo=!id, cash=payload.payment==='cash';
   const panel=find('#contact');
   find('#order').hidden=true;
   panel.hidden=false;
   find('#contact small').textContent=demo?'Пример · заявка не отправлена':'Ожидает оплаты · № '+id;
   find('#contact h1').textContent=demo?'Как получить '+product:'Заявка принята';
   find('.receipt').textContent=description(payload.set)+' · '+rub(amount);
   find('#contact li:nth-child(2) strong').textContent=cash?'Оплати при встрече':'Оплати переводом';
   find('#contact li:nth-child(2) span').textContent=cash?'Александра согласует с тобой время и место встречи. Оплати наличными на месте.':'Александра пришлёт реквизиты в переписке. Перед переводом сверь сумму и получателя.';
   find('#contact li:last-child span').textContent='После подтверждения оплаты Александра пришлёт тебе ссылку на '+product+'.'+(personal?'':' Перешли её получателю подарка.');
   const chat=find('#contact .action');
   find('#maxHint').textContent='';
   find('#contact li:first-child span').textContent=demo?'После отправки напиши Александре в Telegram или позвони и назови номер заявки.':'Напиши или позвони и назови номер заявки. В Telegram он уже в тексте сообщения.';
   find('#contact .sample').hidden=!demo;
   if(!demo)chat.href='https://t.me/byNipuxaNipera_laser?text='+encodeURIComponent('Александра, здравствуйте! Моя заявка № '+id+'. '+(cash?'Когда и где можно встретиться для оплаты наличными?':'Пришлите, пожалуйста, реквизиты для перевода.'));
   find('#contact .note').textContent=demo?'Пример · SET '+payload.set+', '+(cash?'расчёт наличными.':'перевод.'):'Тестовая заявка сохранена локально. Не отправляй сообщение и не переводи деньги.';
   find('#contact h1').focus({preventScroll:true});
   const receiptTop=Math.max(0,panel.getBoundingClientRect().top+scrollY-12);
   scrollTo({top:receiptTop,behavior:'instant'});
 }
 find('#max').onclick=async()=>{
   const hint=find('#maxHint');
   try{
     await navigator.clipboard.writeText('+79296893610');
     hint.textContent='Номер скопирован. Вставь его в поиск MAX.';
   }catch{hint.textContent='Найди Александру в MAX по номеру +7 929 689-36-10.'}
 };
 form.noValidate=true;
 find('form .sample').onclick=()=>{
   const set=select.value||'S';
   receipt({amount:cost(set)},{set,payment:form.elements.payment.value});
 };
 find('#contact .sample').onclick=()=>{
   find('#contact').hidden=true;
   find('#order').hidden=false;
   find('form .sample').focus();
 };
 let requestId=crypto.randomUUID?.();
 form.addEventListener('input',()=>requestId=crypto.randomUUID?.());
 select.addEventListener('change',()=>requestId=crypto.randomUUID?.());
 form.onsubmit=async event=>{
   event.preventDefault();
   if(send.disabled)return;
   if(!select.value){
     find('#summary').textContent='Сначала выбери SET';
     find('.tiles button').focus();
     return;
   }
   if(!form.reportValidity())return;
   if(!ready){find('form .sample').click();return}
   status.textContent='Сохраняем заявку…';
   busy=true;refresh();
   try{
     const payload={...Object.fromEntries(new FormData(form)),count,requestId};
     if(personal)Object.assign(payload,{recipient:payload.buyer,greeting:'none',personal:true});
     const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
     const data=await r.json();
     if(!r.ok||!data.id)throw Error();
     receipt(data,payload);
   }catch{
     status.textContent='Сохранение не подтверждено. Проверь соединение и повтори отправку.';
     busy=false;refresh();
   }
 };
 const passes=location.hash==='#passes';
 find('#courses').hidden=!passes;
 find('#order').hidden=passes;
 if(passes){
   document.title='Абонементы · Ни пуха ни пера';

   Object.keys(prices).forEach(set=>{
     const tab=document.createElement('button');
     tab.textContent='SET '+set;
     tab.setAttribute('aria-pressed','false');
     find('#tabs').append(tab);
     tab.onclick=()=>{
       const link=new URL(location.href);
       link.searchParams.set('set',set);
       if(location.protocol!=='file:')try{history.replaceState(history.state,'',link);}catch{/* Embedded previews can restrict history updates. */}

       for(const item of find('#tabs').children)item.setAttribute('aria-pressed',item===tab);
       find('#zones').textContent=zones[set];
       find('#levels').innerHTML=[['START',3],['COMFORT',5],['PREMIUM',8]].map(([name,n])=>{
         const total=cost(set,n),old=prices[set]*n;
         return `<article>
           <div class="tier"><b>${name}</b><span>−${discount[n]}%</span></div>
           <h2>${n} процедур${n===3?'ы':''}</h2>
           <p class="unit">${rub(total/n)} за процедуру</p>
           <div class="total"><strong>${rub(total)}</strong> <del>${rub(old)}</del></div>
           <p class="saving">Экономия ${rub(old-total)}</p>
           <a class="action" href="gift-demo-preview.html?checkout=1&from=passes&set=${set}&count=${n}">Подарить курс →</a>
           <a class="self" href="gift-demo-preview.html?checkout=1&from=passes&set=${set}&count=${n}&mode=self">Купить себе</a>
         </article>`;
       }).join('');
       find('#compare').textContent='8 процедур в PREMIUM на '+rub(cost(set,3)+cost(set,5)-cost(set,8))+' дешевле, чем START и COMFORT вместе.';
     };
     if(set===(chosen||'S'))tab.click();
   });
 }
 window.addEventListener('hashchange',()=>location.reload());
}
if(find('.tiles')){
 const select=find('select[name=set]');
 for(const [k,amount] of Object.entries(prices)){
   const tile=document.createElement('button');
   tile.innerHTML='SET '+k+'<br>'+rub(cost(k));
   tile.dataset.key=k;
   tile.onclick=()=>{
     select.value=k;
     select.dispatchEvent(new Event('change'));
   };
   find('.tiles').append(tile);
 }
 select.addEventListener('change',()=>{
   document.querySelectorAll('.tiles button').forEach(tile=>tile.setAttribute('aria-pressed',tile.dataset.key===select.value));
 });
 select.dispatchEvent(new Event('change'));
}
