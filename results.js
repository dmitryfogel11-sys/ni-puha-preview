(()=>{
 const root=document.querySelector('#results');
 const cards=[...root.querySelectorAll('.voices article')];
 const review=root.querySelector('#read-review');
 const photos=root.querySelector('#photo-dialog');
 const narrow=matchMedia('(max-width:950px)');
 function carousel(bar,total,draw){
   let current=0;
   function show(step=0){
     const size=typeof total==='function'?total():total;
     current=(current+step+size)%size;
     bar.querySelector('span').textContent='0'+(current+1)+' / 0'+size;
     draw(current);
   }
   bar.firstElementChild.onclick=()=>show(-1);
   bar.lastElementChild.onclick=()=>show(1);
   return show;
 }
 for(const card of cards){
   const button=document.createElement('button');
   button.textContent='Читать отзыв →';
   button.onclick=()=>{
     review.querySelector('h3').textContent=card.querySelector('h3').textContent;
     review.querySelector('p').textContent=card.querySelector('blockquote').textContent;
     review.showModal();
   };
   card.append(button);
 }
 const show=carousel(root.querySelector('.voice-head .turn'),cards.length,index=>{
   for(let n=0;n<cards.length;n++){
     const card=cards[(index+n)%cards.length];
     card.hidden=n>=(narrow.matches?1:3);
     card.parentNode.append(card);
   }
 });
 show();
 narrow.onchange=()=>show();
 const pairs=[1,2,3,4];
 const images=new Map();
 function load(pair){
   if(!images.has(pair)){
     const image=new Image();
     image.src='assets/result-'+pair+'.webp';
     images.set(pair,image.decode().then(()=>image).catch(()=>{images.delete(pair);return null}));
   }
   return images.get(pair);
 }
 const message=document.createElement('div');
 message.setAttribute('role','status');
 photos.querySelector('.comparison').after(message);
 let pending=0;
 const slide=carousel(photos.querySelector('.turn'),()=>pairs.length,async index=>{
   const request=++pending;
   const pair=pairs[index];
   photos.setAttribute('aria-busy','true');
   message.textContent=photos.dataset.pair?'':'Загружаем фотографии…';
   const image=await load(pair);
   if(request!==pending)return;
   photos.removeAttribute('aria-busy');
   message.textContent='';
   if(!image){
     photos.querySelector('.comparison').hidden=true;
     const retry=document.createElement('button');
     retry.textContent='Загрузить фото ещё раз';
     retry.onclick=()=>slide();
     message.append(retry);
     return;
   }
   photos.querySelector('.comparison').hidden=false;
   photos.dataset.pair=pair;
   photos.classList.toggle('stacked',pair===4);
   photos.querySelectorAll('figure div').forEach(el=>{
     el.style.backgroundImage='url("'+image.src+'")';
   });
   load(pairs[(index+1)%pairs.length]);
 });
 const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){
     pairs.forEach(load);
     observer.disconnect();
   }
 },{rootMargin:'500px'});
 observer.observe(root.querySelector('.examples'));
 function swipe(area,move){
   let origin;
   area.addEventListener('touchstart',e=>origin=e.touches.length===1?e.touches[0]:null,{passive:true});
   area.addEventListener('touchend',e=>{
     if(!origin)return;
     const dx=e.changedTouches[0].clientX-origin.clientX;
     const dy=e.changedTouches[0].clientY-origin.clientY;
     if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);
     origin=null;
   });
 }
 swipe(root.querySelector('.voices'),show);
 swipe(photos.querySelector('.comparison'),slide);
 root.querySelector('.examples button').onclick=()=>{
   slide();
   photos.showModal();
 };
 photos.onkeydown=e=>{
   if(e.key==='ArrowRight')slide(1);
   if(e.key==='ArrowLeft')slide(-1);
 };
})();
