(()=>{
const root=document.querySelector('#gift .gc');
const sets={S:[2000,'Подмышки, тотальное бикини'],M:[2500,'Подмышки, тотальное бикини, голени'],L:[3000,'Подмышки, тотальное бикини, ноги полностью'],XL:[4500,'Всё тело без ограничений']};
const discounts={1:10,3:15,5:20,8:25};
const names={1:'Сертификат',3:'3 процедуры',5:'5 процедур',8:'8 процедур'};
const body=root.querySelector('.gc-body');
const amount=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
function price(k,n){
 const base=sets[k][0]*n;
 const saving=base*discounts[n]/100;
 const label=n===1?'1 процедура':names[n];
 return `<a class="gc-cost n${n}" href="gift-demo-preview.html?checkout=1&set=${k}&count=${n}" aria-label="Оформить SET ${k}, ${label}, ${amount(base-saving)}">
 <span>${names[n]}<small>−${discounts[n]}% · ${n===1?'1 процедура':'<span class="gc-save">экономия '+amount(saving)+'</span><span class="gc-unit">'+amount((base-saving)/n)+' за сеанс</span>'}</small></span>
 <strong>${amount(base-saving)}</strong>
 ${n===8?'<em>Максимальная выгода</em>':''}</a>`;
}
body.innerHTML=Object.keys(sets).map(k=>`<article class="gc-line">
 <div><b>SET ${k}</b><small>${sets[k][1]}</small></div>
 ${price(k,1)}<a class="gc-cost visit35" href="https://dikidi.ru/2139200" aria-label="Записаться в DIKIDI на SET ${k} за ${amount(sets[k][0])}"><span>Разовый визит<small>Записаться в DIKIDI ↗</small></span><strong>${amount(sets[k][0])}</strong></a>${[3,5,8].map(n=>price(k,n)).join('')}
 </article>`).join('');
})();
(()=>{
 const controls=document.querySelectorAll('.choice32 button');
 const links=document.querySelectorAll('.gc-cost:not(.n1,.visit35)');
 function apply(self){
  document.querySelector('#gift').classList.toggle('own35',self);
  document.querySelectorAll('.gc-cost.n1,.visit35').forEach(a=>{
    const disabled=a.matches('.n1')===self;
    if(!a.dataset.target)a.dataset.target=a.getAttribute('href');
    if(disabled)a.removeAttribute('href');else a.setAttribute('href',a.dataset.target);
  });
  controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(self))));
  links.forEach(a=>{
    const url=new URL(a.href);
    if(self)url.searchParams.set('mode','self');
    else url.searchParams.delete('mode');
    a.href=url.href;
  });
  document.querySelector('.gc-foot').textContent=self?'Разовый визит — через DIKIDI. Для абонемента выбери число процедур.':'Выбери цену, чтобы оформить подарок.';
 }
 controls.forEach((b,i)=>b.onclick=()=>{
  const url=new URL(location.href);
  if(i)url.searchParams.set('mode','self');
  else url.searchParams.delete('mode');
  try{history.replaceState({...history.state,own32:!!i},'',location.protocol==='file:'?location.href:url);}catch{/* Embedded previews can restrict history updates. */}
  apply(!!i);
 });
 function sync(){apply(history.state?.own32??(new URLSearchParams(location.search).get('mode')==='self'))}
 addEventListener('hashchange',sync);addEventListener('popstate',sync);sync();
})();
