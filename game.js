const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const keys=new Set(), arrows={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
function changeKey(e,down){
  const key=arrows[e.key] || e.key.toLowerCase();
  if(!['w','a','s','d'].includes(key))return;
  e.preventDefault(); if(down)keys.add(key);else keys.delete(key);
}
onkeydown=e=>changeKey(e,true);onkeyup=e=>changeKey(e,false);onblur=()=>keys.clear();
for(const button of document.querySelectorAll('.pad button')){
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);keys.add(button.dataset.key)};
  button.onlostpointercapture=()=>keys.delete(button.dataset.key);
}
const map=new Image();map.onload=start;map.src='map.png';
function start(){
  const ground=document.createElement('canvas');ground.width=1672;ground.height=941;
  const g=ground.getContext('2d');g.drawImage(map,0,0);
  // Isolate the warm coat, scarf and dark boots from the cool, light snow.
  const sprite=document.createElement('canvas');sprite.width=177;sprite.height=138;
  const sc=sprite.getContext('2d'), pixels=g.getImageData(408,698,177,138);
  for(let i=0;i<pixels.data.length;i+=4){
    const [r,v,b]=pixels.data.subarray(i,i+3);
    if(b>r && v>140 && b>158)pixels.data[i+3]=0;
  }
  sc.putImageData(pixels,0,0);
  // Reconstruct the snow underneath the initial character and its cast shadow.
  const patch=g.getImageData(400,692,243,148);
  for(let y=0;y<148;y++){
    const left=g.getImageData(399,692+y,1,1).data,right=g.getImageData(644,692+y,1,1).data;
    for(let x=0;x<243;x++)for(let c=0;c<3;c++)patch.data[(y*243+x)*4+c]=left[c]+(right[c]-left[c])*x/242;
  }
  g.putImageData(patch,400,692);
  let x=512,y=829,face=1,last=0,phase=0,step=0,leftFoot=false;
  const prints=[],snow=Array.from({length:75},()=>[Math.random(),Math.random(),Math.random()]);
  function clearGround(x,y){
    if(x<45||x>1620||y<435||y>907)return false;
    return ![[775,445,248,122],[240,535,145,91],[1123,564,140,76],[1442,498,118,63]].some(([cx,cy,rx,ry])=>((x-cx)/rx)**2+((y-cy)/ry)**2<1);
  }
  function frame(now){
    const dt=Math.min((now-last)/1000,.04);last=now;
    const dx=Number(keys.has('d'))-Number(keys.has('a')),dy=Number(keys.has('s'))-Number(keys.has('w'));
    const speed=dt*175/(Math.hypot(dx,dy)||1),ox=x,oy=y;
    if(clearGround(x+dx*speed,y))x+=dx*speed;
    if(clearGround(x,y+dy*speed))y+=dy*speed;
    const moved=Math.hypot(x-ox,y-oy);
    if(dx)face=Math.sign(dx);phase+=moved*.09;step+=moved;
    if(step>16){step=0;leftFoot=!leftFoot;prints.push([x+(leftFoot?4:-4),y,Math.atan2(dy,dx)]);if(prints.length>110)prints.shift()}
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#d2e3f9';ctx.fillRect(0,0,w,h);
    const scale=Math.max(w/1672,h/941),cameraX=Math.min(0,Math.max(w-1672*scale,w*.5-x*scale)),cameraY=Math.min(0,Math.max(h-941*scale,h*.74-y*scale));
    ctx.save();ctx.translate(cameraX,cameraY);ctx.scale(scale,scale);ctx.drawImage(ground,0,0);
    ctx.fillStyle='#91afcd';for(const [px,py,a] of prints){ctx.beginPath();ctx.ellipse(px,py,5,2.4,a,0,Math.PI*2);ctx.fill()}
    ctx.fillStyle='#738faa66';ctx.beginPath();ctx.ellipse(x+13,y-2,36,7,-.12,0,Math.PI*2);ctx.fill();
    const size=.65+(y-435)/960;
    ctx.translate(x,y);ctx.scale(face*size,size);ctx.rotate(moved?Math.sin(phase)*.027:0);
    ctx.drawImage(sprite,-105,-134-(moved?Math.abs(Math.sin(phase))*3:0));ctx.restore();
    ctx.fillStyle='#ffffffb5';for(const [a,b,c] of snow){const sx=((a*w+now*(.015+c*.011))%w),sy=(b*h+now*(.023+c*.018))%h;ctx.fillRect(sx,sy,1+c*2,1+c*2)}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
