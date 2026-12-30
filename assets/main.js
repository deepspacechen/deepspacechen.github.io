/* DEEPSPACE / Vol.03 — 原生 JavaScript
   一套脚本服务四页。交互与物理模型分离；不使用外部接口或追踪代码。 */
(()=>{
"use strict";
const $ = (s, parent=document) => parent.querySelector(s);
const $$ = (s, parent=document) => [...parent.querySelectorAll(s)];
const clamp = (n,lo,hi) => Math.max(lo, Math.min(hi,n));
const rad = Math.PI/180;
const motion = matchMedia("(prefers-reduced-motion: reduce)");

// 01 / 观测台：统一的时间变量控制三维投影、光轨与卫星。
function initOrbit(){
  const canvas=$("#orbit-canvas");
  if(!canvas) return;
  const ctx=canvas.getContext("2d");
  if(!ctx) return;
  const btn=$("#orbit-toggle"), status=$("#orbit-status");
  let W=1,H=1,dpr=1,t=0,last=0,frame=0,visible=true,paused=motion.matches;
  let targetX=0,targetY=0,x=0,y=0;
  let seed=183;
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const stars=Array.from({length:142},()=>[rand(),rand(),rand(),rand()]);
  const ringDefs=[
    {r:1.58,tilt:.99,az:-.54,color:[225,190,136],opacity:.78},
    {r:1.74,tilt:1.09,az:-.46,color:[122,181,191],opacity:.48},
    {r:1.38,tilt:.52,az:.95,color:[134,200,204],opacity:.57},
    {r:1.94,tilt:1.29,az:.30,color:[101,146,162],opacity:.30}
  ];
  // A synthetic planet, not an Earth map: continuous 3-D noise sampled on a unit sphere.
  const globe=document.createElement("canvas"),N=224,TW=384,TH=192;
  globe.width=globe.height=N;const gc=globe.getContext("2d"),pixels=gc.createImageData(N,N);
  const tex=new Float32Array(TW*TH*2),normals=[];
  const fract=v=>v-Math.floor(v);
  function hash(x,y,z){return fract(Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453)}
  function noise(x,y,z){
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),sx=fract(x),sy=fract(y),sz=fract(z);
    const u=sx*sx*(3-2*sx),v=sy*sy*(3-2*sy),w=sz*sz*(3-2*sz),lerp=(a,b,t)=>a+(b-a)*t;
    return lerp(lerp(lerp(hash(ix,iy,iz),hash(ix+1,iy,iz),u),lerp(hash(ix,iy+1,iz),hash(ix+1,iy+1,iz),u),v),lerp(lerp(hash(ix,iy,iz+1),hash(ix+1,iy,iz+1),u),lerp(hash(ix,iy+1,iz+1),hash(ix+1,iy+1,iz+1),u),v),w);
  }
  for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){
    let a=i/TW*Math.PI*2,b=(j/(TH-1)-.5)*Math.PI,px=Math.cos(b)*Math.cos(a),py=Math.sin(b),pz=Math.cos(b)*Math.sin(a);
    let n=0,cloud=0;
    for(let k=0;k<5;k++){const scale=2.5*2**k,weight=.53**k;n+=noise(px*scale+22,py*scale-11,pz*scale+9)*weight;cloud+=noise(px*scale+5,py*scale+33,pz*scale-3)*weight}
    let idx=(j*TW+i)*2;tex[idx]=n/1.99;tex[idx+1]=cloud/1.99;
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){let nx=(i+.5-N/2)/(N/2),ny=(j+.5-N/2)/(N/2),r2=nx*nx+ny*ny;if(r2<1){let z=Math.sqrt(1-r2);normals.push([4*(j*N+i),nx,ny,z,Math.min(1,(1-Math.sqrt(r2))*N/2)])}}
  let lastSurface=[99,99,99];
  function sphere(a,b,spin){
    if(Math.abs(a-lastSurface[0])<.015&&Math.abs(b-lastSurface[1])<.015&&Math.abs(spin-lastSurface[2])<.014)return;
    lastSurface=[a,b,spin];
    let ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),p=pixels.data;
    for(const [idx,nx,ny,nz,alpha] of normals){
      // Inverse camera rotation: matching the project() transformation exactly.
      let Y=ny*cb+nz*sb,Z=-ny*sb+nz*cb,X=nx*ca-Z*sa,Z2=nx*sa+Z*ca;
      let u=((Math.atan2(Z2,X)+spin)/(Math.PI*2)+2)%1,v=Math.asin(Math.max(-1,Math.min(1,Y)))/Math.PI+.5;
      let ti=(Math.min(TH-1,Math.max(0,Math.floor(v*TH)))*TW+Math.floor(u*TW))*2,land=tex[ti],cloud=tex[ti+1];
      let continental=clamp((land-.47)*6,0,1),wisps=clamp((cloud-.56)*5,0,.66);
      let shade=.20+.80*clamp(-.60*nx-.48*ny+.64*nz,0,1),rim=(1-nz)**4;
      let br=18+continental*57+wisps*44,bg=48+continental*49+wisps*47,bb=70+continental*38+wisps*46;
      p[idx]=clamp(br*shade+rim*27,0,255);p[idx+1]=clamp(bg*shade+rim*58,0,255);p[idx+2]=clamp(bb*shade+rim*72,0,255);p[idx+3]=alpha*255;
    }gc.putImageData(pixels,0,0);
  }
  function size(){
    const b=canvas.getBoundingClientRect();
    W=Math.max(1,b.width); H=Math.max(1,b.height);
    dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    draw();
  }
  function rotate(p,a,b){
    const c=Math.cos(a),s=Math.sin(a),d=Math.cos(b),e=Math.sin(b);
    const X=p[0]*c+p[2]*s,Z=-p[0]*s+p[2]*c;
    return [X,p[1]*d-Z*e,p[1]*e+Z*d];
  }
  function draw(){
    if(W<2||H<2)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const cx=W*.5+x*Math.min(W,H)*.043,cy=H*.5+y*Math.min(W,H)*.043,R=Math.min(W,H)*.218;
    // Screen x/y and the projected near hemisphere move in the same direction.
    // A positive pitch rotates a near point upward in this y-down canvas, hence -y.
    const viewA=.27+x*.52,viewB=-.10-y*.43;
    canvas.dataset.centerX=cx.toFixed(2);canvas.dataset.centerY=cy.toFixed(2);
    canvas.dataset.yaw=viewA.toFixed(4);canvas.dataset.pitch=viewB.toFixed(4);
    function project(p){const q=rotate(p,viewA,viewB);return [cx+q[0]*R,cy+q[1]*R,q[2]];}
    function ringPoint(def,a){
      const X=def.r*Math.cos(a),Y=def.r*Math.sin(a)*Math.cos(def.tilt),Z=def.r*Math.sin(a)*Math.sin(def.tilt);
      return [X*Math.cos(def.az)-Y*Math.sin(def.az),X*Math.sin(def.az)+Y*Math.cos(def.az),Z];
    }
    // 星点与精密仪器刻度。
    for(const [sx,sy,v,phase] of stars){
      const px=(sx*W+x*4*(.4+v)+W)%W,py=(sy*H+y*4*(.4+v)+H)%H;
      const alpha=(.13+v*.46)*(.86+.14*Math.sin(t*.3+phase*6.28));
      ctx.fillStyle=`rgba(195,220,231,${alpha})`;
      ctx.beginPath();ctx.arc(px,py,v>.95?1.25:.45+v*.45,0,Math.PI*2);ctx.fill();
    }
    const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,R*2.35);
    glow.addColorStop(0,"rgba(117,182,194,.13)");glow.addColorStop(.58,"rgba(79,130,151,.07)");glow.addColorStop(1,"rgba(79,130,151,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.translate(cx,cy);
    ctx.strokeStyle="rgba(149,187,199,.19)";ctx.lineWidth=.65;
    for(const r of [1.12,1.73,2.04]){
      ctx.beginPath();ctx.setLineDash(r===2.04?[2,6]:[]);ctx.arc(0,0,R*r,0,Math.PI*2);ctx.stroke();
    }
    ctx.setLineDash([]);
    for(let i=0;i<120;i++){
      const a=i*Math.PI/60, inner=R*(i%10===0?1.91:1.985),outer=R*2.04;
      ctx.strokeStyle=i%10===0?"rgba(224,190,137,.42)":"rgba(155,190,200,.16)";
      ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();
    }
    ctx.strokeStyle="rgba(164,193,205,.15)";ctx.setLineDash([3,6]);
    ctx.beginPath();ctx.moveTo(-R*2.3,0);ctx.lineTo(R*2.3,0);ctx.moveTo(0,-R*2.3);ctx.lineTo(0,R*2.3);ctx.stroke();ctx.restore();
    // 后半光轨 → 球体 → 前半光轨，保证真实遮挡顺序。
    function drawRings(front){
      for(const def of ringDefs){
        const [r,g,b]=def.color;
        ctx.lineWidth=def.r===1.58?1.25:.8;
        for(let i=0;i<180;i++){
          const a=i*Math.PI/90,beta=(i+1)*Math.PI/90;
          const p=project(ringPoint(def,a)),q=project(ringPoint(def,beta));
          const z=(p[2]+q[2])/2;
          if((z>=0)!==front)continue;
          ctx.strokeStyle=`rgba(${r},${g},${b},${def.opacity*(front?1:.46)})`;
          ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
        }
      }
    }
    drawRings(false);
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.clip();
    sphere(viewA,viewB,t*.055);
    ctx.drawImage(globe,cx-R,cy-R,2*R,2*R);
    // 光照球体经纬线，仅绘制朝向观测者的部分。
    function sphereLine(fn,opacity){
      let prev=null;
      ctx.lineWidth=.65;
      for(let i=0;i<=180;i++){
        const p=project(fn(i*Math.PI/90));
        if(prev&&p[2]>=0&&prev[2]>=0){
          ctx.strokeStyle=`rgba(151,202,209,${opacity*(.4+.6*p[2])})`;
          ctx.beginPath();ctx.moveTo(prev[0],prev[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();
        }
        prev=p;
      }
    }
    const phi=t*.085;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6+phi;
      sphereLine(v=>[Math.cos(a)*Math.sin(v),Math.cos(v),Math.sin(a)*Math.sin(v)],.18);
    }
    for(let i=-4;i<=4;i++){
      const a=i*Math.PI/12;
      sphereLine(v=>[Math.cos(a)*Math.cos(v+phi),Math.sin(a),Math.cos(a)*Math.sin(v+phi)],.16);
    }
    ctx.restore();
    ctx.strokeStyle="rgba(159,203,209,.55)";ctx.lineWidth=.85;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
    // 边缘受光与深空中的小型轨道卫星。
    ctx.strokeStyle="rgba(227,197,153,.72)";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(cx,cy,R+1,Math.PI*1.04,Math.PI*1.65);ctx.stroke();
    drawRings(true);
    for(let i=0;i<3;i++){
      const def=ringDefs[i],a=t*(.36+i*.11)*(i===1?-1:1)+i*2.1+.64;
      const p=project(ringPoint(def,a));
      if(p[2]<0&&Math.hypot(p[0]-cx,p[1]-cy)<R)continue;
      const g=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],13);
      const color=i===0?"232,195,133":"140,213,213";
      g.addColorStop(0,`rgba(${color},.65)`);g.addColorStop(1,`rgba(${color},0)`);
      ctx.fillStyle=g;ctx.fillRect(p[0]-13,p[1]-13,26,26);
      ctx.fillStyle=i===0?"#ffe2ac":"#b0ebe5";ctx.beginPath();ctx.arc(p[0],p[1],i===0?2.7:2,0,Math.PI*2);ctx.fill();
    }
    // 小型科学图版标注，不遮挡主体。
    ctx.font=`${W<350?8:10}px monospace`;ctx.fillStyle="#98b1bd";
    ctx.textAlign="left";ctx.fillText("VIEW / XYZ",12,16);
    ctx.textAlign="right";ctx.fillText("SPACE · LIGHT",W-12,H-12);
    status.textContent=`水平 ${x>=0?"+":"−"}${Math.round(Math.abs(x)*30)}° / 俯仰 ${y<=0?"+":"−"}${Math.round(Math.abs(y)*25)}°`;
  }
  function step(now){
    frame=0;
    if(paused||!visible||document.hidden)return;
    if(last) t+=Math.min(.05,(now-last)/1000);
    last=now;x+=(targetX-x)*.09;y+=(targetY-y)*.09;
    draw();frame=requestAnimationFrame(step);
  }
  function start(){
    if(!frame&&!paused&&visible&&!document.hidden){last=0;frame=requestAnimationFrame(step);}
  }
  function updateBtn(){
    btn.setAttribute("aria-pressed",String(paused));
    btn.innerHTML=paused?'<span aria-hidden="true">▶</span> 播放':'<span aria-hidden="true">Ⅱ</span> 暂停';
  }
  function toggle(){
    paused=!paused;updateBtn();
    if(paused&&frame){cancelAnimationFrame(frame);frame=0;}
    if(!paused)start();
  }
  function aim(a,b){
    targetX=clamp(a,-1,1);targetY=clamp(b,-1,1);
    if(paused||motion.matches){x=targetX;y=targetY;draw();}
  }
  canvas.addEventListener("pointermove",e=>{
    const r=canvas.getBoundingClientRect();
    aim((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1);
  });
  canvas.addEventListener("pointerleave",()=>aim(0,0));
  canvas.addEventListener("pointercancel",()=>aim(0,0));
  canvas.addEventListener("keydown",e=>{
    const dirs={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,-.22],ArrowDown:[0,.22]};
    if(dirs[e.key]){e.preventDefault();aim(targetX+dirs[e.key][0],targetY+dirs[e.key][1]);}
    if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle();}
    if(e.key==="Escape")aim(0,0);
  });
  btn.addEventListener("click",toggle);
  motion.addEventListener("change",e=>{if(e.matches){paused=true;updateBtn();if(frame){cancelAnimationFrame(frame);frame=0;}draw();}});
  if("ResizeObserver" in window)new ResizeObserver(size).observe(canvas);else window.addEventListener("resize",size);
  if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else if(frame){cancelAnimationFrame(frame);frame=0;}},{threshold:.02}).observe(canvas);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else start();});
  $("#orbit-reset")?.addEventListener("click",()=>aim(0,0));
  size();updateBtn();start();
}

