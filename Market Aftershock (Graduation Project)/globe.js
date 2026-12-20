'use strict';
// Orthographic Earth projection with a satellite-style equirectangular texture.
const rad=Math.PI/180, v=(lon,lat)=>{let a=lon*rad,b=lat*rad;return [Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)]};
const cities={NewYork:[-74,40.7],London:[-.1,51.5],Dubai:[55.3,25.2],Cairo:[31.2,30.0],Singapore:[103.8,1.3],Tokyo:[139.7,35.7],Sydney:[151.2,-33.8],SaoPaulo:[-46.6,-23.5],CapeTown:[18.4,-33.9],Mumbai:[72.8,19.1],Frankfurt:[8.7,50.1],Toronto:[-79.4,43.7]};
const links=[['London','NewYork'],['Cairo','Dubai'],['Dubai','Singapore'],['Cairo','Frankfurt'],['London','Mumbai'],['NewYork','SaoPaulo'],['Singapore','Tokyo'],['Mumbai','CapeTown'],['Tokyo','Sydney'],['Toronto','Frankfurt'],['Dubai','London'],['CapeTown','SaoPaulo']];
const paths=links.map(([a,b],idx)=>{const A=v(...cities[a]),B=v(...cities[b]);let angle=Math.acos(Math.max(-1,Math.min(1,A.reduce((s,x,i)=>s+x*B[i],0)))), s=Math.sin(angle),arr=[];for(let i=0;i<=72;i++){let t=i/72,h=1+Math.sin(Math.PI*t)*(.09+angle*.15);arr.push(A.map((x,j)=>h*(x*Math.sin((1-t)*angle)+B[j]*Math.sin(t*angle))/s));}return {arr,idx}});
let canvas=document.getElementById('scene'),ctx=canvas.getContext('2d'),W,H,R,CX,CY,dpr,rot=12*rad,tilt=7*rad,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,showPaths=true,drag=false,lastX=0,lastY=0,sim=0,last=performance.now();
const stars=Array.from({length:330},(_,i)=>{let x=Math.sin(i*91.731+4)*43758.55,y=Math.sin(i*22.371+1)*23454.78,z=Math.sin(i*13.41+8)*57341;return [x-Math.floor(x),y-Math.floor(y),z-Math.floor(z)]});
const sphere=document.createElement('canvas'), sphereCtx=sphere.getContext('2d',{alpha:true});
let tex=null,tw=0,th=0,map=null,frame=null,lastTilt=100,side=0;
const earthImage=new Image();
earthImage.onload=()=>{let c=document.createElement('canvas');c.width=earthImage.naturalWidth;c.height=earthImage.naturalHeight;let x=c.getContext('2d',{willReadFrequently:true});x.drawImage(earthImage,0,0);tw=c.width;th=c.height;tex=x.getImageData(0,0,tw,th).data;map=null};
earthImage.src='earth-texture.jpg';
function globeTexture(){
 const n=Math.min(700,Math.max(260,Math.round(R*2*Math.min(dpr,1.15))));
 if(n!==side||!map||Math.abs(lastTilt-tilt)>.001){
   side=n;sphere.width=sphere.height=n;frame=sphereCtx.createImageData(n,n);lastTilt=tilt;map=[];
   const ct=Math.cos(tilt),st=Math.sin(tilt),light=[-.48,.5,.72];
   for(let yy=0;yy<n;yy++){for(let xx=0;xx<n;xx++){const x=(xx+.5)*2/n-1,y=1-(yy+.5)*2/n;const q=x*x+y*y;if(q>=1)continue;
    const z=Math.sqrt(1-q),sy=y*ct+z*st,sz=z*ct-y*st,lon=Math.atan2(x,sz),lat=Math.asin(Math.max(-1,Math.min(1,sy)));
    const diffuse=Math.max(0,x*light[0]+y*light[1]+z*light[2]), shade=.11+.89*Math.pow(diffuse,.82);
    const rim=Math.pow(1-z,4)*.48, alpha=Math.min(1,(1-Math.sqrt(q))*n*.72);
    map.push([4*(yy*n+xx),lon/(2*Math.PI)+.5,.5-lat/Math.PI,shade,rim,alpha]);
   }}
 }
 if(!tex)return false;
 const data=frame.data,offset=rot/(2*Math.PI);
 for(let i=0;i<map.length;i++){let p=map[i];let u=(p[1]+offset)%1;if(u<0)u+=1;let a=(Math.min(th-1,Math.max(0,Math.floor(p[2]*th)))*tw+Math.min(tw-1,Math.floor(u*tw)))*4,j=p[0],k=p[3],r=p[4];data[j]=Math.min(255,tex[a]*k+r*37);data[j+1]=Math.min(255,tex[a+1]*k+r*122);data[j+2]=Math.min(255,tex[a+2]*k+r*220);data[j+3]=p[5]*255;}
 sphereCtx.putImageData(frame,0,0);ctx.drawImage(sphere,CX-R,CY-R,R*2,R*2);return true;
}
function resize(){let b=canvas.getBoundingClientRect();W=b.width;H=b.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);let mobile=W<721;R=mobile?Math.min(W*.37,170):Math.min(W*.245,H*.325);CX=mobile?W*.5:W*.54;CY=mobile?H*.49:H*.49}
window.addEventListener('resize',resize);resize();
function proj(p){let c=Math.cos(rot),s=Math.sin(rot);let x=p[0]*c-p[2]*s,z=p[0]*s+p[2]*c,y=p[1];let ct=Math.cos(tilt),st=Math.sin(tilt);let yy=y*ct-z*st,zz=y*st+z*ct;return [CX+x*R,CY-yy*R,zz,x*x+yy*yy]}
function visible(p){return p[2]>0||p[3]>1.003}
function curve(arr,color,width,frontOnly=true){ctx.beginPath();let pen=false;for(let point of arr){let p=proj(point);if(frontOnly?p[2]<.013:!visible(p)){pen=false;continue}if(pen)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);pen=true}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function marketBg(){const lines=[[[0,.76],[.08,.70],[.15,.73],[.22,.59],[.28,.62],[.37,.48],[.43,.55],[.5,.39],[.56,.43],[.65,.26],[.71,.34],[.79,.15],[.87,.23],[.95,.08]],[[0,.30],[.07,.35],[.14,.23],[.22,.41],[.31,.45],[.39,.33],[.46,.53],[.56,.47],[.64,.65],[.72,.6],[.8,.77],[.87,.65],[1,.83]]];ctx.save();ctx.globalAlpha=.105;for(let j=0;j<2;j++){ctx.beginPath();for(let i=0;i<lines[j].length;i++){const [x,y]=lines[j][i];const yy=H*(.1+y*.8)+Math.sin(sim*.6+i)*3;i?ctx.lineTo(x*W,yy):ctx.moveTo(x*W,yy)}ctx.strokeStyle=j?'#b78749':'#629cec';ctx.lineWidth=1.5;ctx.stroke();let [x,y]=lines[j].at(-1);let xx=x*W,yy=H*(.1+y*.8)+Math.sin(sim*.6+(lines[j].length-1))*3;ctx.beginPath();ctx.moveTo(xx-14,yy+2);ctx.lineTo(xx,yy);ctx.lineTo(xx-5,yy+13);ctx.stroke()}ctx.restore();for(let i=0;i<22;i++){let x=W*(.025+i*.048),y=H*(.73+Math.sin(i*2.1)*.085),h=16+Math.abs(Math.sin(i*1.86))*55;ctx.strokeStyle=i%3?'#4c9ac71c':'#edb96019';ctx.fillStyle=i%3?'#4281b015':'#d5a24b13';ctx.beginPath();ctx.moveTo(x,y-h/2-13);ctx.lineTo(x,y+h/2+12);ctx.stroke();ctx.fillRect(x-4,y-h/2,8,h);ctx.strokeRect(x-4,y-h/2,8,h)}}
let sceneVisible=true;new IntersectionObserver(entries=>{sceneVisible=entries[0].isIntersecting}).observe(canvas);
function render(now){if(!sceneVisible){last=now;requestAnimationFrame(render);return}let delta=Math.max(0,Math.min((now-last)/1000,.05));last=now;if(!paused){sim+=delta;if(!drag)rot+=delta*.075}ctx.clearRect(0,0,W,H);for(let [x,y,b] of stars){ctx.fillStyle='rgba(175,205,245,'+(.045+b*.34)+')';ctx.beginPath();ctx.arc(x*W,y*H,.22+b*.67,0,Math.PI*2);ctx.fill()}marketBg();
// Thin atmospheric halo, not a digital grid or orbit.
let halo=ctx.createRadialGradient(CX,CY,R*.96,CX,CY,R*1.15);
halo.addColorStop(0,'#245ca100');halo.addColorStop(.22,'#3b91df30');halo.addColorStop(.48,'#1a529912');halo.addColorStop(1,'#10285400');ctx.fillStyle=halo;ctx.fillRect(CX-R*1.16,CY-R*1.16,R*2.32,R*2.32);
if(!globeTexture()){let g=ctx.createRadialGradient(CX-R*.3,CY-R*.3,1,CX,CY,R);g.addColorStop(0,'#28608c');g.addColorStop(.8,'#092545');g.addColorStop(1,'#020817');ctx.beginPath();ctx.arc(CX,CY,R,0,Math.PI*2);ctx.fillStyle=g;ctx.fill()}
// Meteor-like shock flashes: each arc has a short luminous moving head and a fading tail;
// the connection vanishes completely between bursts.
if(showPaths){
 for(let path of paths){
    const cycle=5.1+(path.idx%4)*.48, phase=((sim+path.idx*.83)%cycle+cycle)%cycle;
    const duration=1.55+(path.idx%3)*.14, head=phase/duration*72;
    if(head>91)continue;
    const from=Math.max(0,Math.floor(head-18)),to=Math.min(72,Math.floor(head));
    if(to<from)continue;
    for(let i=from+1;i<=to;i++){const a=proj(path.arr[i-1]),b=proj(path.arr[i]);if(!visible(a)||!visible(b))continue;
      const fade=Math.max(0,1-(head-i)/18),alpha=.94*Math.pow(fade,2),w=.4+2.5*fade;
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle='rgba(255,180,52,'+(alpha*.27)+')';ctx.lineWidth=w*4;ctx.shadowBlur=0;ctx.stroke();
      ctx.strokeStyle='rgba(255,220,143,'+alpha+')';ctx.lineWidth=w;ctx.shadowColor='#FFB13F';ctx.shadowBlur=9*fade;ctx.stroke();ctx.shadowBlur=0;
    }
    if(head<=72){const p=proj(path.arr[to]);if(visible(p)){let glow=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],15);glow.addColorStop(0,'#fff6d0');glow.addColorStop(.17,'#ffeab5');glow.addColorStop(.4,'#ffb63170');glow.addColorStop(1,'#ff7f0000');ctx.fillStyle=glow;ctx.fillRect(p[0]-15,p[1]-15,30,30);}}
    if(head>72&&head<88){let p=proj(path.arr[72]),f=(head-72)/16;if(visible(p)){ctx.beginPath();ctx.arc(p[0],p[1],2+f*20,0,Math.PI*2);ctx.strokeStyle='rgba(255,182,69,'+(1-f)*.8+')';ctx.lineWidth=1.5;ctx.stroke();}}
 }
}
requestAnimationFrame(render)}
requestAnimationFrame(render);
canvas.addEventListener('pointerdown',e=>{let dx=e.offsetX-CX,dy=e.offsetY-CY;if(dx*dx+dy*dy>R*R*1.6)return;drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'});canvas.addEventListener('pointermove',e=>{if(!drag)return;rot-=(e.clientX-lastX)*.005;tilt=Math.max(-1.15,Math.min(1.15,tilt+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY});function release(){drag=false;canvas.style.cursor='grab'}canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.style.cursor='grab';
const toggle=document.getElementById('toggle');function toggleUI(){toggle.setAttribute('aria-pressed',String(paused));toggle.setAttribute('aria-label',paused?'Resume globe animation':'Pause globe animation');toggle.querySelector('span').textContent=paused?'Resume':'Pause';toggle.querySelector('svg').innerHTML=paused?'<path d="M5 3l8 5-8 5z"/>':'<path d="M5 3v10M11 3v10"/>'}toggleUI();toggle.onclick=()=>{paused=!paused;toggleUI()};const rb=document.getElementById('routes');rb.onclick=()=>{showPaths=!showPaths;rb.setAttribute('aria-pressed',String(showPaths))};document.getElementById('reset').onclick=()=>{rot=12*rad;tilt=7*rad;sim=0;showPaths=true;rb.setAttribute('aria-pressed','true')};
