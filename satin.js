// Move the two loops towards the knot at different speeds while pulling
// the free ends out along the band. Sample the original satin throughout.
function loosen(image){
  if(!image.naturalWidth)return;
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  if(!ctx)return;
  canvas.width=1440;
  canvas.height=960;
  canvas.className='bow';
  canvas.style.cssText='width:148%;left:-33.62%;top:-33.2%;animation:none;transform:none';
  image.after(canvas);
  image.style.visibility='hidden';
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const started=performance.now();
  function frame(now){
    const t=(now-started)/1000;
    ctx.clearRect(0,0,1440,960);
    ctx.save();
    ctx.translate(720,480);
    ctx.rotate(-Math.PI/6);
    // Each column follows a curved centre line. The knot stays under tension.
    for(let i=0;i<720;i+=2){
      const x=i-454, side=x<0?-1:1, d=Math.min(1,Math.abs(x)/205);
      const pull=smooth((t-(side>0?.09:0))/.99);
      const loop=smooth((t-.05-(side<0?.12:0))/.74);
      const squeeze=smooth((t-.57)/.5);
      const stretch=1+pull*.2+pull*d*.22;
      const bend=side*pull*(1-squeeze)*d*42;
      const knot=smooth(Math.abs(x)/85);
      const mid=x*stretch*.577*pull;
      const upper=1-.79*loop*knot-.2*squeeze;
      const lower=1-.29*pull*knot-.69*squeeze;
      const line=172;
      ctx.globalAlpha=1-smooth((t-.84)/.26);
      ctx.drawImage(image,i,0,2,line,x*stretch,mid+bend-line*upper,2*stretch+1.6,line*upper+.6);
      ctx.drawImage(image,i,line,2,480-line,x*stretch,mid+bend,2*stretch+1.6,(480-line)*lower);
    }
    ctx.restore();
    if(t<1.1)requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