// 02 / 聚光、思想星图与作品筛选。
function initSpotlight(){
  if(motion.matches)return;
  $$(".project-card,.quote-scene").forEach(el=>{
    el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();el.style.setProperty("--mx",`${(e.clientX-r.left)/r.width*100}%`);el.style.setProperty("--my",`${(e.clientY-r.top)/r.height*100}%`);});
    el.addEventListener("pointerleave",()=>{el.style.removeProperty("--mx");el.style.removeProperty("--my");});
  });
}
const starData={
 history:["01 / CIVILIZATION","历史的纵深","历史让我看到文明并非静止不动。技术、制度与时代处境相互影响，也改变普通人的生活。关注过去，是为了更好地理解现在。","一个时代的选择，会为下一个时代留下什么？"],
 ai:["02 / INTELLIGENCE","智能的未来","AI 的迅速发展让我对未来充满好奇。我尤其关注智能系统能否不断改进自身，以及这种能力可能怎样改变科研与社会。","如果智能成为探索的伙伴，我们将提出怎样的新问题？"],
 optics:["03 / PHOTONICS","光的语言","光电科学是我主动选择的学习方向。在光、材料、电路与信息之间，抽象的物理规律可以成为理解现实的工具。","我们能否用光，打开更多观察世界的方式？"],
 literature:["04 / IMAGINATION","书页之外","科幻让我想象文明的未来，文学让我保留对具体生命的感受。我喜欢《三体》，也喜欢史铁生和余秋雨的作品。","在无限的宇宙尺度下，怎样理解有限的个人生活？"],
 nature:["05 / FREEDOM","自由的尺度","我喜欢阅读、自然和安静的时光。我希望技术的进步能增加人的选择，也希望在投入热爱的事业时，保留感受生活的时间。","怎样让追求远方与珍惜当下成为同一件事？"]
};
function initStars(){
  const nodes=$$(".star-node");if(!nodes.length)return;
  nodes.forEach(node=>node.addEventListener("click",()=>{
    const data=starData[node.dataset.star];if(!data)return;
    nodes.forEach(n=>n.setAttribute("aria-pressed",String(n===node)));
    ["#star-code","#star-title","#star-copy","#star-question"].forEach((s,i)=>$(s).textContent=data[i]);
  }));
}
function initFilters(){
  const filters=$$("[data-filter]"),cards=$$(".project-card");
  if(!filters.length)return;
  filters.forEach(btn=>btn.addEventListener("click",()=>{
    const filter=btn.dataset.filter;let count=0;
    filters.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
    cards.forEach(c=>{c.hidden=filter!=="all"&&c.dataset.category!==filter;if(!c.hidden)count++;});
    $("#project-count").textContent=`${String(count).padStart(2,"0")} / ${String(cards.length).padStart(2,"0")} EXPERIENCES`;
  }));
}

