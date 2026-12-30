/* V9 / radial atlas. Distance is log-scaled; vertical offsets are typographic, not sky coordinates. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const seed=i=>{let n=Math.sin(i*127.1+33.9)*43758.5453;return n-Math.floor(n)};
const atlasNebula=new Image();atlasNebula.src=window.FILM_ART?.film_nebula||'';
let signature='',active=null,latest=null,positions=[],pinned=false,lastCardKey='';
const lines={
 '比邻星':'最近的恒星邻居，也隔着四年多的光阴。',
 '巴纳德星':'它在遥远的红光中，默默穿过岁月。',
 '天狼星':'最明亮的夜空恒星，送来的也是过去的光。',
 '波江座ε':'另一颗近邻恒星，让人想起尚未抵达的远方。',
 '南河三':'冬夜三角的一角，保存着十余年前的地球。',
 '鲸鱼座τ':'一颗近邻的类太阳恒星，照着它自己的时间。',
 '河鼓二':'传说里的牛郎，也有一段以光年计的距离。',
 '织女星':'夏夜抬头，见到的其实是多年前的织女星。',
 '大角星':'橙色的光，携着几十年前的消息。',
 '银河系中心':'这里的光程尺度，已远远超出一生。'
};
function starCard(s,button,pin=false){
 if(!s)return;active=s.name;pinned=pin||pinned;const key=s.name+'|'+s.emission+'|'+s.stage;if(lastCardKey===key&&!$('atlas-card').hidden)return;lastCardKey=key;
 const box=$('atlas-card');box.hidden=false;
 $('atlas-name').textContent=s.name;$('atlas-dist').textContent=`距地球约 ${s.distance_ly.toLocaleString('zh-CN')} 光年 · ${s.constellation}`;
 $('atlas-year').textContent=s.emission;$('atlas-age').textContent=s.stage==='出生前'?'那时，你还没有出生。':`那时的你：${s.stage}`;
 $('atlas-story').textContent=lines[s.name]||s.description;
 document.querySelectorAll('.atlas-node').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.name===active)));
}
function close(){active=null;pinned=false;lastCardKey='';$('atlas-card').hidden=true;document.querySelectorAll('.atlas-node').forEach(b=>b.setAttribute('aria-pressed','false'))}
function ensureNodes(stars,points,w,h){
 const host=$('atlas-nodes'),key=stars.map(s=>s.name).join('|');
 if(signature!==key){signature=key;host.replaceChildren();stars.forEach((s,i)=>{
  const b=document.createElement('button');b.type='button';b.className='atlas-node';b.dataset.name=s.name;b.setAttribute('aria-label',`${s.name}，${s.distance_ly} 光年，查看详情`);b.setAttribute('aria-pressed','false');
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!pinned)starCard(latest[i],b)};
  b.onfocus=()=>starCard(latest[i],b);
  b.onclick=()=>{pinned=false;starCard(latest[i],b,true)};
  b.onkeydown=e=>{if(e.key==='Escape'){close();e.stopPropagation()}};
  host.append(b)
 })}latest=stars;positions=points;
 [...host.children].forEach((b,i)=>{let p=points[i];b.style.left=(p.x/w*100)+'%';b.style.top=(p.y/h*100)+'%'});
}
function draw(c,w,h,current,slow,t=0){
 let all=current.journey.stars,ss=all.filter(s=>s.distance_ly<1000),gal=all.find(s=>s.name==='银河系中心');
 const compact=w<550,pad=compact?24:58,end=w-pad,top=h*.28,bottom=h*.72,span=end-pad,max=Math.max(45,Math.ceil(current.journey.years/10)*10),pal=current.birth.palette[2].hex;
 let x=ly=>pad+Math.min(1,Math.log1p(Math.max(0,ly))/Math.log1p(max))*span;
 c.clearRect(0,0,w,h);c.fillStyle='#081321';c.fillRect(0,0,w,h);if(atlasNebula.complete&&atlasNebula.naturalWidth){c.save();c.globalAlpha=.29;let k=Math.max(w/atlasNebula.naturalWidth,h/atlasNebula.naturalHeight);c.drawImage(atlasNebula,(w-atlasNebula.naturalWidth*k)/2,(h-atlasNebula.naturalHeight*k)/2,atlasNebula.naturalWidth*k,atlasNebula.naturalHeight*k);c.restore()}
 function line(a,b,d,e,col,l=1){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
 function dot(a,b,r,col){c.fillStyle=col;c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill()}
 function glow(a,b,r,col){let g=c.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(a-r,b-r,r*2,r*2)}
 glow(w*.67,h*.30,w*.55,'#33547466');glow(w*.24,h*.78,w*.38,'#74614c32');
 for(let i=0;i<260;i++){let a=seed(i+500)*w,b=seed(i+900)*h,r=.22+seed(i+1700)**6*1.35;dot(a,b,r,i%7?'#bdd8ed48':'#e9c99c66')}
 c.font=`${compact?10:12}px sans-serif`;c.textAlign='left';c.fillStyle='#d9e6ef';c.fillText('01  OUTBOUND · 出发',pad,23);c.fillText('02  RETURN · 回望',pad,h*.58);
 let last=-100;for(let v of [0,1,2,5,10,20,40,80,120].filter(v=>v<=max)){let a=x(v);if(a-last<32)continue;last=a;line(a,top+13,a,bottom-15,'#8ca9bf25',.8);c.fillStyle='#9db1c1';c.textAlign='center';c.fillText(v+' ly',a,h*.49)}
 line(pad,top,end,top,'#69849b88',1);line(pad,bottom,end,bottom,'#69849b88',1);line(pad,top,pad,bottom,'#7695aa55',1);
 for(let i=1;i<=4;i++){let a=pad+span*i/5;line(a,bottom,a+7,bottom-4,'#8ecac5',1);line(a,bottom,a+7,bottom+4,'#8ecac5',1)}
 const points=[],used=[];let labelLast=-100;
 for(let i=0;i<ss.length;i++){const s=ss[i],a=x(s.distance_ly);
  // Stagger dense distances vertically; all x positions still match the scale.
  let levels=[0,-1,1,-2,2],level=levels.find(l=>used.every(p=>Math.abs(p.x-a)>=(compact?26:31)||Math.abs(p.level-l)>=1));if(level===undefined)level=levels[i%5];
  const b=bottom+level*(compact?29:30);used.push({x:a,level});points.push({x:a,y:b});
  line(a,top-5,a,top+6,'#b9ccda88');if(level)line(a,bottom,a,b,'#b0d4dc50');
  glow(a,b,12,'#b5d4f244');dot(a,b,2.7,'#dce8f0');
  if(a-labelLast>(compact?48:73)){c.fillStyle='#e2e9ed';c.textAlign='center';c.fillText(s.name,Math.max(pad+14,Math.min(end-14,a)),top-18);labelLast=a}
 }
 if(gal){points.push({x:end,y:h-15});c.textAlign='right';c.fillStyle='#c3d2dc';c.fillText('银河中心 ↗',end-15,h-12);glow(end,h-15,11,'#dfd0ab55')}
 const xx=x(slow.travel_ly);if(xx>pad){let g=c.createLinearGradient(pad,0,xx,0);g.addColorStop(0,'#7caccb22');g.addColorStop(.55,'#89c9cbaa');g.addColorStop(1,pal);line(pad,top,xx,top,g,3);line(Math.max(pad,xx-span*.13),top,xx,top,pal+'80',5)}
 dot(pad,top,5,'#8dbacf');dot(pad,bottom,5,'#8dbacf');glow(pad,top,25,'#7cb7d055');
 let pulse=reduce.matches?0:(Math.sin(t*.0019)+1)/2;glow(xx,top,26+pulse*13,pal+'88');dot(xx,top,4.8,'#fff4d7');c.strokeStyle=pal+'aa';c.lineWidth=.8;c.beginPath();c.arc(xx,top,11+pulse*5,0,Math.PI*2);c.stroke();
 c.fillStyle='#f4d7a9';c.textAlign='center';c.fillText('你的光',Math.max(pad+20,Math.min(end-20,xx)),top+26);
 ensureNodes(gal?[...ss,gal]:ss,points,w,h);
 // Refresh dates after a new birth calculation, without rebuilding focused nodes.
 if(active){let s=latest.find(s=>s.name===active);if(s)starCard(s,null,pinned);else close()}
}
$('atlas-close').onclick=close;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)close()});
window.AtlasV9={draw,close};
})();
