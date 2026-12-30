/* V9 · Darkroom. Local Canvas art, matched editorial layout with Pillow. */
(()=>{
'use strict';
const seed=i=>{let n=Math.sin(i*78.233+21.137)*43758.5453;return n-Math.floor(n)};
function render(kind,first,pair){
 const [w,h]=({ticket:[1600,900],wallpaper:[1080,1920],pair:[1200,1200]})[kind],cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d'),a=first.birth,b=pair?.second.birth,pal=a.palette,ink='#f4ead8',gold='#e4c599',mute='#b9cbd9';
 const font='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
 function txt(s,x,y,size=26,col=ink,align='left',weight=400,limit=w*.86){c.font=`${weight} ${size}px ${font}`;c.fillStyle=col;c.textAlign=align;while(c.measureText(s).width>limit&&size>15){size-=1;c.font=`${weight} ${size}px ${font}`}c.fillText(s,x,y)}
 function tracking(s,x,y,size,space,col=gold,align='left'){c.font=`${size}px monospace`;let widths=[...s].map(a=>c.measureText(a).width),total=widths.reduce((a,b)=>a+b,0)+space*(s.length-1);if(align==='center')x-=total/2;c.fillStyle=col;c.textAlign='left';[...s].forEach((a,i)=>{c.fillText(a,x,y);x+=widths[i]+space})}
 function line(x,y,x2,y2,col='#a6b9cb50',width=1){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
 function disk(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function glow(x,y,r,col,alpha=.55){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');c.save();c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
 let g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#07111e');g.addColorStop(.62,'#102031');g.addColorStop(1,'#081321');c.fillStyle=g;c.fillRect(0,0,w,h);
 glow(w*.76,h*.42,Math.min(w,h)*.85,pal[0].hex,.65);glow(w*.15,h*.8,Math.min(w,h)*.6,pal[1].hex,.20);if(kind==='pair')glow(w*.83,h*.55,w*.59,b.palette[1].hex,.24);
 for(let i=0;i<340;i++){let x=seed(i+800)*w,y=seed(i+1200)*h,r=.35+seed(i+600)**5*1.65;c.globalAlpha=.10+.45*seed(i+1500);disk(x,y,r,i%7?'#c4d9ed':'#f0d2a2')}c.globalAlpha=1;
 function portal(x,y,r,f){glow(x,y,r*1.7,f.palette[1].hex,.38);c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();c.translate(x-r,y-r);window.SkyStudio.draw(c,r*2,r*2,f,true);c.restore();
  for(let i=0;i<3;i++){c.strokeStyle=i?'#adc5d233':'#e7cda4b0';c.lineWidth=i?1:2;c.beginPath();c.arc(x,y,r+7+i*17,0,Math.PI*2);c.stroke()}
  c.save();c.translate(x,y);c.rotate(-.43);c.strokeStyle='#ead0a46a';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,r*1.25,r*.39,0,0,Math.PI*2);c.stroke();disk(r*1.22,0,3.8,'#f9e3b9');c.restore();
 }
 function colors(p,x,y,width){let step=width/3;p.forEach((v,i)=>{let xx=x+i*step;c.fillStyle=v.hex;c.fillRect(xx,y,step-12,32);txt(v.name,xx,y+66,22,ink,'left',400,step-12);txt(v.hex.toUpperCase(),xx,y+92,17,mute,'left',400,step-12)})}
 const serial=()=>{let n=2166136261;for(const ch of [a.local.slice(0,10),a.time,first.city,a.weather].join('|'))n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;return n.toString(16).toUpperCase().padStart(8,'0')};
 const stamp=f=>`SUN ${f.alt.toFixed(2)}°   /   MOON ${(f.moon.lit*100).toFixed(1)}%`;
 const date=f=>f.local.slice(0,10)+'  '+f.time;
 if(kind==='ticket'){
  tracking('01 / LIGHT ARCHIVE',95,100,23,3);line(95,125,w-95,125);
  txt('你出生那天的光',95,265,74,ink,'left',600,760);
  txt(`${first.name}   /   ${date(a)}`,98,329,34,mute,'left',400,730);
  txt('那一天，光从这里出发。',98,399,30,gold);
  colors(pal,98,490,615);portal(1160,465,283,a);
  txt(`${first.lat.toFixed(3)}°  /  ${first.lon.toFixed(3)}°`,98,699,25,mute);
  tracking(stamp(a),98,765,19,1.3,mute);line(95,806,w-95,806);
  tracking('THE FIRST LIGHT',98,851,18,2);tracking('NO. '+serial(),w-310,851,18,1.5,mute);
 }else if(kind==='wallpaper'){
  tracking('02 / THE FIRST LIGHT',w/2,336,20,3,gold,'center');portal(w/2,876,343,a);
  txt('你出生那天的光',w/2,1360,62,ink,'center',600);
  txt(`${first.name}  /  ${date(a)}`,w/2,1442,30,mute,'center');
  txt('在浩瀚中，收藏这一刻。',w/2,1518,30,gold,'center');
  colors(pal,270,1590,540);tracking(stamp(a),w/2,1801,19,1.3,mute,'center');
 }else{
  tracking('03 / TWO LIGHTS',w/2,110,22,3,gold,'center');line(85,140,w-85,140);
  txt('两束光，相遇在此刻。',w/2,238,57,ink,'center',600);
  line(300,492,900,492,'#b8d4da77',1.5);portal(305,493,205,a);portal(895,493,205,b);
  for(const [x,f] of [[305,a],[895,b]]){window.SkyStudio.moon(c,x-85,735,20,f.moon);txt('出生月相 '+(f.moon.lit*100).toFixed(1)+'%',x-53,742,17,mute,'left')}
  txt(first.name,305,787,34,ink,'center');txt(pair.second.name,895,787,34,ink,'center');
  txt(date(a),305,824,24,mute,'center');txt(date(b),895,824,24,mute,'center');
  for(const [x,f] of [[305,a],[895,b]]){f.palette.forEach((v,i)=>{c.fillStyle=v.hex;c.fillRect(x-108+i*72,842,66,9)})}
  tracking('LIGHT-TRAVEL DISTANCE',w/2,920,19,2,gold,'center');txt(pair.distance,w/2,988,55,ink,'center',600);
  txt(`光程中点  ${pair.midpoint.slice(0,10)} UTC`,w/2,1054,27,mute,'center');line(85,1106,w-85,1106);
  txt('两次出发，同一片宇宙。',w/2,1152,23,gold,'center');
 }
 return cv;
}
window.PrintV9={render};
})();