// 03 / 光学实验室。公式使用毫米、米、纳米之间明确的单位换算。
const value=id=>Number($("#"+id).value);
const out=(id,text)=>{$("#"+id).textContent=text;};
const fixed=(n,d=2)=>n.toFixed(d);
function spectralColor(nm){
  // 400—700 nm 的屏幕近似色。不是光谱功率的精确色度测量。
  let r=0,g=0,b=0;
  if(nm<440){r=-(nm-440)/60;b=1;}
  else if(nm<490){g=(nm-440)/50;b=1;}
  else if(nm<510){g=1;b=-(nm-510)/20;}
  else if(nm<580){r=(nm-510)/70;g=1;}
  else if(nm<645){r=1;g=-(nm-645)/65;}
  else r=1;
  const soften=.18;
  return `rgb(${[r,g,b].map(v=>Math.round((soften+(1-soften)*Math.pow(clamp(v,0,1),.8))*255)).join(",")})`;
}
const svgt=(x,y,s,anchor="start",color="#93a9b7",size=13)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}">${s}</text>`;
const line=(x1,y1,x2,y2,stroke="#45616f",dash="",w=1)=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:""}/>`;
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
let probeX=0;
function interference(){
  const w=value("wave"),d=value("slit"),L=value("screen"),spacing=w*.001*L/d;
  out("wave-value",`${w} nm`);out("slit-value",`${fixed(d)} mm`);out("screen-value",`${fixed(L,1)} m`);out("fringe-output",fixed(spacing));
  const col=spectralColor(w),left=49,right=616,width=right-left,top=24,band=68,base=268,graphH=143;
  // I/I0 = sinc²(π a x / λL) cos²(π d x / λL) ; x、a、d 与 λL 转为相容单位。
  const intensity=x=>{const A=Math.PI*.04*x/(w*.001*L),B=Math.PI*d*x/(w*.001*L);return (Math.abs(A)<1e-9?1:Math.sin(A)/A)**2*Math.cos(B)**2;};
  let s=`<rect x="${left}" y="${top}" width="${width}" height="${band}" rx="3" fill="#060b12" stroke="#3b5260"/>`;
  for(let i=0;i<440;i++){
    const x=-12+24*(i+.5)/440;
    s+=`<rect x="${left+i*width/440}" y="${top+1}" width="${width/440+.15}" height="${band-2}" fill="${col}" opacity="${Math.pow(intensity(x),.68)}"/>`;
  }
  s+=svgt(left,15,"INTERFERENCE PATTERN","start","#a6bbc3",11);
  for(const n of [0,.5,1]){
    const Y=base-n*graphH;s+=line(left,Y,right,Y,"#304450","3 5")+svgt(left-9,Y+4,n.toFixed(1),"end");
  }
  for(const n of [-12,-8,-4,0,4,8,12]){
    const X=left+(n+12)/24*width;s+=line(X,base-graphH,X,base,"#2e424e","3 5")+svgt(X,base+20,n,"middle");
  }
  s+=svgt(left,111,"I / I₀","start","#b0c8ce",12)+svgt(right,306,"x / mm","end","#a3b4be",12);
  s+=line(left,base,right,base,"#79909a")+line(left,base,left,base-graphH,"#79909a");
  const points=Array.from({length:1001},(_,i)=>[left+i*width/1000,base-intensity(-12+i*24/1000)*graphH]);
  const path=points.map((p,i)=>`${i?"L":"M"}${fixed(p[0],2)} ${fixed(p[1],2)}`).join("");
  s+=`<path d="${path}L${right} ${base}H${left}Z" fill="${col}" opacity=".10"/><path d="${path}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const center=left+width/2,other=center+spacing/24*width;
  if(other<=right){
    s+=line(center,111,center,base,"#c5cfd1","4 5",.8)+line(other,111,other,base,"#c5cfd1","4 5",.8);
    s+=line(center,113,other,113,"#e2bf87","",1.4)+line(center,108,center,118,"#e2bf87")+line(other,108,other,118,"#e2bf87");
    if(other-center>29)s+=svgt((other+center)/2,107,"Δx","middle","#e2bf87",11);
  }
  s+='<g id="probe-marker" pointer-events="none"></g>';
  $("#interference-svg").innerHTML=s;
  updateProbe();
}
function updateProbe(){
  const marker=$("#probe-marker");if(!marker)return;
  const w=value("wave"),d=value("slit"),L=value("screen");
  const A=Math.PI*.04*probeX/(w*.001*L),B=Math.PI*d*probeX/(w*.001*L);
  const I=(Math.abs(A)<1e-9?1:Math.sin(A)/A)**2*Math.cos(B)**2;
  const X=49+(probeX+12)/24*567,Y=268-I*143;
  marker.innerHTML=line(X,125,X,268,"#e3d8c2","2 4",.9)+`<circle cx="${X}" cy="${Y}" r="4" fill="#111c28" stroke="#f0e8da" stroke-width="1.4"/>`;
  out("probe-value",`x = ${fixed(probeX,2)} mm · I/I₀ = ${fixed(I,3)}`);
}
function lens(){
  const u=value("object-distance"),f=value("focal"),v=u*f/(u-f),m=-v/u;
  out("object-value",`${u} cm`);out("focal-value",`${fixed(f,1)} cm`);out("lens-v",fixed(v));out("lens-m",fixed(m).replace("-","−"));
  // 同一比例尺绘制轴向、竖直方向：6.6 px/cm，物高固定 6 cm。
  const center=320,axis=145,scale=6.6,ox=center-u*scale,ix=center+v*scale,ot=axis-6*scale,it=axis-m*6*scale,lf=center-f*scale,rf=center+f*scale;
  let s="";
  for(let i=0;i<=60;i+=5){const X=44+i*9.2;s+=line(X,38,X,260,"#273b47","3 7");}
  s+=line(35,axis,605,axis,"#7e98a3","5 5")+svgt(604,axis-8,"axis","end");
  s+=`<path d="M${center} 28Q${center+26} ${axis} ${center} 262Q${center-26} ${axis} ${center} 28Z" fill="#72c9d0" fill-opacity=".13" stroke="#7dc6cc" stroke-width="1.5"/>`;
  s+=line(center,28,center,262,"#80bec4","3 4",.8)+svgt(center,20,"LENS","middle","#98d5d1",12);
  s+=circle(lf,axis,3,"#d9ba86")+circle(rf,axis,3,"#d9ba86")+svgt(lf,axis+18,"F","middle","#e2bf87")+svgt(rf,axis+18,"F′","middle","#e2bf87");
  s+=`<path d="M${ox} ${ot}H${center}L${ix} ${it}" stroke="#e6bf83" stroke-width="1.7" fill="none"/><path d="M${ox} ${ot}L${center} ${axis}L${ix} ${it}" stroke="#96d5d1" stroke-width="1.7" fill="none"/>`;
  // 物、像箭头及各自标尺。
  function arr(x,y1,y2,c){
    const dir=Math.sign(y2-y1);
    return `<path d="M${x} ${y1}V${y2}m-5 ${-dir*9}L${x} ${y2}l5 ${-dir*9}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  s+=arr(ox,axis,ot,"#f0e8da")+arr(ix,axis,it,"#e2bf87");
  s+=svgt(ox,ot-12,"OBJECT","middle","#e5e4d8",11)+svgt(ix,it+19,"IMAGE","middle","#e2bf87",11);
  const y=284;s+=line(ox,y,center,y,"#98d5d1")+line(center,y,ix,y,"#e2bf87");
  [ox,center,ix].forEach(X=>s+=line(X,y-5,X,y+5,"#9eb3bd"));
  s+=svgt((ox+center)/2,304,`u=${u} cm`,"middle","#98d5d1",12)+svgt((center+ix)/2,304,`v=${fixed(v,1)} cm`,"middle","#e2bf87",12);
  $("#lens-svg").innerHTML=s;
}
function grating(){
  const w=value("grating-wave"),n=value("density"),theta=Math.asin(w*n*1e-6),deg=theta/rad,col=spectralColor(w);
  out("grating-wave-value",`${w} nm`);out("density-value",`${n} lines/mm`);out("angle-output",fixed(deg));
  const cx=252,cy=151,r=175,xe=cx+r*Math.cos(theta),ye=cy-r*Math.sin(theta),yd=cy+r*Math.sin(theta);
  let s="";
  for(let i=40;i<630;i+=30)s+=line(i,30,i,283,"#283c49","3 7");
  for(let i=31;i<284;i+=30)s+=line(30,i,610,i,"#283c49","3 7");
  s+=line(37,cy,608,cy,"#617e8b","5 6");
  s+=`<rect x="${cx-8}" y="36" width="16" height="230" rx="2" fill="#294651" stroke="#8db7bd"/>`;
  for(let y=42;y<264;y+=8)s+=line(cx-6,y,cx+6,y,"#a4c9cb","",.65);
  s+=svgt(cx,23,"GRATING","middle","#a5c8cf",12);
  s+=line(36,cy,cx,cy,col,"",2.2)+svgt(38,cy-16,"INCIDENT","start","#a4b5bf",12);
  s+=line(cx,cy,cx+r,cy,col,"",1.9)+line(cx,cy,xe,ye,col,"",2)+line(cx,cy,xe,yd,col,"",2);
  s+=`<path d="M${cx+r} ${cy}A${r} ${r} 0 0 0 ${xe} ${ye}M${cx+r} ${cy}A${r} ${r} 0 0 1 ${xe} ${yd}" stroke="#5b7b88" stroke-dasharray="3 5" fill="none"/>`;
  const a=68,ax=cx+a*Math.cos(theta),ay=cy-a*Math.sin(theta);
  s+=`<path d="M${cx+a} ${cy}A${a} ${a} 0 0 0 ${ax} ${ay}" fill="none" stroke="#e2bf87" stroke-width="1.2"/>`;
  s+=circle(xe,ye,3,col)+circle(xe,yd,3,col)+circle(cx+r,cy,3,col);
  s+=svgt(xe+12,ye-9,"m = +1","start",col,13)+svgt(cx+r+12,cy+5,"m = 0","start",col,13)+svgt(xe+12,yd+16,"m = −1","start",col,13);
  s+=svgt(cx+94,cy-12,`${fixed(deg,1)}°`,"start","#e2bf87",12)+svgt(33,304,`λ = ${w} nm  /  d = ${fixed(1000/n,2)} µm`,"start","#98b2bf",12);
  $("#grating-svg").innerHTML=s;
}
const labFns={interference,lens,grating};
const labDefaults={interference:{wave:550,slit:.3,screen:1},lens:{"object-distance":25,focal:10},grating:{"grating-wave":550,density:600}};
function initLab(){
  if(!$("#lab"))return;
  const tabs=$$("[data-lab]");
  tabs.forEach(tab=>tab.addEventListener("click",()=>{
    const key=tab.dataset.lab;
    tabs.forEach(t=>t.setAttribute("aria-pressed",String(t===tab)));
    $$(".lab-panel").forEach(panel=>panel.hidden=panel.id!==`lab-${key}`);
    labFns[key]();
  }));
  for(const [key,defaults] of Object.entries(labDefaults)){
    Object.keys(defaults).forEach(id=>$("#"+id).addEventListener("input",labFns[key]));
    $(`[data-reset="${key}"]`).addEventListener("click",()=>{Object.entries(defaults).forEach(([id,v])=>$("#"+id).value=v);labFns[key]();});
  }
  $$("[data-wave]").forEach(b=>b.addEventListener("click",()=>{$("#wave").value=b.dataset.wave;interference();}));
  const chart=$("#interference-svg");
  function moveProbe(e){
    const c=chart.getScreenCTM();if(!c)return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(c.inverse());
    probeX=clamp((p.x-49)/567*24-12,-12,12);updateProbe();
  }
  chart.addEventListener("pointermove",moveProbe);
  chart.addEventListener("pointerdown",moveProbe);
  chart.addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      e.preventDefault();probeX=clamp(probeX+(e.key==="ArrowLeft"?-.1:.1),-12,12);updateProbe();
    }
    if(e.key==="Home"){e.preventDefault();probeX=0;updateProbe();}
  });
  Object.values(labFns).forEach(fn=>fn());
}

// 04 / 联系方式。文件模式下剪贴板权限可能受限，提供兼容回退。
function initContact(){
  const btn=$("#copy-email");if(!btn)return;
  btn.addEventListener("click",async()=>{
    const address=$("#email-address").textContent.trim(),status=$("#copy-status");
    try{
      if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(address);
      else throw new Error("clipboard unavailable");
      status.textContent="已复制邮箱地址。";btn.textContent="已复制 ✓";
    }catch{
      const t=document.createElement("textarea");t.value=address;t.setAttribute("readonly","");t.style.cssText="position:fixed;left:-9999px;top:0;";document.body.append(t);t.select();
      let ok=false;try{ok=document.execCommand("copy");}catch{}t.remove();btn.focus();
      if(ok){status.textContent="已复制邮箱地址。";btn.textContent="已复制 ✓";}
      else{const selection=window.getSelection();const range=document.createRange();range.selectNodeContents($("#email-address"));selection.removeAllRanges();selection.addRange(range);status.textContent="已选中邮箱，请手动复制。";}
    }
  });
}
initOrbit();initSpotlight();initStars();initFilters();initLab();initContact();

})();
