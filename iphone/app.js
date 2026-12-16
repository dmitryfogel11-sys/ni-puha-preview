const navBar=document.querySelector('nav');
const extras=document.createElement('button');
extras.className='extras';extras.style.order=1;
extras.innerHTML='<b>•••</b>Ещё';
extras.setAttribute('aria-expanded','false');
navBar.append(extras);
navBar.addEventListener('click',e=>{
 const open=!!e.target.closest('.extras')&&!navBar.classList.contains('open');
 navBar.classList.toggle('open',open);
 extras.setAttribute('aria-expanded',String(open));
});
if(!document.body.hasAttribute('data-demo')&&location.protocol==='https:'){
 document.querySelector('#mode').textContent='Сервер студии';
 const form=document.createElement('form');
 form.method='post';form.action='/logout';
 form.innerHTML='<button class="exit">Выйти</button>';
 document.body.append(form);
 const original=window.fetch;
 window.fetch=async(...args)=>{
   const res=await original(...args);
   if(res.status===401)location.replace('/login');
   return res;
 };
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
}
