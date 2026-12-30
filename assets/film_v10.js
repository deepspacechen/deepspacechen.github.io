/* DEEPSPACE 10 — FIRST LIGHT
 * Cinematic visual engine. A single elapsed-time clock drives all shots.
 * Art direction: obsidian, ice-blue atmosphere, warm copper, personal spectrum.
 * Astronomy: opening and archive use the same calculated landscape; the Earth
 * and nebula shots are metaphorical, not the actual historical sky/trajectory.
 * All assets local, predecoded. No remote requests or GPU-only dependency.
 */
(()=>{
'use strict';
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)},ease=(a,b,v)=>smooth((v-a)/(b-a));
const rand=i=>{let n=Math.sin(i*127.1+91.7)*43758.5453;return n-Math.floor(n)};
const DURATION=10.45;
const images={};
for(const name of ['film_nebula','film_earth']){const im=new Image();im.src=window.FILM_ART?.[name]||'';images[name]=im}
const ready=Promise.all(Object.values(images).map(im=>im.complete?Promise.resolve():new Promise(r=>{im.addEventListener('load',r,{once:true});im.addEventListener('error',r,{once:true})})));
const ok=im=>im?.complete&&im.naturalWidth;
const particles=Array.from({length:680},(_,i)=>({x:(rand(i*6+1)-.5)*2.3,y:(rand(i*6+2)-.5)*2.3,z:.1+rand(i*6+3)*2.7,lum:.16+rand(i*6+4)**2*.84,size:.35+rand(i*6+5)**3*1.8,warm:rand(i*6+6)>.76}));
let cache={};
function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,Math.max(.01,r),0,TAU);c.fill()}
function line(c,x,y,x2,y2,col,width=1){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
function arc(c,x,y,r,a,b,col,width=1){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
function glow(c,x,y,r,col,opacity=1,soft=.22){if(r<1||opacity<=0)return;let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(soft,col.slice(0,7)+'42');g.addColorStop(1,col.slice(0,7)+'00');c.save();c.globalAlpha=opacity;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
function cover(c,im,w,h,scale=1,dx=0,dy=0,angle=0){if(!ok(im))return;let f=Math.max(w/im.naturalWidth,h/im.naturalHeight)*scale;c.save();c.translate(w/2+dx,h/2+dy);c.rotate(angle);c.drawImage(im,-im.naturalWidth*f/2,-im.naturalHeight*f/2,im.naturalWidth*f,im.naturalHeight*f);c.restore()}
function stars(c,w,h,count=230,t=0){for(let i=0;i<count;i++){let x=rand(i*3+780)*w,y=rand(i*3+781)*h,b=rand(i*3+782),r=.22+b**7*1.1;c.globalAlpha=(.1+b*.5)*(.9+.1*Math.sin(t*.8+i));dot(c,x,y,r,i%7===0?'#e9c79d':'#c6dbf3')}c.globalAlpha=1}
function background(c,w,h,scale=1,dx=0,dy=0,angle=0,dim=.24){
 c.fillStyle='#030814';c.fillRect(0,0,w,h);
 if(ok(images.film_nebula))cover(c,images.film_nebula,w,h,scale,dx,dy,angle);else stars(c,w,h,350);
 if(dim){c.fillStyle=`rgba(2,7,17,${dim})`;c.fillRect(0,0,w,h)}
}
function vignette(c,w,h,amount=.64){let r=Math.hypot(w,h)*.56,g=c.createRadialGradient(w*.5,h*.46,Math.min(w,h)*.24,w*.5,h*.46,r);g.addColorStop(0,'#02061000');g.addColorStop(.72,`rgba(2,6,16,${amount*.22})`);g.addColorStop(1,`rgba(2,6,16,${amount})`);c.fillStyle=g;c.fillRect(0,0,w,h)}
function lowerFade(c,w,h,mobile=false){let g=c.createLinearGradient(0,h*.39,0,h);g.addColorStop(0,'#02071200');g.addColorStop(.58,'#02071236');g.addColorStop(1,'#020712e8');c.fillStyle=g;c.fillRect(0,0,w,h);if(!mobile){let l=c.createLinearGradient(0,0,w*.66,0);l.addColorStop(0,'#020712a0');l.addColorStop(1,'#02071200');c.fillStyle=l;c.fillRect(0,0,w,h)}}
function getSky(data,w,h,square=false){
 let dw=Math.max(2,Math.round(w)),dh=Math.max(2,Math.round(h)),f=data.birth,key=[f.utc,f.weather,dw,dh].join('/');
 let id=square?'portal':'sky';
 if(cache[id]?.key!==key){let cv=document.createElement('canvas');cv.width=dw;cv.height=dh;window.SkyStudio.draw(cv.getContext('2d'),dw,dh,f,true);cache[id]={key,cv}}
 return cache[id].cv;
}
function flare(c,x,y,r,col='#ffe1b0',strength=1){
 if(strength<=0)return;
 c.save();c.globalCompositeOperation='screen';
 glow(c,x,y,r,col,strength*.36);glow(c,x,y,r*.30,col,strength*.7);
 const g=c.createLinearGradient(x-r*2,0,x+r*2,0);g.addColorStop(0,'#fff4d300');g.addColorStop(.45,col+'12');g.addColorStop(.5,col+'ac');g.addColorStop(.55,col+'12');g.addColorStop(1,'#fff4d300');
 c.globalAlpha=strength*.85;c.fillStyle=g;c.fillRect(x-r*2,y-.65,x+r*2-(x-r*2),1.3);
 c.globalAlpha=strength;dot(c,x,y,Math.max(1.1,r*.026),'#fff5dc');c.restore();
}
function opening(c,w,h,data,t){
 const p=ease(0,2.75,t),m=w<700,scene=getSky(data,Math.min(1600,w),Math.min(1100,h));
 const z=1.035+.075*p; c.fillStyle='#070e1b';c.fillRect(0,0,w,h);
 c.save();c.translate(w*.5,h*.49);c.scale(z,z);c.translate(-w*.5,-h*.49);c.drawImage(scene,0,0,w,h);c.restore();
 // Fine atmospheric haze above the water, without introducing a fictitious light source.
 const haze=c.createLinearGradient(0,h*.63,0,h*.89);haze.addColorStop(0,'#d3c4ad00');haze.addColorStop(.48,'#a9b9cc12');haze.addColorStop(1,'#a9b9cc00');c.fillStyle=haze;c.fillRect(0,h*.63,w,h*.26);
 lowerFade(c,w,h,m);vignette(c,w,h,.40);
 // Precise observatory overlay, only artistic/coordinate typography.
 const x=w*.075,y=h*.205; c.save();c.globalAlpha=.6*ease(.10,.75,t);c.strokeStyle='#dbe6ef';c.lineWidth=.7;
 line(c,x,y,x+28,y,'#c8d5df70');line(c,x,y,x,y+28,'#c8d5df70');line(c,w-x,y,w-x-28,y,'#c8d5df70');line(c,w-x,y,w-x,y+28,'#c8d5df70');
 c.font=`${m?10:12}px monospace`;c.fillStyle='#e0ebf1';c.textAlign='left';c.fillText('ORIGIN / '+data.birth.local.slice(0,10),x+8,y+17);
 c.restore();
 if(t<.7){c.fillStyle=`rgba(3,8,20,${1-ease(0,.65,t)})`;c.fillRect(0,0,w,h)}
}
function earth(c,w,h,data,t){
 let k=ease(2.4,4.92,t),mobile=w<700,span=Math.min(w,h),x=mix(w*.60,mobile?w*.50:w*.67,k),y=mix(h*.49,mobile?h*.35:h*.46,k),r=mix(span*.59,span*.31,k);
 background(c,w,h,1.11+k*.10,-w*.025*k,h*.025*k,-.025,.50);
 glow(c,x-r*.52,y-r*.32,r*2.3,'#477ab1',.22);
 // Far orbital arcs / compass reference. Deliberately not physical orbits.
 c.save();c.translate(x,y);c.rotate(-.42);c.strokeStyle='#8fb1cc35';c.lineWidth=1;c.beginPath();c.ellipse(0,0,r*1.50,r*.49,0,0,TAU);c.stroke();c.restore();
 if(ok(images.film_earth)){let s=r/.435;c.save();c.translate(x,y);c.rotate(-.12+.13*k);c.drawImage(images.film_earth,-s/2,-s/2,s,s);c.restore()}
 else{dot(c,x,y,r,'#274f6f');glow(c,x-r*.5,y-r*.3,r,'#8bbce0',.5)}
 let leave=ease(3.15,4.95,t),phi=-2.44;
 const bx=x+Math.cos(phi)*r*.83,by=y+Math.sin(phi)*r*.83;
 const tx=mix(bx,mobile?w*.52:w*.25,leave),ty=mix(by,h*.21,leave);
 // Ribbon trace is a symbol of departing light, not a location marker.
 c.save();c.globalCompositeOperation='screen';
 let trail=c.createLinearGradient(bx,by,tx,ty);trail.addColorStop(0,'#a0c5e600');trail.addColorStop(.46,'#e1c2945e');trail.addColorStop(1,'#fff1cb');
 c.strokeStyle=trail;c.lineWidth=1.7+leave*1.0;c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(mix(bx,tx,.5)-r*.13,mix(by,ty,.5)-r*.18,tx,ty);c.stroke();
 c.restore();glow(c,tx,ty,26+leave*35,data.birth.palette[2].hex,.75);flare(c,tx,ty,32+leave*16,'#ffe0aa',.8);
 // fine horizontal measurement marks outside the disk.
 c.save();c.globalAlpha=.65*ease(2.8,3.5,t);c.font=`${mobile?10:12}px monospace`;c.fillStyle='#b7ccdf';c.textAlign='right';let ax=Math.min(w-18,x+r*.86),ay=y+r*.89;
 line(c,ax-45,ay,ax,ay,'#a8c3d46b');c.fillText('EARTH / ORIGIN',ax,ay+17);c.restore();
 lowerFade(c,w,h,mobile);vignette(c,w,h,.55);
}
function fly(c,w,h,data,t){
 const mobile=w<700,k=clamp((t-4.65)/3.65),z=ease(0,1,k),speed=.35+.65*Math.sin(Math.PI*k),R=Math.hypot(w,h),cx=w*(.49+.055*Math.sin(k*2.8)),cy=h*(.40+.035*Math.sin(k*4));
 // Two depths of art-directed nebula with a smooth camera banking motion.
 background(c,w,h,1.10+z*.70,-w*.06*z,h*.04*z,-.06+.10*z,.13);
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=.18;cover(c,images.film_nebula,w,h,1.65+z*.72,w*.10*z,-h*.07*z,.12-z*.14);c.restore();
 // Near luminous passage, softened before the eye crosses it.
 const pass=ease(.16,.86,k),fx=mix(w*.69,w*1.09,pass),fy=mix(h*.33,h*.13,pass);
 const passA=Math.sin(Math.PI*clamp((k-.10)/.82))**2;
 glow(c,fx,fy,Math.min(R*.46,120+z*R*.30),'#d9a56e',passA*.55);
 flare(c,fx,fy,55+z*160,'#ffddb2',passA*.60);
 const focal=Math.min(w,h)*.66,travel=k*k*.95+k*.68,trail=.030+speed*.095;
 c.save();c.globalCompositeOperation='screen';c.lineCap='round';
 // Perspective camera in a 3D particle field, with depth-scaled apparent velocity.
 const count=mobile?390:particles.length;
 for(let i=0;i<count;i++){
  const a=particles[i],depth=((a.z-travel)%2.65+2.65)%2.65+.075,old=depth+trail;
  const roll=.09*Math.sin(k*Math.PI*1.6),xx=a.x*Math.cos(roll)-a.y*Math.sin(roll),yy=a.x*Math.sin(roll)+a.y*Math.cos(roll);
  let x=cx+xx*focal/depth,y=cy+yy*focal/depth,x0=cx+xx*focal/old,y0=cy+yy*focal/old;
  if(x<-80||x>w+80||y<-80||y>h+80)continue;
  let alpha=clamp((2.55-depth)*.48)*a.lum*clamp((depth-.075)/.11),col=a.warm?'#e9c69e':'#b5dbff';
  let width=clamp(a.size/(depth*1.7),.35,2.2);
  const l=Math.hypot(x-x0,y-y0);
  if(l>2.5){let g=c.createLinearGradient(x0,y0,x,y);g.addColorStop(0,col+'00');g.addColorStop(1,col);c.globalAlpha=alpha*.72;c.strokeStyle=g;c.lineWidth=width;c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.stroke()}
  c.globalAlpha=alpha;dot(c,x,y,width*.55,col);
  if(a.lum>.88&&depth<.6){c.globalAlpha=1;glow(c,x,y,width*5,col,alpha*.48)}
 }
 c.restore();
 // Follow the photon, subtle amber curved light ribbons at center.
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){let a=i*2.1+k*4.2,rad=(.12+i*.04)*Math.min(w,h)*(1-.33*z);c.strokeStyle=i===1?'#acd9ff50':'#f4cb945e';c.lineWidth=.8+i*.25;c.beginPath();c.ellipse(cx,cy,rad*1.65,rad*.42,a,a+.12,a+1.68);c.stroke()}
 c.restore();glow(c,cx,cy,90+35*speed,'#e1b98c',.40);flare(c,cx,cy,30,'#f9dfb2',.8);
 lowerFade(c,w,h,mobile);vignette(c,w,h,.36);
}
function portal(c,w,h,data,t){
 const mobile=w<700,p=ease(8.08,10.25,t),x=mobile?w*.50:w*.72,y=mobile?h*.268:h*.45,R=Math.min(mobile?w*.315:w*.225,mobile?h*.168:h*.325),r=R*mix(.77,1,p),pal=data.birth.palette;
 background(c,w,h,1.08+(1-p)*.10,-w*.025,h*.005,0,.59);
 // Negative space for the left-aligned editorial data block.
 let shade=c.createLinearGradient(0,0,w*.82,0);shade.addColorStop(0,'#030912e8');shade.addColorStop(.62,'#03091255');shade.addColorStop(1,'#03091200');
 if(!mobile){c.fillStyle=shade;c.fillRect(0,0,w,h)}
 else{let g=c.createLinearGradient(0,h*.30,0,h);g.addColorStop(0,'#03091200');g.addColorStop(.55,'#030912df');g.addColorStop(1,'#030912f8');c.fillStyle=g;c.fillRect(0,0,w,h)}
 glow(c,x,y,r*2.4,pal[1].hex,.45);glow(c,x,y,r*1.60,'#456d97',.27);
 // Precision outer astronomical plate: different arc lengths, ticks, tiny alignment lines.
 c.save();c.globalAlpha=.72*p;
 for(let i=0;i<3;i++)arc(c,x,y,r+10+i*14,0,TAU,i===0?'#e6cba68e':'#9fbad33b',i===0?1.25:.7);
 const rr=r+44;
 for(let i=0;i<120;i++){
  let a=i*TAU/120,major=i%10===0,len=major?8:i%5===0?4:2;
  line(c,x+Math.cos(a)*rr,y+Math.sin(a)*rr,x+Math.cos(a)*(rr+len),y+Math.sin(a)*(rr+len),major?'#e4c8a88c':'#9bb5cb38',major?1:.6)
 }
 arc(c,x,y,rr+13,-2.58,-1.26,'#d5c09b94',1.2);arc(c,x,y,rr+13,.43,1.31,'#7cb9d19a',1.15);
 c.restore();
 // Back of inclined orbit (behind the circular birth-sky).
 c.save();c.translate(x,y);c.rotate(-.43);c.strokeStyle='#bcdae04f';c.lineWidth=.9;c.beginPath();c.ellipse(0,0,r*1.48,r*.46,0,Math.PI,TAU);c.stroke();c.restore();
 // textured circular window, same date/time and weather as the rest of the site
 const cv=getSky(data,900,900,true);c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();c.drawImage(cv,x-r,y-r,r*2,r*2);
 // slight inside rim darkening, creates physical lens depth, not an opaque white disk
 let v=c.createRadialGradient(x-r*.10,y-r*.11,r*.56,x,y,r);v.addColorStop(0,'#03071300');v.addColorStop(.9,'#03071300');v.addColorStop(1,'#03071378');c.fillStyle=v;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
 arc(c,x,y,r+.7,0,TAU,'#e9d1ab',1.35);
 arc(c,x,y,r+2.7,-2.8,-1.4,'#fff0c4bf',1.2);
 c.save();c.translate(x,y);c.rotate(-.43);c.strokeStyle='#e5c49d83';c.lineWidth=1.2;c.beginPath();c.ellipse(0,0,r*1.48,r*.46,0,0,Math.PI);c.stroke();
 const angle=-.16,px=Math.cos(angle)*r*1.48,py=Math.sin(angle)*r*.46;glow(c,px,py,22,'#f5d5a5',.68);dot(c,px,py,2.8,'#fff1ce');c.restore();
 if(!mobile){
   c.save();c.font='11px monospace';c.fillStyle='#d5e2eb';c.textAlign='center';c.globalAlpha=.85*p;
   c.fillText('FIG. 01  /  THE SKY OF ORIGIN',x,y+r+73);
   c.fillStyle='#aabdd0';c.font='10px monospace';c.fillText(`${data.lat.toFixed(3)}°  /  ${data.lon.toFixed(3)}°`,x,y+r+91);c.restore();
 }
 vignette(c,w,h,.32);
}
// Draw crossfades without restarting particle clocks. No flash cuts.
function transition(c,w,h,data,t,a,b,from,to){
 from(c,w,h,data,t);const k=ease(a,b,t);if(k>0){c.save();c.globalAlpha=k;
 // Compositing a complete second shot on a pre-allocated offscreen surface keeps its
 // internal glows/alphas correct and avoids multiplying the crossfade twice.
 let k2=`${Math.round(w)}x${Math.round(h)}`;if(cache.mix?.key!==k2){let cv=document.createElement('canvas');cv.width=Math.round(w);cv.height=Math.round(h);cache.mix={key:k2,cv}}
 let o=cache.mix.cv.getContext('2d');o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,w,h);to(o,w,h,data,t);c.drawImage(cache.mix.cv,0,0,w,h);c.restore()}
}
function render(c,w,h,data,t){
 if(!data||w<2||h<2)return;
 c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';
 if(t<2.22)opening(c,w,h,data,t);
 else if(t<2.90)transition(c,w,h,data,t,2.22,2.90,opening,earth);
 else if(t<4.53)earth(c,w,h,data,t);
 else if(t<5.12)transition(c,w,h,data,t,4.53,5.12,earth,fly);
 else if(t<7.91)fly(c,w,h,data,t);
 else if(t<8.80)transition(c,w,h,data,t,7.91,8.80,fly,portal);
 else portal(c,w,h,data,t);
 c.restore();
}
function intro(c,w,h){background(c,w,h,1.08,0,0,0,.47);const m=w<700;
 if(ok(images.film_earth)){let r=Math.min(w,h)*(m?.36:.43),s=r/.435;let x=m?w*.50:w*.80,y=m?h*.22:h*.47;c.save();c.globalAlpha=m?.37:.68;c.drawImage(images.film_earth,x-s/2,y-s/2,s,s);c.restore()}
 let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#030912b9');g.addColorStop(.54,'#0309128c');g.addColorStop(1,'#03091210');c.fillStyle=g;c.fillRect(0,0,w,h);vignette(c,w,h,.55)}
window.FirstLightFilm={ready,render,intro,duration:DURATION};
})();
