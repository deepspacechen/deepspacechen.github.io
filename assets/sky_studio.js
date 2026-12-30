/* DEEPSPACE / 08 · HIGH-LATITUDE OBSERVATORY
   Artistic landscape with dynamically computed solar/lunar coordinates.
   Assets are original, local, and independent of date/city. No network. */
(()=>{
'use strict';
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const rgb=(a,b,t)=>'#'+hex(a).map((v,i)=>Math.round(mix(v,hex(b)[i],clamp(t))).toString(16).padStart(2,'0')).join('');
const seed=i=>{let v=Math.sin(i*127.1+91.7)*43758.5453123;return v-Math.floor(v)};
const assets={};
const ids=['terrain_day','terrain_night','shore_day','shore_night','cirrus','moon_surface'];
for(const id of ids){const im=new Image();im.src=window.SKY_ART?.[id]||'';assets[id]=im;}
const ready=Promise.all(ids.map(id=>{const im=assets[id];if(!im||im.complete)return Promise.resolve();return new Promise(resolve=>{im.addEventListener('load',resolve,{once:true});im.addEventListener('error',resolve,{once:true})})}));
const ok=im=>im&&im.complete&&im.naturalWidth;
function disk(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill()}
function stroke(c,pts,col,width=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function poly(c,pts,col){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill()}
function glow(c,x,y,r,color,alpha=1,inner=0){
 if(r<=0||alpha<=0)return;c.save();c.globalAlpha=clamp(alpha);const g=c.createRadialGradient(x,y,inner,x,y,r);
 g.addColorStop(0,color);g.addColorStop(.28,color.slice(0,7)+'28');g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
const stops=[
 [-90,'#050b18','#101d30','#172638'],[-18,'#080e20','#17243b','#273648'],
 [-12,'#14213d','#2a3d60','#665973'],[-6,'#25456d','#526e90','#ce9583'],
 [0,'#3d6895','#93a9bc','#f0c4a0'],[8,'#487da9','#9ac0d5','#e8d6bc'],
 [28,'#3979ae','#81b7d2','#d4e5e7'],[90,'#26659c','#73aecd','#c8e1e9']
];
function colors(alt,weather){
 let i=stops.findIndex(v=>v[0]>=alt);if(i<1)i=i===0?1:stops.length-1;
 let a=stops[i-1],b=stops[i],t=clamp((alt-a[0])/(b[0]-a[0]));
 let cols=[1,2,3].map(k=>rgb(a[k],b[k],t)),day=clamp((alt+10)/24);
 if(weather==='rain'||weather==='cloud'){
   let grey=weather==='rain'?.54:.35;cols=cols.map((v,k)=>rgb(v,day>.4?['#536e86','#899eac','#b6bdbe'][k]:['#142234','#253648','#394754'][k],grey));
 }
 if(weather==='sunset'&&alt>-14&&alt<17)cols[2]=rgb(cols[2],'#e5a285',.34);
 return cols;
}
const lunarCache=new Map();
function moon(c,x,y,r,m){
 if(!m||r<1)return;
 const size=160,key=(m.waxing?'w':'e')+Math.round(clamp(m.lit)*500);
 let canvas=lunarCache.get(key);
 if(!canvas){
   canvas=document.createElement('canvas');canvas.width=canvas.height=size;let q=canvas.getContext('2d');
   const src=assets.moon_surface;
   if(ok(src))q.drawImage(src,0,0,size,size);else{disk(q,size/2,size/2,size/2-1,'#e3dac8')}
   const im=q.getImageData(0,0,size,size),px=im.data,phase=Math.acos(clamp(2*m.lit-1,-1,1)),sx=Math.sin(phase)*(m.waxing?1:-1),sz=Math.cos(phase);
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const idx=(j*size+i)*4;if(!px[idx+3])continue;
     let nx=(i+.5-size/2)/(size/2),ny=(j+.5-size/2)/(size/2),nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
     let incidence=nx*sx+nz*sz,illum=clamp(incidence*16+.5),edge=clamp(incidence*1.3+.25),shade=.13+.87*illum*(.78+.22*edge);
     px[idx]=Math.round(px[idx]*shade);px[idx+1]=Math.round(px[idx+1]*shade);px[idx+2]=Math.round(px[idx+2]*shade+4*(1-illum));
   }
   q.putImageData(im,0,0);if(lunarCache.size>90)lunarCache.clear();lunarCache.set(key,canvas);
 }
 c.drawImage(canvas,x-r,y-r,2*r,2*r);
}
const stars=Array.from({length:750},(_,i)=>{
 let x=seed(i*4+1),y=seed(i*4+2),mag=seed(i*4+3),t=seed(i*4+4);
 return {x,y,mag,t}
});
function drawSky(c,w,h,f,mini=false,showMoon=true,time=0){
 if(!f||w<2||h<2)return;
 const horizon=h*.72,bank=h*.91,day=clamp((f.alt+13)/30),night=clamp((-f.alt-3)/16),cols=colors(f.alt,f.weather);
 const skyX=az=>w*(.025+.95*((az%360+360)%360)/360),skyY=alt=>horizon-clamp(alt,-3,90)/90*(horizon-h*.045);
 const sx=skyX(f.az),sy=skyY(f.alt),mx=skyX(f.moon.az),my=skyY(f.moon.alt);
 const sky=c.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,cols[0]);sky.addColorStop(.57,cols[1]);sky.addColorStop(1,cols[2]);
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 const twilight=clamp((f.alt+19)/17)*clamp((17-f.alt)/15);
 if(twilight>0)glow(c,sx,Math.max(horizon*.66,sy),Math.max(w*.40,h*.55),rgb(cols[2],'#f6bb86',.48)+'aa',twilight*.65);
 if(night>.03){
   // Decorative star field: never represented as a real astrometric chart.
   let visibility=night*(f.weather==='rain'?.07:f.weather==='cloud'?.21:1)*(1-.30*f.moon.lit*(f.moon.alt>0?1:0));
   for(let i=0;i<(f.weather==='stars'?750:420);i++){
     let s=stars[i],x=s.x*w,y=s.y*horizon,alpha=visibility*(.18+.82*Math.pow(s.mag,2))*(1-.58*Math.pow(s.y,3)),r=.27+Math.pow(s.mag,7)*Math.min(1.35,h*.003);
     c.globalAlpha=alpha*(.91+.09*Math.sin(time*.58+i*1.7));disk(c,x,y,r,s.t>.78?'#ffe1ae':s.t<.2?'#c4e2ff':'#eef5ff');
     if(s.mag>.984){c.globalAlpha=alpha*.42;glow(c,x,y,r*4,'#d0e6ff78',.8);stroke(c,[[x-3*r,y],[x+3*r,y]],'#f3f4ff55',.55);stroke(c,[[x,y-3*r],[x,y+3*r]],'#f3f4ff55',.55)}
   }c.globalAlpha=1;
 }
 let sunR=Math.max(5,h*.025),moonR=Math.max(7,h*.037);
 if(f.alt>=-.833){
   glow(c,sx,sy,h*.36,'#ffe1a963',.65);glow(c,sx,sy,sunR*4,'#fff0bbd0',.85);
   const g=c.createRadialGradient(sx-sunR*.3,sy-sunR*.3,0,sx,sy,sunR);g.addColorStop(0,'#fffdef');g.addColorStop(.8,'#fff3ce');g.addColorStop(1,'#f5d29b');disk(c,sx,sy,sunR,g);
 }
 if(showMoon&&f.moon.alt>0&&(night>.05||f.moon.lit>.18)){
   glow(c,mx,my,moonR*5,'#bacdf170',clamp(.2+night*.4)*f.moon.lit);moon(c,mx,my,moonR,f.moon);
 }
 // Atmospheric cirrus from an alpha texture, composited at weather-dependent opacity.
 if(ok(assets.cirrus)){
   c.save();c.beginPath();c.rect(0,0,w,horizon);c.clip();c.globalAlpha=({'clear':.10,'stars':.04,'sunset':.45,'cloud':.77,'rain':.78})[f.weather]||.1;
   c.filter=day<.25?'brightness(.36) saturate(.6)':f.weather==='sunset'?'sepia(.3)':'none';
   const drift=Math.sin(time*.035)*w*.025;c.drawImage(assets.cirrus,-w*.04+drift,-h*.02,w*1.08,h*.70);c.restore();
 }
 // Water takes the sky's color. The real mountain layer is mirrored in the lake.
 let water=c.createLinearGradient(0,horizon,0,bank);water.addColorStop(0,rgb(cols[2],day>.5?'#446c88':'#12273a',.5));water.addColorStop(.36,rgb(cols[1],'#193748',.52));water.addColorStop(1,day>.5?'#224655':'#0b1a28');
 c.fillStyle=water;c.fillRect(0,horizon,w,h-horizon);
 const terrain=document.createElement('canvas');terrain.width=Math.max(1,Math.round(w));terrain.height=Math.max(1,Math.round(h));
 const t=terrain.getContext('2d'),tw=Math.max(w,h*1.58),tx=(w-tw)/2,ty=h*.235,th=h*.675;
 const imageGrade=(ctx,base,lit,x,y,ww,hh)=>{
   if(ok(base))ctx.drawImage(base,x,y,ww,hh);
   if(ok(lit)){ctx.save();ctx.globalAlpha=day;ctx.drawImage(lit,x,y,ww,hh);ctx.restore()}
 };
 imageGrade(t,assets.terrain_night,assets.terrain_day,tx,ty,tw,th);
 if(!ok(assets.terrain_night)){
   poly(t,[[0,h*.61],[w*.20,h*.48],[w*.42,h*.66],[w*.70,h*.43],[w,h*.58],[w,horizon],[0,horizon]],rgb('#142638','#507d92',day));
 }
 c.save();c.beginPath();c.rect(0,horizon,w,bank-horizon+.02*h);c.clip();c.globalAlpha=.48;
 // Many horizontally displaced narrow reflection bands create a slightly wind-rippled lake.
 for(let i=0;i<50;i++){
   let y=horizon+i*(bank-horizon)/50,band=(bank-horizon)/50+1,sourceY=horizon-(y-horizon)*1.70,sh=band*1.70;
   if(sourceY-sh<0)continue;
   let dx=Math.sin(i*.83+time*.65)*(.8+i*.045)*(w/1000);
   c.save();c.translate(dx,y+band);c.scale(1,-1);c.drawImage(terrain,0,sourceY-sh,terrain.width,sh,0,0,w,band);c.restore();
 }c.restore();
 c.drawImage(terrain,0,0,w,h);
 if(f.alt>-.833||showMoon&&f.moon.alt>0&&f.moon.lit>.13){
   const isSun=f.alt>-.833,x=isSun?sx:mx,brightness=isSun?1:f.moon.lit*.42;
   c.save();c.beginPath();c.rect(0,horizon,w,bank-horizon);c.clip();
   for(let i=0;i<65;i++){
     let v=seed(2100+i),y=horizon+(bank-horizon)*v,spread=(.012+.05*v)*w,dx=(seed(i+2300)-.5)*spread*2;
     c.globalAlpha=brightness*(.05+.35*seed(i+2400))*(1-v*.65);
     stroke(c,[[x+dx-spread*.16,y],[x+dx+spread*.24,y]],isSun?'#f8d3a2':'#c4d7ec',.45+v*.9);
   }c.restore();
 }
 for(let i=0;i<170;i++){
   let x=seed(i+1000)*w,y=horizon+(bank-horizon)*seed(i+1200),len=(.007+.032*seed(i+1400))*w;
   c.globalAlpha=(day*.07+.055)*(1+(y-horizon)/(bank-horizon))*(.82+.18*Math.sin(time*.7+i));stroke(c,[[x,y],[Math.min(w,x+len),y]],'#d7e3e9',.55);
 }c.globalAlpha=1;
 // Foreground stones and an actual standing observer, in a back-facing wind jacket.
 imageGrade(c,assets.shore_night,assets.shore_day,0,0,w,h);
 if(!ok(assets.shore_night))poly(c,[[0,bank],[w,bank],[w,h],[0,h]],'#14232d');
 if(!mini){
   const x=w*.66,y=h*.968,bh=Math.max(26,h*.119),u=bh/100;
   const light=day>.42?'#c6d1cf':'#718696',coat=rgb('#304352','#526976',day),accent=rgb('#9f7752','#e3ac69',day);
   // Physical foot contact and shadow (horizontal screen projection, scaled to fit).
   c.save();c.translate(x,y);c.scale(u,u);
   let contact=c.createRadialGradient(0,0,0,0,0,18);contact.addColorStop(0,'#02070c95');contact.addColorStop(1,'#02070c00');
   c.scale(1,.28);disk(c,0,0,19,contact);c.restore();
   if(f.shadow!==null){let len=Math.min(w*.33,bh*f.shadow*.58),direction=x>=sx?1:-1;
     poly(c,[[x-6*u,y],[x+7*u,y],[x+direction*len,y+h*.018],[x+direction*len-8*u,y+h*.018]],'#01060b58')}
   c.save();c.translate(x,y);c.scale(u,u);c.lineJoin='round';c.lineCap='round';
   // trousers, boots and jacket contours. Every limb begins at its corresponding joint.
   poly(c,[[-12,-47],[-1,-45],[-3,-21],[-8,-4],[-17,-4],[-15,-24]],rgb('#14252e','#344957',day));
   poly(c,[[1,-46],[13,-47],[13,-24],[17,-4],[7,-4],[3,-24]],rgb('#192c38','#405562',day));
   poly(c,[[-17,-6],[-8,-6],[-5,-1],[-18,0],[-21,-2]],'#101c27');poly(c,[[7,-6],[17,-6],[21,-2],[20,0],[6,0]],'#101c27');
   c.fillStyle=coat;c.beginPath();c.moveTo(-10,-77);c.quadraticCurveTo(-17,-74,-20,-65);c.lineTo(-16,-45);c.quadraticCurveTo(0,-39,17,-45);c.lineTo(20,-65);c.quadraticCurveTo(15,-76,8,-77);c.closePath();c.fill();
   poly(c,[[-18,-67],[-24,-58],[-25,-41],[-18,-39],[-15,-55],[-11,-68]],rgb('#263b48','#46606b',day));
   poly(c,[[18,-67],[24,-57],[26,-41],[19,-39],[15,-54],[11,-68]],rgb('#293e4c','#5f7680',day));
   disk(c,-21,-40,3.4,rgb('#96795e','#d8bda0',day));disk(c,22,-40,3.4,rgb('#96795e','#d8bda0',day));
   // Backpack in dark woven material, straps and seam.
   c.fillStyle=rgb('#182b38','#304855',day);c.beginPath();c.roundRect(-12,-70,24,31,5);c.fill();
   stroke(c,[[-8,-70],[-9,-45]],'#afbdc645',1.2);stroke(c,[[8,-70],[9,-45]],'#afbdc645',1.2);stroke(c,[[-10,-51],[10,-51]],'#c5d3cf30',.9);
   // Collar, hood and cap; warm accent is a scarf rather than a blank yellow circle.
   c.fillStyle=rgb('#324754','#7b8f95',day);c.beginPath();c.ellipse(0,-76,12,7,0,0,TAU);c.fill();
   c.fillStyle=rgb('#837563','#d3b599',day);c.beginPath();c.ellipse(0,-88,8.2,10,0,0,TAU);c.fill();
   c.fillStyle=rgb('#172938','#3c535f',day);c.beginPath();c.ellipse(-.8,-90,9,8,-.12,Math.PI,TAU);c.lineTo(8,-86);c.quadraticCurveTo(-1,-83,-9,-86);c.closePath();c.fill();
   stroke(c,[[-11,-77],[0,-74],[11,-77]],accent,4);
   c.fillStyle=accent;c.beginPath();c.moveTo(8,-77);c.quadraticCurveTo(17,-79,24,-74+Math.sin(time*.9)*1.2);c.quadraticCurveTo(20,-69,13,-73);c.lineTo(9,-73);c.closePath();c.fill();
   stroke(c,[[-15,-61],[-15,-48]],light+'50',.8);stroke(c,[[-8,-33],[-10,-17],[-13,-9]],light+'35',.8);stroke(c,[[9,-33],[10,-20],[13,-8]],light+'35',.8);stroke(c,[[-11,-64],[-11,-57],[11,-57],[11,-64]],light+'30',.7);stroke(c,[[13,-61],[14,-47]],light+'50',.8);
   c.restore();
   // A few fine grasses at the outer edges, never in front of the figure.
   c.save();c.lineCap='round';for(let side of [0,1])for(let i=0;i<23;i++){
     let x0=(side?.86:0)*w+seed(i+side*200+3000)*w*.14,y0=h*(.98+seed(i+3010)*.02),l=h*(.009+.026*seed(i+3020)),dx=(seed(i+3100)-.5)*l;
     c.strokeStyle=rgb('#172c37','#4f6561',day);c.lineWidth=.6+seed(i+3200)*.5;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(x0+dx*.1,y0-l*.55,x0+dx,y0-l);c.stroke();
   }c.restore();
 }
 if(f.weather==='rain'){
   for(let i=0;i<155;i++){let len=6+seed(i+4200)*15,x=((seed(i+4000)*w-time*(12+len*.5))%w+w)%w,y=(seed(i+4100)*h+time*(40+len*2))%h;stroke(c,[[x,y],[x-len*.24,y+len]],'#cadce445',.55)}
 }
 // Restrained lens vignette ties all layers together, without dimming the data overlay.
 const vignette=c.createRadialGradient(w*.50,h*.43,Math.min(w,h)*.30,w*.50,h*.43,Math.hypot(w,h)*.58);vignette.addColorStop(0,'#050b1600');vignette.addColorStop(1,'#050b1647');c.fillStyle=vignette;c.fillRect(0,0,w,h);
}
window.SkyStudio={draw:drawSky,moon,ready,colors};
})();
