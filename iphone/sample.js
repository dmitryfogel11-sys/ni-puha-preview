'use strict';
const $=s=>document.querySelector(s),demo=true;
const pages=['Заказы','Сертификаты','Услуги и цены','Финансы'];
const icons=['M5 4h14v17H5z M9 2h6v4H9z M8 11h8M8 16h6','M2 7h20v4H2z M4 11v10h16V11 M12 7v14 M12 7Q1 5 7 2Q11 1 12 7Q13 1 17 2Q23 5 12 7','M3 4h18v16H3z M7 9h10M7 14h6','M4 4v16h17 M9 15v-4 M14 15V5 M19 15V8'];
let page=location.search.includes('finance')?3:6,filter=0,rows=[],request=0;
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
    if(demo){if(undo){for(const a of appointments)if(a.pass===r.id&&a.used===r.used)a.pass=null;r.used--;}else r.expires=note;logDemo(r,kind,note)}
    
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
   const url=new URL('../gift-demo-preview.html'+(demo?'?demo=1&set='+d.set+'&count='+d.count:'#'+token),location.href);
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
 const search=$('input[type=search]');
 search.placeholder=page===5?'Имя, телефон или дата':'Имя или № заказа';
 search.setAttribute('aria-label',search.placeholder);
 list.classList.remove('planner','registry','profiles','overview');list.replaceChildren();$('#summary').replaceChildren();$('h1').textContent=page?pages[page]:'Заказы на сертификаты';
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',page===i));
 $('#tools').style.display=page<2?'flex':'none';
 const paid=rows.filter(r=>r.token);
 $('#add').textContent=page===4?'＋ Новая запись':'＋ Новый заказ';
 if(page===6)return overview();
 if(page===5)return profile();
 if(page===4)return calendar();
 if(page===1)return registry(paid);
 if(!page)summary(paid);
 if(page===2){el(list,'p','Разовый визит · стоимость без скидок');link(list,'Открыть прайс студии ↗','../index.html#price');link(list,'Сертификаты и абонементы ↗','../index.html#gift');return}
 if(page===3){$('#add').textContent='＋ Операция';return finances()}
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
 rows.filter(r=>r.token).forEach((r,i)=>{logDemo(r,'issue');r.history[0].at=new Date(Date.now()-i*172800000).toISOString().slice(0,19)});
 rows[0].used=2;logDemo(rows[0],'visit');logDemo(rows[0],'visit');
 rows[2].used=1;logDemo(rows[2],'visit');
 rows[4].expires=new Date(Date.now()+90*86400000).toISOString().slice(0,10);logDemo(rows[4],'expiry',rows[4].expires);
}
if(location.search.includes('certificates'))page=1;
pages.push('Записи');icons.push('M3 5h18v16H3z M7 2v6 M17 2v6 M3 11h18 M8 15h3');
if(location.search.includes('calendar'))page=4;
pages.push('Клиенты');icons.push('M4 21v-2a7 6 0 0 1 16 0v2 M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0');
if(location.search.includes('clients'))page=5;
pages.push('Мой день');icons.push('M3 11 12 3 21 11V21H14V14H10V21H3Z');
pages.forEach((label,i)=>{
 const b=btn($('nav'),label,()=>{discreet=true;person=null;page=i;scope=filter=0;$('input').value='';render()});
 b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[i]+'"/></svg>');
});
$('nav').lastElementChild.style.order=-4;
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
function visit(r,slot){
 const used=r.used||0;
 openCard('Списать сеанс?');
 el(info,'p',(slot?visitCode(slot):r.details.recipient)+' · SET '+r.details.set+' · № '+r.id);
 el(info,'p','После списания останется сеансов — '+(r.details.count-used-1));
 const save=btn(info,'Подтвердить списание',async()=>{
  save.disabled=true;
  try{
    if(demo){r.used=used+1;if(slot){slot.pass=r.id;slot.used=r.used}logDemo(r,'visit')}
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

$('#add').onclick=()=>page===3?operation():page===5?editClient(directory.find(c=>c.id===person)):page===4?editBooking():newOrder();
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
function visitCode(r){
 const client=directory.find(c=>linked(c,'visit',r.id));
 if(client)return alias(client);
 const n=appointments.filter(a=>a.date===r.date).findIndex(a=>a.id===r.id)+1;
 return 'Запись №'+n+' · без карточки';
}
async function editBooking(r){
 openCard(r?'Изменить статус':'Новая запись');
 const date=el(el(info,'label','Дата'),'input');date.type='date';date.value=r?.date||dateSelected;
 const clock=el(el(info,'label','Время · Москва'),'input');clock.type='time';clock.value=r?.clock||'10:00';
 const label=el(el(info,'label',r&&discreet?'Код записи':'Имя и услуга'),'input');label.value=r?(discreet?visitCode(r):r.label):'';label.maxLength=120;
 const source=selectBox(el(info,'label','Источник'),sources,r?.source||'Вручную');
 if(r)for(const c of [date,clock,label,source])c.disabled=true;
 const length=el(el(info,'label','Длительность, мин'),'input');
 length.type='number';length.min=1;length.max=1440;length.value=r?(r.minutes||''):60;
 if(r?.minutes&&r.id.toString().startsWith('ics:'))length.disabled=true;
 const status=selectBox(el(info,'label','Статус'),statuses,r?.status||statuses[0]);
 const error=el(info,'p','','error');
 const save=btn(info,'Сохранить',async()=>{
  if(!length.checkValidity()){error.textContent='Укажи от 1 до 1440 минут';return}
  const item={minutes:length.value?+length.value:null,id:r?.id,date:date.value,clock:clock.value,label:label.value.trim(),source:source.value,status:status.value};
  if(!item.date||!item.clock||!item.label){error.textContent='Заполни дату, время и имя';return}
  save.disabled=true;
  try{
   if(r){r.status=item.status;r.minutes=item.minutes}else appointments.push({...item,id:Date.now()});
   dateSelected=item.date;sourceSelected='Все';modal.close();await load();
  }catch(e){error.textContent=e.message;save.disabled=false}
 },'primary');
 if(!r)return;
 const client=directory.find(c=>linked(c,'visit',r.id));
 if(client)btn(info,'Карточка · '+alias(client)+' →',()=>{modal.close();go(5);person=client.id;render()});
 else btn(info,'Связать с клиентом',()=>resolveVisit(r));
 if(r.pass||r.payment){
   status.disabled=true;
   el(info,'p',r.pass?'Списан сеанс · № '+r.pass:'Оплата учтена в финансах');
 }else if(r.status==='Был'){
   btn(info,'Учесть оплату',()=>operation(r),'primary');
   if(client)for(const gift of rows.filter(g=>active(g)&&linked(client,'recipient',g.id)))
     btn(info,'Списать · SET '+gift.details.set+' · осталось '+left(gift),()=>visit(gift,r));
 }else el(info,'small','После сохранения статуса «Был» открой запись снова для расчёта.');
}
function calendar(){
 list.classList.add('overview','planner');
 const tools=el(list,'div','','caltools');
 btn(tools,discreet?'Показать имена':'Скрыть имена',()=>{discreet=!discreet;render()});
 const date=el(tools,'input');date.type='date';date.value=dateSelected;date.setAttribute('aria-label','Дата');
 date.onchange=()=>{if(date.value){dateSelected=date.value;render()}};
 btn(tools,'Сегодня',()=>{dateSelected=today();render()});
 const src=selectBox(tools,['Все',...sources],sourceSelected);src.setAttribute('aria-label','Источник');src.options[0].textContent='Все источники';
 src.onchange=()=>{sourceSelected=src.value;render()};
 const week=shift(dateSelected,-((new Date(dateSelected).getUTCDay()+6)%7));
 const monthStart=dateSelected.slice(0,7)+'-01';
 const step=n=>{
   if(view===2){const m=new Date(monthStart);m.setUTCMonth(m.getUTCMonth()+n);dateSelected=m.toISOString().slice(0,10)}
   else dateSelected=shift(dateSelected,n*(view?7:1));
   render()
 };
 const nav=el(list,'div','','calnav');
 btn(nav,'‹',()=>step(-1)).ariaLabel='Назад';
 const caption=new Date(dateSelected).toLocaleDateString('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});
 el(nav,'h2',caption);
 btn(nav,'›',()=>step(1)).ariaLabel='Вперёд';
 const modes=el(nav,'div','','ranges');
 ['День','Неделя','Месяц'].forEach((t,i)=>btn(modes,t,()=>{view=i;render()},view===i?'primary':'').setAttribute('aria-pressed',i===view));
 const shown=appointments.filter(a=>sourceSelected==='Все'||a.source===sourceSelected);
 const on=d=>shown.filter(a=>a.date===d).sort((a,b)=>a.clock.localeCompare(b.clock));
 const grid=el(list,'div','','dates'+(view===2?' full':''));
 for(const t of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'])el(grid,'small',t);
 const first=view===2?shift(monthStart,-((new Date(monthStart).getUTCDay()+6)%7)):week;
 for(let i=0;i<(view===2?42:7);i++){
   const d=shift(first,i);
   const b=btn(grid,'',()=>{dateSelected=d;view=0;render()},d===dateSelected?'picked':d===today()?'current':d.slice(0,7)!==dateSelected.slice(0,7)?'outside':'');
   el(b,'b',+d.slice(-2));const n=on(d).length;el(b,'small',n?n+' зап.':'·');
 }
 if(view===2){
   const group=shown.filter(a=>a.date.startsWith(monthStart.slice(0,7)));
   el(list,'h3','За месяц · '+group.length);
   for(const s of statuses)el(list,'span',s+' · '+group.filter(a=>a.status===s).length,'badge');
   return;
 }
 if(view===1){
   const table=el(list,'div','','weekplan');
   for(let i=0;i<7;i++){
     const d=shift(week,i),col=el(table,'div');
     btn(col,day(d).slice(0,5),()=>{dateSelected=d;view=0;render()});
     for(const a of on(d))slot(col,a,true);
     if(!on(d).length)el(col,'small','Нет записей');
   }
   return;
 }
 const body=el(list,'div','','agenda'),timeline=el(body,'article'),side=el(body,'article','', 'occupancy');
 el(timeline,'h2',day(dateSelected)+' · Москва');
 const items=on(dateSelected);
 if(!items.length)el(timeline,'p','Нет записей по выбранному фильтру');
 const hourly=new Map();
 for(const a of items){
   const h=a.clock.slice(0,2);
   if(!hourly.has(h)){
     const row=el(timeline,'div','','hour');el(row,'small',h+':00');hourly.set(h,el(row,'div'));
   }
   slot(hourly.get(h),a);
 }
 function slot(parent,a,compact=false){
   const b=btn(parent,'',()=>editBooking(a),'event s'+statuses.indexOf(a.status));
   el(b,'b',a.clock+(a.minutes&&!compact?' – '+hm((mins(a.clock)+a.minutes)%1440):''));
   el(b,'span',discreet?visitCode(a):a.label);
   el(b,'small',a.status+(a.pass?' · Списано':a.payment?' · Оплачено':'')+(compact?'':' · '+a.source));
 }
 el(side,'h2','Загрузка дня');
 const hours=el(side,'div','','bounds');
 const fields=work.map((s,i)=>{
   const f=el(el(hours,'label',i?'До':'С'),'input');f.type='time';f.value=s;
   f.onchange=()=>{if(f.value){work[i]=f.value;render()}};return f;
 });
 const [start,end]=fields.map(f=>mins(f.value));
 el(side,'small','Расчётный интервал · все источники');
 if(end<=start){el(side,'p','Конец должен быть позже начала');return}
 const {unknown,pct,gaps,free}=capacity(dateSelected,start,end);
 if(unknown){el(side,'p','Уточни длительность записей · '+unknown+'. До этого свободные интервалы скрыты.');return}
 const ring=el(side,'div','','dayring');ring.style.setProperty('--pct',pct+'%');el(ring,'b',pct+'%');
 el(side,'p','Занято · '+(end-start-free)+' мин');
 el(side,'p','Без записей · '+free+' мин');
 el(side,'h3','Окна по календарю');
 for(const [a,b] of gaps)el(side,'div',hm(a)+' – '+hm(b)+'   ·   '+(b-a)+' мин','gap');
 el(side,'small','Перед записью сверь график, перерывы и отмены в DIKIDI.');
}
function capacity(dateSelected,start,end){
 if(end<=start)return {unknown:true};
 const busy=appointments.filter(a=>['Записан','Был'].includes(a.status));
 const ranges=[];
 let unknown=0;
 for(const a of busy){
   const from=mins(a.clock)+(Date.parse(a.date)-Date.parse(dateSelected))/60000;
   if(!a.minutes){if(a.date===dateSelected&&from<end)unknown++;continue}
   if(from<end&&from+a.minutes>start)ranges.push([Math.max(start,from),Math.min(end,from+a.minutes)]);
 }
 if(unknown)return {unknown};
 let cursor=start,free=0;
 const gaps=[];
 for(const [a,b] of [...ranges.sort((a,b)=>a[0]-b[0]),[end,end]]){
   if(a>cursor){gaps.push([cursor,a]);free+=a-cursor}
   cursor=Math.max(cursor,b)
 }
 const pct=Math.round(100*(1-free/(end-start)));
 return {pct,gaps,free};
}
function mins(s){return +s.slice(0,2)*60 + +s.slice(3)}
function hm(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
let view=0,work=['10:00','20:00'];
let directory=[],person=null;
if(demo){
 const past=[-65,-31].map((offset,i)=>({id:100+i,label:'Мария · SET M',clock:'18:30',date:shift(today(),offset),source:'DIKIDI',status:'Был'}));
 appointments.forEach((a,i)=>a.minutes=[60,45,30,60,90][i]);
 for(let i=-6;i<=6;i++)if(i)appointments.push({...appointments[3],date:shift(today(),i),id:200+i,clock:i%2?'12:30':'11:00'});
 past[0].payment='p1';past[1].payment='p2';
 appointments.push(...past);
 for(let i=1;i<7;i++)for(let j=0;j<i%4;j++)
   appointments.push({...appointments[3],date:shift(today(),i),clock:hm(840+j*90),id:500+i*10+j});
 const client={id:'01',name:'Мария',phone:'+7 ••• ••• 12 34',tg:'@maria_demo',source:'По рекомендации',referral:'Пригласила Анна · скидка на первый визит использована',note:'Удобно по будням после 18:00. Напомнить о записи накануне.',links:[{role:'recipient',ref:'4581'},{role:'buyer',ref:'4577'},...[100,101,2].map(ref=>({role:'visit',ref}))]};
 directory=[client,...['Ольга','Елена','Анна'].map((name,i)=>({id:'0'+(i+2),name,source:'DIKIDI',links:[],phone:'',tg:'',referral:'',note:''}))];
 directory[1].links.push({role:'visit',ref:4});
 rows[4].details.buyer='Мария';
 if(location.search.includes('clients'))person=client.id;
}
const linked=(c,role,ref)=>c.links.some(l=>l.role===role&&l.ref===ref);
function matchesClient(q,...fields){
 const digits=q.replace(/\D/g,'');
 return fields.some(s=>s.toLowerCase().includes(q)||
   (digits && /^[+\d ()-]+$/.test(q) && s.replace(/\D/g,'').includes(digits)));
}
function resolveVisit(a){
 openCard('Связать запись');
 el(info,'p',a.label+' · '+day(a.date)+' в '+a.clock);
 const link={role:'visit',ref:a.id};
 const phone=a.phone||'';
 const name=a.label.replace(/(?<!\d)(?:\+?7|8)(?:[ ()\u00a0-]*\d){10}(?!\d)/g,'').replace(/\\,/g,',').replace(/[, ·-]+$/,'').slice(0,60).trim();
 el(info,'small','Перед сохранением проверь имя и телефон по журналу DIKIDI.');
 btn(info,'Создать карточку',()=>editClient({name,phone,source:a.source,links:[link]}),'primary');
 if(!directory.length)return;
 el(info,'h3','Или выбрать клиента');
 const search=el(info,'input');search.placeholder='Имя или телефон';
 const options=el(info,'div','','options');
 function show(){
   options.replaceChildren();
   const q=search.value.trim().toLowerCase();
   for(const c of directory.filter(x=>matchesClient(q,x.name,x.phone,x.tg,alias(x))).sort((x,y)=>Number(!!y.suggestions?.includes(a.id))-Number(!!x.suggestions?.includes(a.id)))){
     const label=(c.suggestions?.includes(a.id)?'Совпадение · ':'')+alias(c)+(c.name===alias(c)?'':' · '+c.name)+' '+masked(c.phone);
     const b=btn(options,label,()=>{
       openCard('Подтвердить связь');
       el(info,'p',a.label+' · '+day(a.date)+' в '+a.clock);
       el(info,'p','Карточка клиента — '+label);
       const error=el(info,'p','','error');
       const save=btn(info,'Связать запись',()=>storeClient({...c,links:[...c.links,link]},save,error),'primary');
       btn(info,'Назад',()=>resolveVisit(a));
     },'slot');
     b.style.display='block';
   }
   if(!options.childElementCount)el(options,'p','Совпадений нет');
 }
 search.oninput=show;show();
}
const purposes={data:'Обработка данных',ads:'Рекламные сообщения'};
const states={unknown:'Не проверено',yes:'Подтверждено',no:'Отказ',withdrawn:'Отозвано'};
function permissions(c,card){
 el(card,'small','Локальный журнал · отправка отключена');
 const events=c.consents||[];
 for(const [kind,title] of Object.entries(purposes)){
   const last=events.find(e=>e.kind===kind);
   const row=btn(card,'',()=>editConsent(c,kind,last),'holding');
   el(row,'b',title+' →');
   el(row,'small',last?states[last.state]+' · '+day(last.effective)+' · '+last.origin:states.unknown);
 }
 if(events.length){
   const log=el(card,'details');
   el(log,'summary','История изменений · '+events.length);
   for(const e of events){
     el(log,'p',[purposes[e.kind],states[e.state],day(e.effective),e.origin].join(' · '));
     el(log,'small','Внесено '+e.recorded+' UTC');
   }
 }
}
function editConsent(c,kind,last){
 openCard(purposes[kind]);
 el(info,'p','Отметь результат проверки. Сохрани подтверждение в первоисточнике. Запись в журнале сама по себе не даёт разрешения.');
 const state=selectBox(el(info,'label','Статус'),Object.keys(states),'unknown');
 for(const opt of state.options)opt.textContent=states[opt.value];
 const date=el(el(info,'label','Дата решения или сверки'),'input');
 date.type='date';date.max=today();date.min=last?.effective||'';date.value=today();
 const origin=selectBox(el(info,'label','Источник'),['Сверка','DIKIDI','Бумажный документ','Обращение клиента'],'Сверка');
 const error=el(info,'p','','error');
 const save=btn(info,'Добавить в журнал',()=>{
   if(!date.value||!date.checkValidity()){error.textContent='Проверь дату. Последняя отметка от '+day(last?.effective);return}
   if(state.value==='yes'&&origin.selectedIndex!==1&&origin.selectedIndex!==2){error.textContent='Укажи подтверждение в DIKIDI или бумажном документе.';return}
   const consent={kind,state:state.value,effective:date.value,origin:origin.value};
   if(last&&['state','origin','effective'].every(k=>last[k]===consent[k])){error.textContent='Такая отметка уже есть.';return}
   storeClient({id:c.id,rev:c.rev,consent},save,error);
 },'primary');
}
function auditColumns(){
 openCard('Сверка согласий DIKIDI');
 el(info,'p','Скопируй из Excel только столбцы R–W с заголовками и заполненными строками. Покажем сводку без загрузки файла и изменения карточек.');
 const paste=el(info,'textarea');paste.placeholder='Вставь шесть столбцов из Excel';paste.rows=2;
 const result=el(info,'div');
 paste.onpaste=e=>{
   e.preventDefault();result.replaceChildren();
   const lines=e.clipboardData.getData('text/plain').replace(/\r/g,'').replace(/\n$/,'').split('\n').map(l=>l.split('\t'));
   const labels=['Наличие СОПД','Дата СОПД','Способ получения СОПД','Наличие СИРС','Дата СИРС','Способ получения СИРС'];
   const first=lines.shift();
   if(first.length!==6||!labels.every((s,i)=>first[i].trim()===s)||!lines.length||lines.some(r=>r.length!==6)){
     el(result,'p','Нужны только шесть столбцов R–W с заголовками и строками данных.');return
   }
   for(const [offset,label] of [[0,'Обработка данных'],[3,'Рассылки']]){
     let yes=0,no=0,incomplete=0;
     for(const r of lines){
       const flag=r[offset].trim().toLowerCase();
       if(flag==='да'){yes++;if(!r[offset+1].trim()||!r[offset+2].trim())incomplete++}
       if(flag==='нет')no++;
     }
     el(result,'h3',label);
     el(result,'p','Да · '+yes+'   /   Нет · '+no+'   /   Пусто или не распознано · '+(lines.length-yes-no));
     el(result,'small','Из отметок «Да» без даты или способа получения · '+incomplete);
   }
   el(result,'p','Считаем строки, включая пустые. «Нет» не доказывает отказ. Отметки не включают рассылку.');
 };
 paste.focus();
}
let discreet=true,segment='Все';
const alias=c=>c.code||'NP-'+c.id.slice(0,6);
const masked=s=>s?'••• '+s.replace(/\D/g,'').slice(-4):'';
async function importDirectory(){
 openCard('Импорт DIKIDI');
 el(info,'p','Excel (.xlsx, первый лист) или CSV · до 1 000 строк. Выбери актуальную выгрузку. Повторный импорт заменит суммы и количество записей.');
 el(info,'small','Имя и телефон обрабатываются в CRM для сопоставления. Согласия и связи с визитами не меняются.');
 const f=el(info,'input');f.type='file';f.accept='.xlsx,.csv';
 const out=el(info,'div');
 f.onchange=async()=>{
   const file=f.files[0];if(!file)return;
   f.disabled=true;out.replaceChildren();el(out,'p','Проверяем файл…');
   try{
     if(file.size>5000000)throw Error();
     if(!window.studioRead)await import('./sheet-reader.js');
     const {read,Papa}=window.studioRead;
     let data;
     if(/\.xlsx$/i.test(file.name))data=await read(file);
     else{
       const bytes=await file.arrayBuffer();
       let text;
       try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{text=new TextDecoder('windows-1251').decode(bytes)}
       const parsed=Papa.parse(text,{skipEmptyLines:'greedy'});
       if(parsed.errors.length)throw Error();
       data=parsed.data;
     }
     const header=data.shift().map(x=>String(x).trim());
     const cols=['Имя клиента','Фамилия клиента','Мобильный номер','Потрачено','Количество записей'].map(k=>header.indexOf(k));
     if(cols.includes(-1)||!data.length||data.length>1000)throw Error();
     const numeric=x=>{const s=x.replace(/[\s₽]/g,'').replace(',','.');return /^\d+(\.\d{1,2})?$/.test(s)?Number(s):null};
     const batch=data.map(r=>{
       const [name,last,phone,sum,count]=cols.map(i=>String(r[i]??'').trim());
       return {name:(name+' '+last).trim(),phone,spent:numeric(sum),bookings:numeric(count)};
     });
     const {actions,check}=await post('clients',{batch});
     out.replaceChildren();
     for(const a of new Set(actions))el(out,'p',a+' · '+actions.filter(x=>x===a).length);
     const skipped=actions.flatMap((a,i)=>['Создать','Обновить','Без изменений'].includes(a)?[]:[i+1]);
     if(skipped.length)el(out,'small','Пропустим строки данных (счёт без заголовка) — '+skipped.join(', '));
     const n=actions.filter(a=>['Создать','Обновить'].includes(a)).length;
     if(n){
       const save=btn(out,'Применить · '+n,async()=>{
         save.disabled=f.disabled=true;
         try{
           await post('clients',{batch,confirm:check});
           segment='Все';$('input[type=search]').value='';modal.close();await load();
         }catch{el(out,'p','Не удалось сохранить. Открой импорт заново и проверь данные.');f.disabled=false}
       },'primary');
     }
   }catch{out.textContent='Проверь файл DIKIDI, заголовки, формат и размер до 5 МБ. Старый .xls сохрани как .xlsx.'}
   finally{f.disabled=false}
 };
}
function directoryView(q){
 const tabs=$('#tabs');tabs.replaceChildren();
 const visits=new Map(appointments.map(a=>[a.id,a])),bound=new Set(),suggest=new Map();
 const now=new Date().toLocaleTimeString('en-GB',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
 const date=today();
 const cards=directory.map(c=>{
   const linked=[];
   for(const l of c.links)if(l.role==='visit'){bound.add(l.ref);if(visits.has(l.ref))linked.push(visits.get(l.ref))}
   for(const ref of c.suggestions||[])suggest.set(ref,c);
   const done=linked.filter(v=>v.status==='Был'&&v.date<=date).sort((a,b)=>b.date.localeCompare(a.date));
   const next=linked.filter(v=>v.status==='Записан'&&v.date+v.clock>=date+now).sort((a,b)=>(a.date+a.clock).localeCompare(b.date+b.clock))[0];
   const days=done.length?(Date.parse(date)-Date.parse(done[0].date))/86400000:-1;
   const status=next?'Записаны':days>=60?'60+ дней':days>=40?'40–59 дней':days>=20?'20–39 дней':days<0?'Нет визитов':'Недавние';
   return {c,next,status,count:done.length};
 });
 const pending=appointments.filter(a=>a.source==='DIKIDI'&&a.status!=='Отмена'&&!bound.has(a.id));
 const switches=el(list,'div','','crmbar');
 if(!demo){
   btn(tabs,'Импорт DIKIDI',importDirectory,'primary');
   btn(tabs,'Сверить Excel',auditColumns,'on');
 }
 btn(tabs,discreet?'Показать имена':'Только коды',()=>{discreet=!discreet;render()},'on');
 const totals=[['Все',cards.length],['Записаны',cards.filter(x=>x.next).length],['20–39 дней',0],['40–59 дней',0],['60+ дней',0],['Недавние',0],['Нет визитов',0],['Без карточки',pending.length]];
 for(const [k,n] of totals){
   const b=btn(switches,k+' · '+(n||cards.filter(x=>x.status===k).length),()=>{segment=k;render()},segment===k?'primary':'');
   b.setAttribute('aria-pressed',segment===k);
 }
 const items=cards.filter(({c,status})=>(segment==='Все'||segment===status)&&matchesClient(q,alias(c),...(discreet?[]:[c.name,c.phone,c.tg])));
 if(items.length){
   el(list,'small','Визиты по отметкам «Был» · расходы из последней выгрузки DIKIDI');
   for(const {c,status,next,count} of items){
     const b=btn(list,'',()=>{person=c.id;render();scrollTo(0,0)},'crmrow');
     const title=el(b,'div');el(title,'b',discreet?alias(c):c.name);
     el(title,'small',discreet?'Карточка →':[c.name===alias(c)?'':alias(c),masked(c.phone)].filter(Boolean).join(' · '));
     for(const [label,value] of [['Визиты',count],['Потрачено',c.spent==null?'—':price(c.spent)],['Следующая запись',next?day(next.date)+' · '+next.clock:'—']]){
       const cell=el(b,'div');el(cell,'small',label);el(cell,'b',value)
     }
     el(b,'span',status,'badge '+(next?'paid':''));
   }
 }
 const queue=pending.filter(a=>matchesClient(q,day(a.date),a.clock,...(discreet?[]:[a.label,a.phone||''])));
 if(queue.length&&['Все','Без карточки'].includes(segment)){
   el(list,'h2','Записи DIKIDI без карточки · '+queue.length);
   el(list,'p','Открой запись и проверь совпадение перед привязкой.');
   for(const a of queue){
     const b=btn(list,'',()=>resolveVisit(a),'slot');
     el(b,'span',day(a.date)+' · '+a.clock);
     const who=el(b,'div');el(who,'b',discreet?'DIKIDI':a.label.replace(/(?:\+?7|8)(?:[ ()-]*\d){10}/g,masked));
     if(suggest.has(a.id))el(who,'small','Проверить · '+alias(suggest.get(a.id)));
     el(b,'span','Связать →','badge');
   }
 }else if(!items.length)el(list,'p','Нет совпадений. Проверь фильтр или поиск.');
}
function profile(){
 list.classList.add('profiles');
 const c=directory.find(x=>x.id===person);
 $('#add').textContent=c?'Изменить':'＋ Новый клиент';
 $('#tools').style.display=c?'none':'flex';
 $('h1').textContent=c?'Карточка клиента':'Клиенты';
 if(!c){
   const q=$('input[type=search]').value.trim().toLowerCase();
   $('input[type=search]').placeholder=discreet?'Код или дата записи':'Имя, телефон или дата';
   return directoryView(q);
 }
 const visits=appointments.filter(a=>linked(c,'visit',a.id)).sort((a,b)=>(b.date+b.clock).localeCompare(a.date+a.clock));
 const cutoff=today()+moscowTime();
 const done=visits.filter(x=>x.status==='Был'&&x.date+x.clock<=cutoff);
 const ledger=payments();
 const charges=done.map(a=>ledger.get(a.payment)).filter(Boolean);
 const avg=charges.length?charges.reduce((n,x)=>n+x.amount,0)/charges.length:0;
 const paid=rows.filter(r=>r.token&&linked(c,'buyer',r.id));
 const gifts=rows.filter(r=>r.token&&linked(c,'recipient',r.id));
 const remain=gifts.filter(active).reduce((s,r)=>s+left(r),0);
 const top=el(list,'div','','spread');
 btn(top,'← Все клиенты',()=>{person=null;render()});
 btn(top,'Связать записи и заказы',()=>attach(c));
 const hero=el(list,'div','','clienthero');
 el(hero,'div',discreet?'№':c.name[0].toUpperCase(),'initial');
 const who=el(hero,'div');el(who,'h2',discreet?alias(c):c.name);el(who,'small',discreet?'Контакты скрыты':[masked(c.phone),c.tg].filter(Boolean).join(' · ')||'Контакты не указаны');
 el(hero,'span',c.source||'Источник не указан');
 const stats=el(list,'div','','metrics');
 for(const [label,n] of [['Визиты',done.length],['Остаток сеансов',remain],['Средний чек',avg?rub(avg):'—']]){
   const cell=el(stats,'div');el(cell,'small',label);el(cell,'b',n)
 }
 const grid=el(list,'div','','clientgrid');
 function block(title){const card=el(grid,'article');el(card,'h2',title);return card}

 const outreach=block('Повторная запись');
 const now=new Date().toLocaleTimeString('en-GB',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
 const future=visits.filter(a=>a.status==='Записан'&&a.date+a.clock>=today()+now).at(-1);
 const days=done.length?(Date.parse(today())-Date.parse(done[0].date))/86400000:null;
 el(outreach,'b',future?'Есть запись · '+day(future.date)+' в '+future.clock:
   days===null||days<0?'Проверь историю посещений':days>=60?'Нет визита 60 дней и более':days>=40?'Нет визита 40–59 дней':days>=20?'Нет визита 20–39 дней':'Недавний визит');
 const dates=[...new Set(done.map(a=>a.date))];
 const intervals=dates.slice(1).map((v,i)=>(Date.parse(dates[i])-Date.parse(v))/86400000).sort((a,b)=>a-b);
 if(!future&&intervals.length){
   const n=intervals.length,interval=Math.round((intervals[(n-1)>>1]+intervals[n>>1])/2);
   const target=shift(dates[0],interval);
   el(outreach,'div','Ориентир · '+day(target),'targetDate');
   el(outreach,'small','По истории визитов · медианный интервал '+interval+' дн. Дату согласуйте с клиентом.');
   btn(outreach,'Посмотреть окна →',()=>{dateSelected=target<today()?today():target;view=0;sourceSelected='Все';go(4)},'primary');
 }else if(!future)el(outreach,'small','Для расчёта нужны визиты в два разных дня.');
 else btn(outreach,'Открыть запись →',()=>editBooking(future));
 el(outreach,'small','Автоматические сообщения отключены');
 const benefits=block('Сертификаты и абонементы');
 for(const r of gifts){
   const b=btn(benefits,'',()=>detail(r),'holding');
   el(b,'b','SET '+r.details.set+' · № '+r.id+' ↗');
   el(b,'small',expired(r)?'Срок истёк':'Осталось '+left(r)+' из '+r.details.count+' · '+(r.expires?'до '+day(r.expires):'без ограничения срока'));
   const bar=el(b,'div','','segments');
   for(let i=0;i<r.details.count;i++)el(bar,'i','',i<left(r)?'available':'')
 }
 if(!gifts.length)el(benefits,'p','Пока нет выданных сертификатов');
 const log=block('Процедуры и оплаты');
 el(log,'small','Средний чек по связанным оплатам процедур · '+charges.length);
 if(done.length)el(log,'small','Первый · '+day(done.at(-1).date)+'   /   Последний · '+day(done[0].date));
 for(const a of visits){
   const b=btn(log,'',()=>editBooking(a),'spread');el(b,'span',day(a.date)+' · '+a.clock);el(b,'span',a.status,'badge '+(a.status==='Был'?'paid':''));
   const charge=ledger.get(a.payment);
   const service=a.label.match(/\bSET [SMLX]{1,3}\b/i)?.[0]||a.source;
   el(b,'small',(discreet?service:a.label)+(charge?' · '+rub(charge.amount)+' · '+charge.method:a.pass?' · Списан сеанс':a.status==='Был'?' · Нет связанной оплаты':''))
 }
 if(!visits.length)el(log,'p','Нет привязанных записей');
 if(c.spent!=null){
   const report=block('Выгрузка DIKIDI');
   el(report,'p','Потрачено · '+rub(c.spent*100));
   el(report,'p','Записей в выгрузке · '+c.bookings);
 }
 const records=block('Покупки · '+rub(paid.reduce((s,r)=>s+Math.round(r.details.amount*100),0)));
 for(const r of paid)btn(records,'№ '+r.id+' · SET '+r.details.set+' · '+rub(r.details.amount*100)+' ↗',()=>detail(r));
 if(!paid.length)el(records,'p','Нет оплаченных заказов');
 if(!demo)permissions(c,block('Согласия'));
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
 openCard(c?.id?'Изменить карточку':'Новый клиент');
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
 for(const a of appointments)option('visit',a.id,day(a.date)+' '+a.clock+' · '+(discreet?visitCode(a):a.label));
 for(const r of rows){
   option('buyer',r.id,'№ '+r.id+' · покупатель · '+r.details.buyer);
   option('recipient',r.id,'№ '+r.id+' · получатель · '+r.details.recipient)
 }
 search.oninput=()=>{for(const box of options.children)box.hidden=!box.textContent.toLowerCase().includes(search.value.toLowerCase())};
 const error=el(info,'p','','error');
 const save=btn(info,'Сохранить связи',()=>storeClient({...c,links},save,error),'primary')
}

$('#refresh').onclick=load;
$('input[type=search]').oninput=render;
let period=7,hiddenMoney=false,health={},prior=null,alerts=[];
function go(i){document.querySelectorAll('nav button')[i].click();scrollTo(0,0)}
function observe(data){
 const current=new Map(data.map(a=>[a.id,a.status]));
 if(prior)for(const a of data){
   const old=prior.get(a.id);
   if(old!==a.status&&(a.status==='Отмена'||(!old&&a.status==='Записан')))
     alerts.unshift((a.status==='Отмена'?'Отмена':'Новая запись')+' · '+day(a.date)+' '+a.clock);
 }
 alerts=alerts.slice(0,20);prior=current;
}
const categories=['Процедура','Аренда','Расходники','Реклама','Сервисы','Прочие расходы'];
let month=today().slice(0,7),cashbook=demo?[
 ...[65,31].map((n,i)=>({id:'p'+(i+1),category:'Процедура',date:shift(today(),-n),amount:200000+i*50000,rate:4,method:'Перевод'})),
 {id:'a',category:'Процедура',date:today(),amount:250000,rate:4,method:'Перевод'},
 {id:'b',category:'Расходники',date:today(),amount:85000,rate:0,method:'Наличные'}
]:[];
function operation(slot){
 openCard('Новая операция');
 el(info,'p','Вноси только фактические платежи. Оплаченные сертификаты уже учтены. Списание сеанса не приносит повторной оплаты.');
 const category=selectBox(el(info,'label','Статья'),categories,categories[0]);
 const date=el(el(info,'label','Дата'),'input');date.type='date';date.max=today();date.value=today();
 const amount=el(el(info,'label','Сумма, ₽'),'input');amount.inputMode='decimal';
 const method=selectBox(el(info,'label','Способ'),['Перевод','Наличные'],'Перевод');
 if(slot){category.disabled=true;el(info,'p','Визит · '+day(slot.date)+' '+slot.clock)}
 const tax=el(info,'label','Плательщик');
 const payer=selectBox(tax,['Физлицо · 4%','ИП или компания · 6%'],'Физлицо · 4%');
 category.onchange=()=>tax.style.display=category.selectedIndex?'none':'block';
 const error=el(info,'p','','error'),id=crypto.randomUUID();
 const save=btn(info,'Сохранить операцию',async()=>{
   const value=amount.value.trim().replace(',','.');
   if(!/^\d{1,8}(\.\d{1,2})?$/.test(value)||+value<=0||!date.value||!date.checkValidity()){error.textContent='Проверь дату и сумму';return}
   const item={id,slot:slot?.id,date:date.value,amount:Math.round(+value*100),category:category.value,method:method.value,rate:category.selectedIndex?0:payer.selectedIndex?6:4};
   save.disabled=true;
   try{
     if(demo){cashbook.unshift(item);if(slot)slot.payment=id;}
     
     month=item.date.slice(0,7);modal.close();await load()
   }catch(e){save.disabled=false;error.textContent=e.message}
 },'primary');
}
function voidEntry(r){
 openCard('Отменить операцию?');
 el(info,'p',day(r.date)+' · '+r.category+' · '+price(r.amount/100));
 el(info,'small','Сумма исключится из расчётов. Запись останется в журнале.');
 const b=btn(info,'Подтвердить отмену',async()=>{
   b.disabled=true;
   try{
     if(demo){r.voided=1;for(const a of appointments)if(a.payment===r.id)a.payment=null}
     
     modal.close();await load()
   }catch(e){el(info,'p',e.message);b.disabled=false}
 },'primary');
}
function finances(){
 list.classList.add('overview');
 const controls=el(list,'div','','caltools');
 const field=el(controls,'input');field.type='month';field.max=today().slice(0,7);field.value=month;field.setAttribute('aria-label','Месяц');
 field.onchange=()=>{if(field.value&&field.checkValidity()){month=field.value;render()}};
 btn(controls,'Этот месяц',()=>{month=today().slice(0,7);render()});
 btn(controls,hiddenMoney?'Показать суммы':'Скрыть суммы',()=>{hiddenMoney=!hiddenMoney;render()});
 const gifts=issued();
 const journal=[...cashbook,...gifts].filter(x=>x.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date));
 const active=journal.filter(x=>!x.voided);
 const sum=fn=>active.filter(fn).reduce((s,x)=>s+x.amount,0);
 const income=sum(x=>x.rate),expense=sum(x=>!x.rate),tax=Math.round(active.reduce((s,x)=>s+x.amount*x.rate,0)/100);
 const fmt=n=>hiddenMoney?'••••':(n/100).toLocaleString('ru-RU')+' ₽';
 const grid=el(list,'div','','daygrid');
 function card(title,cls=''){const a=el(grid,'article','',cls);el(a,'h2',title);return a}
 function line(a,label,n){const row=el(a,'div','','dayline');el(row,'span',label);el(row,'b',fmt(n))}
 const hero=card('После расходов и НПД','wine');
 el(hero,'strong',fmt(income-expense-tax));
 el(hero,'p','Оценка за '+month.split('-').reverse().join('.'));
 el(hero,'p','Поступления по заказам и вручную внесённые операции. Платежи из календаря не импортируются.');
 const summary=card('Движение денег');
 line(summary,'Поступления',income);line(summary,'Расходы',expense);line(summary,'Резерв НПД',tax);
 el(summary,'small','4% для сертификатов и оплат физлиц, 6% для ИП и организаций. Без вычетов и проверки лимита. Сверяй с «Мой налог».');
 const payments=card('Поступления');
 line(payments,'Процедуры',sum(x=>x.rate&&x.id));line(payments,'Сертификаты и абонементы',sum(x=>!x.id));
 for(const m of ['Наличные','Перевод'])line(payments,m,sum(x=>x.rate&&x.method===m));
 const costs=card('Расходы');
 for(const k of categories.slice(1))line(costs,k,sum(x=>x.category===k));
 const log=el(list,'article');el(log,'h2','Журнал · '+journal.length);
 if(!journal.length)el(log,'p','За выбранный месяц операций нет');
 for(const x of journal){
   const row=el(log,'div','','dayline');
   el(row,'span',day(x.date)+' · '+x.category+' · '+x.method+(x.voided?' · отменено':''));
   el(row,'b',hiddenMoney?'••••':(x.rate?'+':'−')+fmt(x.amount));
   if(x.id&&!x.voided&&!hiddenMoney)btn(row,'Отменить',()=>voidEntry(x));
 }
}
function moscowTime(){return new Date().toLocaleTimeString('en-GB',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'})}
function payments(){return new Map(cashbook.filter(x=>x.rate&&!x.voided).map(x=>[x.id,x]))}
function rub(n){return hiddenMoney?'••••':price(Math.round(n)/100)}
function overview(){
 list.classList.add('overview');
 const d=today(),clock=new Date().toLocaleTimeString('en-GB',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
 const now=d+clock;
 const future=appointments.filter(a=>a.status==='Записан'&&a.date+a.clock>=now).sort((a,b)=>(a.date+a.clock).localeCompare(b.date+b.clock));
 const next=future[0],daily=appointments.filter(a=>a.date===d).sort((a,b)=>a.clock.localeCompare(b.clock));
 const tools=el(list,'div','','spread');
 el(tools,'b',day(d)+' · Москва · '+clock);
 btn(tools,'Обновить ↻',load);
 if(alerts.length){
   const box=el(list,'article');
   el(box,'b','Изменения за сеанс');
   for(const msg of alerts)el(box,'p',msg);
   btn(box,'Прочитано',()=>{alerts=[];render()});
 }
 const grid=el(list,'div','','daygrid');
 function card(title,cls=''){
   const box=el(grid,'article','',cls);el(box,'h2',title);return box
 }
 function line(box,a,b,fn){
   const row=fn?btn(box,'',fn,'dayline'):el(box,'div','','dayline');
   el(row,'span',a);el(row,'b',b);return row
 }
 function calendarDay(date){view=0;dateSelected=date;sourceSelected='Все';go(4)}
 const hero=card('Ближайшая запись','wine');
 el(hero,'strong',next?(next.date===d?'Сегодня':day(next.date))+' · '+next.clock:'Нет предстоящих записей');
 el(hero,'p',next?visitCode(next)+' · '+next.source:'Проверь календарь и подключение источников');
 btn(hero,'Открыть календарь →',()=>calendarDay(next?.date||d),'primary');
 if(next){
   const left=mins(next.clock)-mins(clock)+(Date.parse(next.date)-Date.parse(d))/60000;
   el(hero,'div',left===0?'Начинается сейчас':'Через '+(left>=1440?Math.floor(left/1440)+' дн. ':'')+Math.floor(left%1440/60)+' ч '+left%60+' мин','eta');
   const client=directory.find(c=>linked(c,'visit',next.id));
   if(client)btn(hero,'Карточка '+alias(client),()=>{go(5);person=client.id;render()},'primary');
 }
 const revenue=card('Выручка сегодня');
 const income=[...payments().values()],receipts=[...income,...issued()].filter(x=>x.date===d);
 const totalToday=receipts.reduce((n,x)=>n+x.amount,0);
 const history=income.filter(x=>x.date>=shift(d,-29)&&x.date<=d);
 const average=history.length?history.reduce((n,x)=>n+x.amount,0)/history.length:0;
 const planned=future.filter(a=>a.date===d&&!a.payment&&!a.pass).length;
 el(revenue,'strong',rub(totalToday));
 line(revenue,'Прогноз к вечеру',planned&&!average?'Нет данных':rub(totalToday+planned*average));
 el(revenue,'small','Факт включает сертификаты. Прогноз добавляет оставшиеся записи ('+planned+') по среднему чеку процедур за 30 дней. Возможны списания абонементов.');
 btn(revenue,hiddenMoney?'Показать суммы':'Скрыть суммы',()=>{hiddenMoney=!hiddenMoney;render()});
 btn(revenue,'Финансы →',()=>go(3));
 const week=card('Загрузка на 7 дней','weekLoad');
 const chart=el(week,'div','','loadChart');
 const [start,end]=work.map(mins);
 for(let i=0;i<7;i++){
   const date=shift(d,i),{pct}=capacity(date,start,end);
   const col=btn(chart,'',()=>calendarDay(date));
   el(col,'b',pct==null?'—':pct+'%');
   const bar=el(col,'div');el(bar,'i').style.height=(pct||0)+'%';
   el(col,'span',i?day(date).slice(0,5):'Сегодня');
 }
 el(week,'small',work.join(' – ')+' · Все источники. Нажми на дату для просмотра дня.');
 const windows=card('Окна до конца дня');
 const {gaps}=capacity(d,start,end);
 const free=gaps?.map(([a,b])=>[Math.max(a,mins(clock)),b]).filter(([a,b])=>a<b);
 if(!free?.length)el(windows,'p',!free?'Проверь рабочие часы и длительность записей':'Свободного времени сегодня нет');
 for(const [a,b] of free||[])line(windows,hm(a)+' – '+hm(b),(b-a)+' мин ›',()=>calendarDay(d));
 el(windows,'small','Сверь перерывы и отмены в DIKIDI.');
 btn(windows,'Календарь →',()=>calendarDay(d));
 const cash=card('Заказы на сертификаты');
 btn(cash,'Финансы студии →',()=>go(3));
 const pending=rows.filter(r=>!r.token);
 const sum=arr=>arr.reduce((s,r)=>s+r.details.amount,0);
 const money=n=>hiddenMoney?'••••':price(n);
 line(cash,'Ожидают оплаты · '+pending.length,money(sum(pending)),()=>{go(0);filter=1;render()});
 line(cash,'Получено за всё время',money(sum(rows.filter(r=>r.token))));
 btn(cash,hiddenMoney?'Показать суммы':'Скрыть суммы',()=>{hiddenMoney=!hiddenMoney;render()});
 const schedule=card('Сегодня · '+daily.length,'todayList');
 if(!daily.length)el(schedule,'p','На сегодня записей нет');
 for(const a of daily)line(schedule,a.clock+' · '+visitCode(a),a.status+' ›',()=>editBooking(a));
 btn(schedule,'Все записи →',()=>calendarDay(d));
 const finance=card('Оплаты сертификатов');
 const switches=el(finance,'div','','ranges');
 for(const [n,label] of [[1,'День'],[7,'Неделя'],[30,'30 дней']])
   btn(switches,label,()=>{period=n;render()},period===n?'primary':'').setAttribute('aria-pressed',period===n);
 const dates=Array.from({length:period},(_,i)=>shift(d,i-period+1));
 const totals=dates.map(()=>0);let count=0;
 for(const r of rows.filter(r=>r.token)){
   const stamp=r.history?.find(h=>h.kind==='issue')?.at;
   if(!stamp)continue;
   const i=dates.indexOf(new Date(stamp.replace(' ','T')+'Z').toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}));
   if(i>=0){totals[i]+=r.details.amount;count++}
 }
 const total=totals.reduce((a,b)=>a+b,0);
 el(finance,'strong',money(total));
 el(finance,'small','Оплат · '+count+'   /   Средний чек · '+(count?money(Math.round(total/count)):'—'));
 if(!hiddenMoney){
   const bars=el(finance,'div','','daybars');
   totals.forEach((v,i)=>{
     const bar=el(bars,'div');bar.style.height=Math.max(4,v/Math.max(1,...totals)*100)+'%';
     bar.title=day(dates[i])+' · '+price(v);bar.setAttribute('aria-label',bar.title);
   });
   line(finance,day(dates[0]),day(d));
 }
 el(finance,'small','По дате подтверждения оплаты. Без оплат процедур в DIKIDI.');
 const retention=card('Повторные визиты');
 const byId=new Map(appointments.map(a=>[a.id,a]));
 let base=0,repeat=0;
 const groups={'20–39 дней':0,'40–59 дней':0,'60+ дней':0};
 for(const c of directory){
   const visits=c.links.filter(l=>l.role==='visit').map(l=>byId.get(l.ref)).filter(Boolean);
   const completed=visits.filter(a=>a.status==='Был'&&a.date+a.clock<=now).map(a=>a.date).sort();
   if(!completed.length)continue;
   const age=(Date.parse(d)-Date.parse(completed.at(-1)))/86400000;
   if(completed[0]<=shift(d,-90)){
     base++;
     if(completed.some(x=>x>completed[0]&&x<=shift(completed[0],90)))repeat++;
   }
   if(age>=20&&!visits.some(a=>a.status==='Записан'&&a.date+a.clock>=now))groups[age>=60?'60+ дней':age>=40?'40–59 дней':'20–39 дней']++;
 }
 const pct=base?Math.round(100*repeat/base):0;
 const ring=el(retention,'div','','dayring');ring.style.setProperty('--pct',pct+'%');el(ring,'b',base?pct+'%':'—');
 el(retention,'p',base?repeat+' из '+base+' вернулись в течение 90 дней':'Пока недостаточно истории');
 el(retention,'small','Учитываем клиентов, у которых с первого связанного визита «Был» прошло 90 дней. Повторный визит считаем с другого дня.');
 const lost=card('Без следующей записи');
 for(const [k,v] of Object.entries(groups))line(lost,k,v+' →',()=>{segment=k;go(5)});
 line(lost,'Записи без карточки','Сверить →',()=>{segment='Без карточки';go(5)});
 const status=el(list,'article');
 el(status,'b',demo?'Демо · вымышленные данные':'Подключения · с запуска сервера');
 if(!demo){
   line(status,'Google Календарь',health.google||'Нет данных');
   line(status,'Telegram · бот студии',health.telegram||'Нет данных');
   el(status,'small','CRM 3.0 · Обновление экрана раз в минуту. Изменения видны после синхронизации.');
   link(status,'Проверить версию на GitHub ↗','https://github.com/dmitryfogel11-sys/ni-puha-website/commits/preview-v32/');
 }
}
setInterval(()=>{if(page===6&&!document.hidden&&!modal.open)load()},60000);

document.addEventListener('visibilitychange',()=>{if(document.hidden){discreet=true;if(page===4){if(modal.open&&info.querySelector('input:disabled')){modal.close();info.replaceChildren()}render()}}else load()});load();

function issued(){
 const gifts=[];
 for(const r of rows.filter(r=>r.token)){
   const at=r.history.find(e=>e.kind==='issue')?.at;
   if(at)gifts.push({date:new Date(at.replace(' ','T')+'Z').toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}),category:'Заказ №'+r.id,amount:Math.round(r.details.amount*100),rate:4,method:r.details.payment==='cash'?'Наличные':'Перевод'});
 }
 return gifts;
}
