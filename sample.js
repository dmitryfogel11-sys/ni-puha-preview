'use strict';
const $=s=>document.querySelector(s),demo=true;

const pages=['Заказы','Сертификаты','Услуги и цены','Статистика'];
const icons=['M5 4h14v17H5z M9 2h6v4H9z M8 11h8M8 16h6','M2 7h20v4H2z M4 11v10h16V11 M12 7v14 M12 7Q1 5 7 2Q11 1 12 7Q13 1 17 2Q23 5 12 7','M3 4h18v16H3z M7 9h10M7 14h6','M4 4v16h17 M9 15v-4 M14 15V5 M19 15V8'];
let page=0,filter=0,rows=[],request=0;
const price=n=>n.toLocaleString('ru-RU')+' ₽';
function el(parent,tag,text,cls){
 const n=document.createElement(tag);n.textContent=text??'';n.className=cls||'';parent.append(n);return n;
}
function btn(parent,text,fn,cls){const n=el(parent,'button',text,cls);n.onclick=fn;return n}
function link(p,label,url){const a=el(p,'a',label);a.href=url;a.target='_blank';a.rel='noopener'}
const modal=$('dialog'),info=$('#info'),list=$('#list');
function openCard(title){info.replaceChildren();el(info,'h2',title);if(!modal.open)modal.showModal()}
let scope=0;
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'});
const day=s=>s?s.split('-').reverse().join('.'):'Без ограничения';
const expired=r=>Boolean(r.expires&&r.expires<today());
const left=r=>r.details.count-(r.used||0);
const active=r=>!expired(r)&&left(r)>0;
function registry(paid){
 const panel=$('#summary');
 const groups=[paid,paid.filter(active),paid.filter(r=>!left(r)),paid.filter(r=>left(r)&&expired(r))];
 ['Выдано','Активны','Использованы','Срок истёк'].forEach((label,i)=>{
   const b=btn(panel,'',()=>{scope=i;render()});
   b.setAttribute('aria-pressed',scope===i);el(b,'small',label);el(b,'strong',groups[i].length);
 });
 const q=$('input[type=search]').value.toLowerCase().replace(/^[№# ]+/,'').trim();
 const items=groups[scope].filter(r=>[r.id,r.details.buyer,r.details.recipient,'set '+r.details.set].some(x=>x.toLowerCase().includes(q)));
 $('#tabs').replaceChildren();el($('#tabs'),'b','Найдено · '+items.length);
 if(!items.length){el(list,'p','По этому фильтру нет сертификатов');return}
 list.classList.add('registry');
 for(const r of items){
   const d=r.details,c=btn(list,'',()=>detail(r),'ticket');
   const top=el(c,'div','','spread');
   el(top,'span','№ '+r.id);
   el(top,'span',!left(r)?'Использован':expired(r)?'Срок истёк':'Активен','badge '+(active(r)?'paid':''));
   el(c,'h2',d.recipient);
   el(c,'small','SET '+d.set+' · '+(d.count===1?'Сертификат':'Абонемент')+' · '+price(d.amount));
   const bar=el(c,'div','','segments');
   for(let i=0;i<d.count;i++)el(bar,'i','',i<left(r)?'available':'');
   el(c,'div','Осталось сеансов · '+left(r)+' из '+d.count);
   const bottom=el(c,'div','','spread');
   el(bottom,'small',r.expires?'До '+day(r.expires):'Без ограничения срока');el(bottom,'span','Открыть →')
 }
}
function more(r){
 const area=el(info,'div','','more');
 if(r.used)btn(area,'Отменить последнее списание',()=>change(r,'undo'));
 btn(area,r.expires?'Изменить срок':'Указать срок',()=>change(r,'expiry'));
 const log=el(info,'details');el(log,'summary','История операций');
 if(!r.history?.length)el(log,'p','Нет записей об операциях');
 for(const e of r.history||[]){
   el(log,'p',({issue:'Оплата подтверждена',visit:'Списан сеанс',undo:'Списание отменено · '+e.note,expiry:'Срок · '+day(e.note)})[e.kind]);
   el(log,'small',new Date(e.at.replace(' ','T')+'Z').toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК');
 }
 const qr=qrcode(0,'M');qr.addData(r.id);qr.make();
 const mark=el(info,'div','','code');mark.innerHTML=qr.createSvgTag(4,16);
 el(mark,'small','№ '+r.id+' · QR для поиска');
}
function logDemo(r,kind,note=''){
 (r.history??=[]).unshift({kind,note,at:new Date().toISOString().slice(0,19)});
}
function change(r,kind){
 const undo=kind==='undo';
 openCard(undo?'Вернуть один сеанс?':'Срок действия');
 el(info,'p','№ '+r.id+' · '+r.details.recipient);
 const label=el(info,'label',undo?'Причина отмены':'Действует включительно по Москве');
 const field=el(label,'input');field.type=undo?'text':'date';field.maxLength=150;
 if(!undo){field.value=r.expires||'';el(info,'small','Оставь дату пустой для снятия ограничения.')}
 const error=el(info,'p','','error');
 const save=btn(info,undo?'Подтвердить возврат сеанса':'Сохранить срок',async()=>{
  const note=field.value.trim();
  if(undo&&!note||!field.validity.valid){error.textContent=undo?'Укажи причину':'Проверь дату';return}
  save.disabled=true;
  try{
    if(demo){if(undo)r.used--;else r.expires=note;logDemo(r,kind,note)}
    
    modal.close();await load();
  }catch(e){error.textContent=e.message;save.disabled=false}
 },'primary');
}

function detail(row,pay=false){
 const {details:d,token,id}=row;
 openCard(pay?'Подтвердить оплату?':'Заказ № '+id);
 el(info,'p',d.buyer+(d.personal?' · для себя':' → '+d.recipient));
 el(info,'p','SET '+d.set+' · '+d.count+' '+(d.count===1?'процедура':d.count===3?'процедуры':'процедур'));
 el(info,'p',price(d.amount)+' · '+(d.payment==='cash'?'Наличные':'Перевод'));
 if(d.greeting?.startsWith('text:'))el(info,'p',d.greeting.slice(5));
 if(token){
   el(info,'p','Осталось сеансов — '+(d.count-(row.used||0))+' из '+d.count);
   el(info,'small',row.expires?(expired(row)?'Срок истёк · ':'Действует до ')+day(row.expires):'Без ограничения срока');
   if(active(row))btn(info,'Списать сеанс',()=>visit(row),'primary');
   more(row);
   const url=new URL('gift-demo-preview.html'+(demo?'?demo=1&set='+d.set+'&count='+d.count:'#'+token),location.href);
   link(info,demo?'Демо открытия · пример с Александрой':'Открыть сертификат',url);
 }else if(!pay)btn(info,'Подтвердить оплату',()=>detail(row,true),'primary');
 else{
   el(info,'p',demo?'Демо · деньги не списываются.':'Подтверждай только после получения денег. После этого станет доступна ссылка на подарок.');
   const save=btn(info,'Оплата получена · '+price(d.amount),async()=>{
     save.disabled=true;
     try{
       if(demo){row.token=true;logDemo(row,'issue')}
       
       modal.close();load();
     }catch{save.disabled=false;el(info,'p','Не удалось подтвердить. Обнови список и проверь статус.')}
   },'primary');
 }
}
function render(){
 list.classList.remove('registry','profiles');list.replaceChildren();$('#summary').replaceChildren();$('h1').textContent=page?pages[page]:'Заказы на сертификаты';
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',page===i));
 $('#tools').style.display=page<2?'flex':'none';
 const paid=rows.filter(r=>r.token);
 $('#add').textContent=page===4?'＋ Новая запись':'＋ Новый заказ';
 if(page===5)return profile();
 if(page===4)return calendar();
 if(page===1)return registry(paid);
 if(!page)summary(paid);
 if(page===2){el(list,'p','Разовый визит · стоимость без скидок');link(list,'Открыть прайс студии ↗','index.html#price');link(list,'Сертификаты и абонементы ↗','index.html#gift');return}
 if(page===3){
   for(const [s,items] of [['Получено',paid],['Перевод',paid.filter(r=>r.details.payment==='transfer')],['Наличные',paid.filter(r=>r.details.payment==='cash')],['Ожидают оплаты',rows.filter(r=>!r.token)]])
     el(list,'h3',s+' · '+items.length+' · '+price(items.reduce((n,r)=>n+r.details.amount,0)));
   return
 }
 const tabs=$('#tabs');tabs.replaceChildren();
 if(!page)['Все','Ожидают оплаты','Оплаченные'].forEach((s,i)=>btn(tabs,s+' ('+[rows.length,rows.length-paid.length,paid.length][i]+')',()=>{filter=i;render()},filter===i?'on':''));
 else el(tabs,'b','Выдано · '+paid.length);
 const q=$('input[type=search]').value.trim().toLowerCase().replace(/^№\s*/,'');
 const items=(page?paid:rows).filter(({id,details:d,token})=>(!filter||!!token===(filter===2))&&[id,d.buyer,d.recipient].some(x=>x.toLowerCase().includes(q)));
 if(!items.length){el(list,'p',q?'Совпадений нет':'Здесь пока нет заказов');return}
 const table=el(list,'table'),head=el(el(table,'thead'),'tr'),body=el(table,'tbody');
 const labels=['№','Покупатель','Получатель','Сет','Сумма','Статус','Действия'];
 labels.forEach(k=>el(head,'th',k));
 for(const row of items){
   const {details:d,id,token}=row,tr=el(body,'tr');
   const cells=labels.map(k=>{const td=el(tr,'td');td.dataset.key=k;return td});
   [id,d.buyer,d.personal?'Для себя':d.recipient,'SET '+d.set,price(d.amount)].forEach((v,i)=>cells[i].textContent=v);
   if(d.count>1)el(cells[3],'small',d.count+' сеанс'+(d.count===3?'а':'ов'));
   el(cells[5],'span',token?(page?((row.used||0)===d.count?'Использован':'Осталось '+(d.count-(row.used||0))+' из '+d.count):'Оплачен'):'Ждёт оплаты','badge'+(token?' paid':''));
   const a=el(cells[6],'div','','actions');
   if(!token)btn(a,'✓',()=>detail(row,true)).setAttribute('aria-label','Подтвердить оплату '+id);
   btn(a,token?'→':'···',()=>detail(row)).setAttribute('aria-label','Подробнее о заказе '+id);
 }
}
async function load(){
 const seq=++request;
 render();
}
if(demo)rows=['Анна Мария M 2250','Ольга Елена L 2700','Дарья Ирина S 1800','Вера Алиса XL 4050','София Анна M 2250','Юлия Вера S 1800'].map((s,i)=>{
 const [buyer,recipient,set,amount]=s.split(' ');
 return {id:String(4581-i),token:i%2===0,details:{buyer,recipient,set,amount:+amount,count:1,payment:i%2?'transfer':'cash'}};
});
if(demo){
 Object.assign(rows[0].details,{count:5,amount:10000});
 Object.assign(rows[4].details,{count:8,amount:15000});
 for(const r of rows.filter(r=>r.token))logDemo(r,'issue');
 rows[0].used=2;logDemo(rows[0],'visit');logDemo(rows[0],'visit');
 rows[2].used=1;logDemo(rows[2],'visit');
 rows[4].expires=new Date(Date.now()+90*86400000).toISOString().slice(0,10);logDemo(rows[4],'expiry',rows[4].expires);
}
if(location.search.includes('certificates'))page=1;
pages.push('Записи');icons.push('M3 5h18v16H3z M7 2v6 M17 2v6 M3 11h18 M8 15h3');
if(location.search.includes('calendar'))page=4;
pages.push('Клиенты');icons.push('M4 21v-2a7 6 0 0 1 16 0v2 M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0');
if(location.search.includes('clients'))page=5;
pages.forEach((label,i)=>{
 const b=btn($('nav'),label,()=>{person=null;page=i;scope=filter=0;$('input').value='';render()});
 b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[i]+'"/></svg>');
});
$('#mode').textContent=demo?'Демо · вымышленные заказы':'Локальная база';
document.body.classList.add('v1');
function summary(paid){
 const due=rows.filter(r=>!r.token);
 const total=a=>price(a.reduce((n,r)=>n+r.details.amount,0));
 const wrap=$('#summary');
 [['Все заказы',rows.length],['К оплате',total(due)],['Получено',total(paid)]].forEach(([label,value],i)=>{
   const card=btn(wrap,'',()=>{filter=i;$('input[type=search]').value='';render()});
   card.setAttribute('aria-pressed',filter===i);el(card,'small',label);el(card,'strong',value);
 });
}
function visit(r){
 const used=r.used||0;
 openCard('Списать сеанс?');
 el(info,'p',r.details.recipient+' · SET '+r.details.set+' · № '+r.id);
 el(info,'p','После списания останется сеансов — '+(r.details.count-used-1));
 const save=btn(info,'Подтвердить списание',async()=>{
  save.disabled=true;
  try{
    if(demo){r.used=used+1;logDemo(r,'visit')}
    modal.close();await load();
  }catch(e){el(info,'p',e.message,'error')}
 },'primary');
}
function newOrder(){
 openCard('Новый заказ');
 const form=el(info,'form');
 const requestId=demo?'demo':crypto.randomUUID();
 function field(label,key,opts){
   const box=el(form,'label',label);
   const control=el(box,opts?'select':'input');control.name=key;control.required=true;
   if(opts)for(const [k,v] of Object.entries(opts))el(control,'option',v).value=k;
   else control.placeholder='Только имя';
   return control;
 }
 if(demo)el(form,'small','Демо · используй вымышленные имена');
 const mode=field('Оформление','kind',{gift:'В подарок',self:'Для себя'});
 const buyer=field('Покупатель','buyer'),recipient=field('Получатель','recipient');
 const set=field('Комплекс','set',{S:'SET S',M:'SET M',L:'SET L',XL:'SET XL'});
 const count=field('Процедуры','count',{1:'1 · сертификат −10%',3:'3 · абонемент −15%',5:'5 · абонемент −20%',8:'8 · абонемент −25%'});
 const pay=field('Способ оплаты','payment',{transfer:'Перевод',cash:'Наличные'});
 const box=el(form,'label');const consent=el(box,'input');consent.type='checkbox';consent.required=true;box.append('Получено согласие на обработку данных');
 const cost=el(form,'output'),error=el(form,'p','','error'),save=el(form,'button','Создать заказ','primary');
 function update(){
   const self=mode.value==='self';
   recipient.parentNode.hidden=recipient.disabled=self;
   count.options[0].disabled=self;
   if(self&&count.value==='1')count.value='3';
   const amount={S:2000,M:2500,L:3000,XL:4500}[set.value]*count.value*({1:90,3:85,5:80,8:75}[count.value])/100;
   cost.textContent=price(amount);
   return amount;
 }
 form.onchange=update;update();
 form.onsubmit=async e=>{
   e.preventDefault();const amount=update(),personal=mode.value==='self';
   const name=FirstNames.canonical(buyer.value.trim());
   const to=personal?name:FirstNames.canonical(recipient.value.trim());
   if(!name||!to){error.textContent='Проверь имена. Используй имя из справочника без фамилии.';return}
   const data={buyer:name,recipient:to,set:set.value,count:+count.value,payment:pay.value,requestId,consent:'on',greeting:'none'};
   if(personal)data.personal=true;
   save.disabled=true;
   try{
     if(demo)rows.unshift({id:String(4582+rows.length-6),details:{...data,amount},token:null});
     
     page=filter=0;$('input[type=search]').value='';modal.close();await load();
   }catch(e){error.textContent=e.message;save.disabled=false}
 };
}

$('#add').onclick=()=>page===5?editClient(directory.find(c=>c.id===person)):page===4?editBooking():newOrder();
let appointments=[],dateSelected=today(),sourceSelected='Все';
const statuses=['Записан','Был','Отмена','Не пришёл'];
const sources=['DIKIDI','Telegram','Вручную'];
function shift(date,n){return new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10)}
if(demo)appointments=['Анна · SET S','Мария · SET M','Елена · SET L','Ольга · SET S','Ирина · SET XL'].map((label,i)=>({id:i+1,label,date:today(),clock:['10:00','11:30','13:00','15:30','17:00'][i],status:statuses[[1,1,2,0,0][i]],source:sources[i%2]}));
function selectBox(p,items,initial){
 const select=el(p,'select');
 for(const item of items)el(select,'option',item).value=item;
 select.value=initial;return select
}
async function editBooking(r){
 openCard(r?'Изменить статус':'Новая запись');
 const date=el(el(info,'label','Дата'),'input');date.type='date';date.value=r?.date||dateSelected;
 const clock=el(el(info,'label','Время · Москва'),'input');clock.type='time';clock.value=r?.clock||'10:00';
 const label=el(el(info,'label','Имя и услуга'),'input');label.value=r?.label||'';label.maxLength=120;
 const source=selectBox(el(info,'label','Источник'),sources,r?.source||'Вручную');
 if(r)for(const c of [date,clock,label,source])c.disabled=true;
 const status=selectBox(el(info,'label','Статус'),statuses,r?.status||statuses[0]);
 const error=el(info,'p','','error');
 const save=btn(info,'Сохранить',async()=>{
  const item={id:r?.id,date:date.value,clock:clock.value,label:label.value.trim(),source:source.value,status:status.value};
  if(!item.date||!item.clock||!item.label){error.textContent='Заполни дату, время и имя';return}
  save.disabled=true;
  try{
   if(r)r.status=item.status;else appointments.push({...item,id:Date.now()});
   dateSelected=item.date;sourceSelected='Все';modal.close();await load();
  }catch(e){error.textContent=e.message;save.disabled=false}
 },'primary');
}
function calendar(){
 const tools=el(list,'div','','caltools');
 const date=el(tools,'input');date.type='date';date.value=dateSelected;date.setAttribute('aria-label','Дата');
 date.onchange=()=>{if(date.value){dateSelected=date.value;render()}};
 btn(tools,'Сегодня',()=>{dateSelected=today();render()});
 const src=selectBox(tools,['Все',...sources],sourceSelected);src.setAttribute('aria-label','Источник');src.options[0].textContent='Все источники';
 src.onchange=()=>{sourceSelected=src.value;render()};
 const week=el(list,'div','','week');
 const first=shift(dateSelected,-((new Date(dateSelected).getUTCDay()+6)%7));
 const all=appointments.filter(x=>sourceSelected==='Все'||x.source===sourceSelected);
 for(let i=0;i<7;i++){
   const date=shift(first,i);
   const cell=btn(week,'',()=>{dateSelected=date;render()},date===dateSelected?'selected':'');
   el(cell,'small',['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]);el(cell,'b',date.slice(-2));el(cell,'small',all.filter(x=>x.date===date).length||'–')
 }
 const items=all.filter(r=>r.date===dateSelected).sort((a,b)=>a.clock.localeCompare(b.clock));
 el(list,'h3',day(dateSelected)+' · Москва');
 if(!items.length)el(list,'p','Записей на этот день нет');
 for(const r of items){
   const row=btn(list,'',()=>editBooking(r),'slot');
   el(row,'b',r.clock);const desc=el(row,'div',r.label);el(desc,'small',r.source);
   el(row,'span',r.status,'badge '+(r.status==='Был'?'paid':''));
 }
 const month=dateSelected.slice(0,7),period=all.filter(x=>x.date.startsWith(month));
 el(list,'h3','Итоги за '+month.split('-').reverse().join('.')+' · '+period.length);
 el(list,'p',statuses.map(s=>s+' — '+period.filter(x=>x.status===s).length).join(' · '));
 for(const src of sources.filter(s=>sourceSelected==='Все'||s===sourceSelected)){
   const group=period.filter(x=>x.source===src);
   el(list,'p',src+' · записей '+group.length+' · визитов '+group.filter(r=>r.status==='Был').length);
 }
}

let directory=[],person=null;
if(demo){
 const past=[-61,-31].map((offset,i)=>({id:100+i,label:'Мария · SET M',clock:'18:30',date:shift(today(),offset),source:'DIKIDI',status:'Был'}));
 appointments.push(...past);
 const client={id:'01',name:'Мария',phone:'+7 ••• ••• 12 34',tg:'@maria_demo',source:'По рекомендации',referral:'Пригласила Анна · скидка на первый визит использована',note:'Удобно по будням после 18:00. Напомнить о записи накануне.',links:[{role:'recipient',ref:'4581'},{role:'buyer',ref:'4577'},...[100,101,2].map(ref=>({role:'visit',ref}))]};
 directory=[client,...['Ольга','Елена','Анна'].map((name,i)=>({id:'0'+(i+2),name,source:'DIKIDI',links:[],phone:'',tg:'',referral:'',note:''}))];
 rows[4].details.buyer='Мария';
 if(location.search.includes('clients'))person=client.id;
}
const linked=(c,role,ref)=>c.links.some(l=>l.role===role&&l.ref===ref);
function profile(){
 list.classList.add('profiles');
 const c=directory.find(x=>x.id===person);
 $('#add').textContent=c?'Изменить':'＋ Новый клиент';
 $('#tools').style.display=c?'none':'flex';
 $('h1').textContent=c?'Карточка клиента':'Клиенты';
 if(!c){
   const q=$('input[type=search]').value.trim().toLowerCase();
   const items=directory.filter(x=>[x.name,x.phone,x.tg,x.id].some(v=>v.toLowerCase().includes(q)));
   $('#tabs').replaceChildren();el($('#tabs'),'b','Найдено · '+items.length);
   if(!items.length)el(list,'p','Создай карточку или измени запрос.');
   for(const x of items){
     const b=btn(list,'',()=>{person=x.id;render();scrollTo(0,0)},'slot');
     el(b,'b',x.name);el(b,'span',x.phone||x.tg||'№ '+x.id.slice(0,8));el(b,'span','→')
   }
   return
 }
 const visits=appointments.filter(a=>linked(c,'visit',a.id)).sort((a,b)=>(b.date+b.clock).localeCompare(a.date+a.clock));
 const done=visits.filter(x=>x.status==='Был');
 const paid=rows.filter(r=>r.token&&linked(c,'buyer',r.id));
 const gifts=rows.filter(r=>r.token&&linked(c,'recipient',r.id));
 const remain=gifts.filter(active).reduce((s,r)=>s+left(r),0);
 const top=el(list,'div','','spread');
 btn(top,'← Все клиенты',()=>{person=null;render()});
 btn(top,'Связать записи и заказы',()=>attach(c));
 const hero=el(list,'div','','clienthero');
 el(hero,'div',c.name[0].toUpperCase(),'initial');
 const who=el(hero,'div');el(who,'h2',c.name);el(who,'small',[c.phone,c.tg].filter(Boolean).join(' · ')||'Контакты не указаны');
 el(hero,'span',c.source||'Источник не указан');
 const stats=el(list,'div','','metrics');
 for(const [label,n] of [['Визиты',done.length],['Остаток сеансов',remain],['Покупки',price(paid.reduce((s,r)=>s+r.details.amount,0))]]){
   const cell=el(stats,'div');el(cell,'small',label);el(cell,'b',n)
 }
 const grid=el(list,'div','','clientgrid');
 function block(title){const card=el(grid,'article');el(card,'h2',title);return card}
 const benefits=block('Сертификаты и абонементы');
 for(const r of gifts){
   const b=btn(benefits,'',()=>detail(r),'holding');
   el(b,'b','SET '+r.details.set+' · № '+r.id+' ↗');
   el(b,'small',expired(r)?'Срок истёк':'Осталось '+left(r)+' из '+r.details.count+' · '+(r.expires?'до '+day(r.expires):'без ограничения срока'));
   const bar=el(b,'div','','segments');
   for(let i=0;i<r.details.count;i++)el(bar,'i','',i<left(r)?'available':'')
 }
 if(!gifts.length)el(benefits,'p','Пока нет выданных сертификатов');
 const log=block('История визитов');
 if(done.length)el(log,'small','Первый · '+day(done.at(-1).date)+'   /   Последний · '+day(done[0].date));
 for(const a of visits){
   const b=btn(log,'',()=>editBooking(a),'spread');el(b,'span',day(a.date)+' · '+a.clock);el(b,'span',a.status,'badge '+(a.status==='Был'?'paid':''));
   el(b,'small',a.label+' · '+a.source)
 }
 if(!visits.length)el(log,'p','Нет привязанных записей');
 const records=block('Покупки');
 for(const r of paid)btn(records,'№ '+r.id+' · SET '+r.details.set+' · '+price(r.details.amount)+' ↗',()=>detail(r));
 if(!paid.length)el(records,'p','Нет оплаченных заказов');
 const note=block('Заметки Александры');
 el(note,'p',c.note||'Нет заметок');el(note,'b','Приведи подругу');el(note,'p',c.referral||'Нет отметок');
}
async function storeClient(c,save,error){
 save.disabled=true;
 try{
   if(demo){
     c.id??=String(directory.length+1).padStart(2,'0');
     directory=[c,...directory.filter(x=>x.id!==c.id)];person=c.id;
   }
   modal.close();await load()
 }catch(e){error.textContent=e.message;save.disabled=false}
}
function editClient(c){
 openCard(c?'Изменить карточку':'Новый клиент');
 if(demo)el(info,'small','Демо · только вымышленные данные');
 const draft=c?{...c}:{links:[]};
 for(const [key,label,max] of [['name','Имя',60],['phone','Телефон',35],['tg','Telegram',50],['source','Как узнали о студии',60],['referral','Приведи подругу · участие и скидка',100],['note','Заметки Александры',800]]){
   const field=el(el(info,'label',label),key==='note'?'textarea':'input');field.name=key;field.maxLength=max;field.value=draft[key]??='';field.oninput=()=>draft[key]=field.value.trim()
 }
 const error=el(info,'p','','error');
 const save=btn(info,'Сохранить',()=>{
   if(!draft.name){error.textContent='Укажи имя';return}
   storeClient(draft,save,error)
 },'primary')
}
function attach(c){
 openCard('Связи · '+c.name);
 el(info,'p','Отметь только подтверждённые совпадения. У подарка покупатель и получатель могут отличаться.');
 const search=el(info,'input');search.placeholder='Имя, дата или номер';
 const options=el(info,'div','','options');
 const links=[...c.links];
 function option(role,ref,label){
   const box=el(options,'label');
   const pick=el(box,'input');pick.type='checkbox';pick.checked=linked(c,role,ref);
   const other=directory.find(x=>x.id!==c.id&&linked(x,role,ref));
   pick.disabled=!!other;
   box.append(label+(other?' · уже связано с '+other.name:''));
   pick.onchange=()=>{if(pick.checked)links.push({role,ref});else links.splice(links.findIndex(x=>x.role===role&&x.ref===ref),1)}
 }
 for(const a of appointments)option('visit',a.id,day(a.date)+' '+a.clock+' · '+a.label);
 for(const r of rows){
   option('buyer',r.id,'№ '+r.id+' · покупатель · '+r.details.buyer);
   option('recipient',r.id,'№ '+r.id+' · получатель · '+r.details.recipient)
 }
 search.oninput=()=>{for(const box of options.children)box.hidden=!box.textContent.toLowerCase().includes(search.value.toLowerCase())};
 const error=el(info,'p','','error');
 const save=btn(info,'Сохранить связи',()=>storeClient({...c,links},save,error),'primary')
}

document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});load();
