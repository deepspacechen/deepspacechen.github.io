/* A single state ties the original birth palette to sky, track, post and print. */
(() => {
'use strict';
const $=id=>document.getElementById(id), qs=(s,el=document)=>el.querySelectorAll(s);
const live=document.body.dataset.mode==='live', demo=window.BIRTH_DEMO;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let config, current, birth, selected='summer', weather='stars', viewing, slow, pair, second, compare=false, playing=false, playTimer, replayToken=0, calcToken=0, speedToken=0, pairToken=0, mailCode='', audio=null, soundOn=false, driftIndex=0;
const text=(id,value)=>{$(id).textContent=value??'—'};
const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e};
const number=v=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:2});
const clock=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
const error=e=>{document.dispatchEvent(new CustomEvent('birtherror',{detail:e.message||String(e)}));text('global-error',e.message||String(e));$('global-error').hidden=false;if(!document.querySelector('dialog.rt[open]'))$('global-error').scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'})};
const clearError=()=>{$('global-error').hidden=true};
const request=async (path,data={})=>{
 if(!live)return window.BirthBrowser.request(path,data);
 const r=await fetch('api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'});
 if(!r.ok){let e;try{e=await r.json()}catch{}throw Error(e?.error||`服务未能响应 (${r.status})`)}
 return r.json();
};
const busy=async(fn)=>{try{clearError();await fn()}catch(e){error(e)}};
function populate(el,items){el.replaceChildren();for(const [value,name] of items){let opt=node('option',name);opt.value=value;el.append(opt)}}
function input1(){return {date:$('date1').value,time:$('time1').value,city:$('city1').value,weather}}
function input2(){return {date:$('date2').value,time:$('time2').value,city:$('city2').value,weather:'clear'}}
function setInputs(b){$('date1').value=b.date;$('time1').value=b.time;$('city1').value=b.city;weather=b.weather;qs('[data-weather]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.weather===weather)))}
function setSecond(b){$('date2').value=b.date;$('time2').value=b.time;$('city2').value=b.city}
function updatePresets(){qs('[data-preset]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.preset===selected)))}
function canvas(id){
 const el=$(id), r=el.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
 const w=Math.max(1,r.width),h=Math.max(1,r.height),dw=Math.round(w*dpr),dh=Math.round(h*dpr);
 if(el.width!==dw||el.height!==dh){el.width=dw;el.height=dh}
 const c=el.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);return [c,w,h];
}
function path(c,points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()}
function disk(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()}
function line(c,x,y,x2,y2,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function moonDisk(c,x,y,r,m){window.SkyStudio.moon(c,x,y,r,m)}
function seeded(i){let v=Math.sin(i*78.233+21.137)*43758.5453;return v-Math.floor(v)}
// Panoramic sky is an artistic landscape, not a historical photograph.
// Sun and Moon are placed by the calculated horizontal coordinates.
function landscape(c,w,h,f,mini=false,showMoon=true,t=0){window.SkyStudio.draw(c,w,h,f,mini,showMoon,t)}
function drawSky(t=0){
 if(!viewing)return;let [c,w,h]=canvas('sky');
 document.querySelector('.sky-compass').hidden=compare;
 if(!compare)landscape(c,w,h,viewing,false,true,t);
 else{
  const f=current.present;const lbl=$('compare-label').children;lbl[0].textContent=`${current.birth.local.slice(0,10)} · ${current.birth.time}`;lbl[1].textContent=`${f.local.slice(0,10)} · ${f.time}`;c.save();c.beginPath();c.moveTo(0,0);c.lineTo(w*.57,0);c.lineTo(w*.43,h);c.lineTo(0,h);c.closePath();c.clip();landscape(c,w*.57,h,current.birth,false,true,t);c.restore();
  c.save();c.beginPath();c.moveTo(w*.57,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(w*.43,h);c.closePath();c.clip();c.translate(w*.43,0);landscape(c,w*.57,h,f,false,true,t);c.restore();line(c,w*.57,0,w*.43,h,'#f4e5cb',1.5);
 }
}
function drawMoon(){if(!viewing)return;const el=$('moon'),c=el.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,70,70);moonDisk(c,35,35,31,viewing.moon)}
function drawTrack(t=0){
 if(!current||!slow)return;const [c,w,h]=canvas('track');window.AtlasV9.draw(c,w,h,current,slow,t);
}
function drawPair(){
 if(!pair)return;let [c,w,h]=canvas('pair-canvas'),a=pair.simultaneous[0],b=pair.simultaneous[1],half=w/2;
 c.save();c.beginPath();c.rect(0,0,half,h);c.clip();landscape(c,half,h,a,true);c.restore();
 c.save();c.translate(half,0);c.beginPath();c.rect(0,0,half,h);c.clip();landscape(c,half,h,b,true);c.restore();
 const gr=c.createLinearGradient(w*.43,0,w*.57,0);gr.addColorStop(0,a.palette[0].hex+'00');gr.addColorStop(.5,'#97a9bd38');gr.addColorStop(1,b.palette[0].hex+'00');c.fillStyle=gr;c.fillRect(w*.43,0,w*.14,h);
 const r=Math.min(w,h)*.084;
 for(const [x,m] of [[w*.12,pair.first.birth.moon],[w*.88,pair.second.birth.moon]]){
   disk(c,x,h*.15,r+7,'#0a1728b8');moonDisk(c,x,h*.15,r,m);
 }
 c.textAlign='center';c.font=`${w<400?9:11}px sans-serif`;c.fillStyle='#dce2e7';c.fillText('出生月相',w*.12,h*.15+r+18);c.fillText('出生月相',w*.88,h*.15+r+18);
}
function updateSky(f){
 viewing=f;text('sky-time',f.time);text('sky-state',f.regime==='polar_night'?`极夜 · ${f.alt< -18?'深夜':f.alt< -12?'天文暮光':f.alt< -6?'航海暮光':'民用暮光'}`:f.state);text('sky-date',f.local.slice(0,10));text('sky-angle',`太阳 ${f.alt.toFixed(1)}° · 月亮 ${f.moon.alt.toFixed(1)}°`);text('replay-time',f.time);text('sun-alt',`${f.alt.toFixed(1)}°`);
 text('sun-times',f.regime==='polar_night'?'太阳不升起 · 暮光仍可能出现':f.regime==='midnight_sun'?'太阳全天不落':`日出 ${f.sunrise} / 日落 ${f.sunset} · 白昼 ${f.daylight_hours} 小时`);
 text('moon-name',f.moon.name);text('moon-lit',`月龄 ${f.moon.age.toFixed(1)} 天 · 亮面 ${(f.moon.lit*100).toFixed(1)}%`);
 text('shadow',f.shadow===null?'无直射影子':`${f.shadow.toFixed(2)} 倍`);text('sky-desc',f.regime==='polar_night'?(f.alt< -18?`${f.time}，太阳在地平线下超过 18°。此刻是真正的黑夜；白天仍可能出现暮光。`: `${f.time}，太阳今天不会升起。${f.alt>=-6?'天空有民用暮光。':f.alt>=-12?'天空有航海暮光。':'天空有天文暮光。'}`):f.description);drawSky();drawMoon();science();updateAudio();
}
function setPalette(){
 const colors=current.birth.palette;$('palette').replaceChildren();colors.forEach((p,i)=>{const a=node('article'),s=node('div',undefined,'bl-swatch-color');s.style.background=p.hex;a.append(s,node('b',p.name),node('code',p.hex.toUpperCase()));$('palette').append(a);document.documentElement.style.setProperty(['--personal','--personal2','--personal3'][i],p.hex)});updateEnvelope()
}
function updateEnvelope(){if(!current)return;let idx={home:1,lost:0,hope:2,flag:1}[$('mood').value]??0;$('envelope').style.background=`linear-gradient(130deg,#111c2c,${current.birth.palette[idx].hex})`}
function science(){if(!current||!viewing)return;let f=viewing,p=current.birth;const pre=node('pre',[
 `出生 UTC  ${p.utc}`,`城市时区  ${current.tz}  UTC${p.offset.slice(0,3)}:${p.offset.slice(3)}`,
 `当前天空 UTC  ${f.utc}`,`太阳几何高度 ${f.alt}°  方位 ${f.az}°  赤纬 ${f.declination}°`,
 `影长 / 身高  ${f.shadow??'太阳在地平线下'}  = 1 / tan(h)`,
 `月相角 ${f.moon.angle}°  月龄 ${f.moon.age} d  亮面 ${(100*f.moon.lit).toFixed(2)}%`,
 `d = c × Δt = 299792.458 × ${current.journey.seconds.toFixed(1)} s`,
 `d = ${current.journey.distance_km.toExponential(6)} km`,
 `天空艺术主色 ${p.palette[0].hex} · 冷暖色不等同单色波长`,
 current.ambiguous?'夏令时重叠：采用当地第一次出现的时刻（fold=0）。':'夏令时按 IANA 时区数据库换算。',
 pair?`双人 UTC 时间差 ${pair.seconds.toFixed(0)} s / 中点 ${pair.midpoint}`:''
 ].filter(Boolean).join('\n'));$('science-data').replaceChildren(pre)}
function displaySlow(s){slow=s;text('speed-label',s.label);text('slow-distance',`假如光以这个速度传播，从选定时刻到现在会走 ${s.travel}。上方光轨同步显示这一假设。`);['mirror','sun-delay','mars-delay'].forEach((id,i)=>text(id,s.scenes[i].display));drawTrack()}
function updateJourney(){
 document.dispatchEvent(new CustomEvent('birthlight',{detail:current}));
 const j=current.journey,l=current.ledger;text('hero-light-city',current.name+' · '+birth.date);text('hero-light-distance',j.distance);text('route-origin',`${current.name} · ${birth.date} ${birth.time}`);text('archive-origin',`${current.name} · ${birth.date} ${birth.time}`);text('route-distance',j.distance);text('age',`${j.years.toFixed(2)} 年`);text('distance',j.distance);text('laps',`相当于绕地球赤道 ${j.earth_laps} 圈`);
 text('interval',`已越过 ${j.previous.name} 的距离，正接近 ${j.next.name}`);text('percent',`${j.percent}%`);
 text('track-story',`这束光已越过 ${j.previous.name} 的距离，正奔向 ${j.next.name} 的距离。`);
 $('track-progress').style.width=`${j.percent}%`;
 text('missions',j.missions.length?`那一天，已启航且任务日期仍在延续的探测器：${j.missions.map(m=>m.name).join('、')}。`:'那一天，内置清单中的探测器尚未启航。');
 $('stars').replaceChildren();j.stars.forEach(s=>{const a=node('article');a.append(node('b',s.name),node('em',`${number(s.distance_ly)} 光年`),node('p',`${s.emission} · ${s.stage}`),node('small',`${s.constellation} · ${s.description}${s.magnitude===null?'':` · 视星等 ${s.magnitude}`}`));$('stars').append(a)});
 $('ledger').replaceChildren();[[l.sunrises,'次日出'],[l.full_moons,'次近似满月'],[l.orbits,'圈公转'],[l.daylight,'小时白昼'],[l.night,'小时黑夜'],[l.days,'天经过']].forEach(([v,n])=>{let a=node('article');a.append(node('strong',number(v)),node('span',n));$('ledger').append(a)});
 $('daybar').style.width=`${l.total_hours?100*l.daylight/l.total_hours:0}%`;text('daytext',`白昼约 ${number(l.daylight)} 小时 · 黑夜约 ${number(l.night)} 小时`);
 $('speed').value='0';displaySlow(current.slow)
}
function displayPair(p){pair=p;text('share','复制专属分享链接');text('pair-city1',`${p.first.name} · 同刻天空`);text('pair-city2',`${p.second.name} · 同刻天空`);text('pair-distance',p.distance);text('pair-gap',`出生时间相差 ${p.gap}`);text('midpoint',p.midpoint.slice(0,16).replace('T',' '));text('pair-text',`${p.description} 同一时刻的双城天空，各自出生的月相。`);drawPair();science();$('share-link').hidden=true}
function updateCity(){text('cityinfo',`${current.name} · ${current.lat.toFixed(4)}°, ${current.lon.toFixed(4)}° · ${current.tz} · UTC${current.birth.offset.slice(0,3)}:${current.birth.offset.slice(3)}`);text('sky-city',current.name.toUpperCase())}
async function loadBirth(b,key=null){
 const token=++calcToken;stopPlay();compare=false;$('compare').setAttribute('aria-pressed','false');$('compare-label').hidden=true;replayToken++;speedToken++;pairToken++;$('birth-form').setAttribute('aria-busy','true');
 try{
  let result=await request('calculate',b);
  if(token!==calcToken)return;
  birth={...b};selected=key;current=result;setInputs(birth);updatePresets();updateCity();setPalette();
  $('replay').value=minute(birth.time);updateSky(current.birth);updateJourney();
  {let candidate=input2();let t=++pairToken;const p=await request('pair',{first:birth,second:candidate});if(t===pairToken&&token===calcToken){second=candidate;displayPair(p)}}

 }finally{if(token===calcToken)$('birth-form').removeAttribute('aria-busy')}
}
async function replayAt(m){
 if(!birth)return;if(compare){compare=false;$('compare').setAttribute('aria-pressed','false');$('compare-label').hidden=true}const token=++replayToken;text('replay-time',clock(m));
 try{const res=await request('sky',{birth,time:clock(m)});if(token!==replayToken)return;current.present=res.present;const f=res.frame;
 if(token===replayToken)updateSky(f)}catch(e){error(e);stopPlay()}
}
function stopPlay(){playing=false;clearTimeout(playTimer);$('play').setAttribute('aria-pressed','false');text('play','▶ 重播一天')}
function playStep(){if(!playing)return;let m=Number($('replay').value);if(m>=1439){stopPlay();return}m=Math.min(1439,m+15);$('replay').value=m;replayAt(m).finally(()=>{if(playing)playTimer=setTimeout(playStep,190)})}
function updateAudio(){if(!audio||!soundOn)return;let rain=viewing?.weather==='rain';audio.filter.type=rain?'lowpass':'bandpass';audio.filter.frequency.setTargetAtTime(rain?1250:420,audio.ctx.currentTime,.3);audio.gain.gain.setTargetAtTime(rain?.055:.035,audio.ctx.currentTime,.3)}
async function toggleAudio(){
 if(soundOn){soundOn=false;audio.gain.gain.setTargetAtTime(0,audio.ctx.currentTime,.12);text('sound','♪ 环境音 · 关');$('sound').setAttribute('aria-pressed','false');return}
 if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('此浏览器不支持 Web Audio。');let ctx=new AC(),buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buf;src.loop=true;gain.gain.value=0;src.connect(filter).connect(gain).connect(ctx.destination);src.start();audio={ctx,filter,gain}}
 await audio.ctx.resume();soundOn=true;updateAudio();text('sound','♪ 环境音 · 开');$('sound').setAttribute('aria-pressed','true')
}
function displayMail(m){
 if(!live&&m.persistent===false){text('mail-privacy','当前保存失败（可能是浏览器存储限制）；这封信仅本页有效，刷新前请记录。');text('tracking-copy','本次信件仅可在此页查询。')}
 mailCode=m.code;$('code').value=m.code;let box=$('mail-status');box.replaceChildren();box.append(node('strong',m.code),node('p',`${m.mood} · ${m.destination}`),node('p',`抵达 ${m.arrival.replace('T',' ').replace(/(?:\.\d+)?(?:Z|\+00:00)$/,' UTC')}`),node('p',`那时候：${m.age} · ${m.duration}`));
 let progress=node('div',undefined,'bl-progress'),bar=node('i');bar.style.width=m.progress+'%';bar.style.background=m.color;progress.append(bar);box.append(progress,node('p',`${m.preview?'快进预览 · ':''}${m.progress}% · ${m.arrived?'已抵达':'仍在旅途中'}`));if(m.message!==null)box.append(node('p',m.message));else box.append(node('p','抵达后可读信，也可用快进体验。'))
}
function lookup(preview='none'){return request('mail/find',{code:$('code').value.trim(),preview}).then(displayMail)}
async function copyString(s){if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(s);return true}catch{}}$('share-link').value=s;$('share-link').hidden=false;$('share-link').select();try{return document.execCommand('copy')}catch{return false}}
async function browserCard(kind){
 if(!current||!birth)throw Error('先找到你的光。');if(kind==='pair'&&!pair)throw Error('先计算双人光距。');
 const cv=window.PrintV9.render(kind,current,pair);
 const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));if(!blob)throw Error('未能生成 PNG。');let url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=`DEEPSPACE-${kind}-browser.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);text('print-status','已冲印 · 当前时刻的高清 PNG。');
}
async function download(kind,btn){
 if(!live){await browserCard(kind);return}
 if(!birth)throw Error('请先选择出生时刻。');btn.disabled=true;text('print-status','正在冲印这束光…');
 try{const r=await fetch('api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,first:birth,second})});if(!r.ok){let x=await r.json();throw Error(x.error)}const blob=await r.blob();const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=`DEEPSPACE-${kind}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);text('print-status',r.headers.get('X-Font-Mode')==='en'?'已生成 PNG；本机缺中文字体，使用清晰英文回退。':'已生成高清 PNG，可在下载文件夹查看。')}
 finally{btn.disabled=false}
}
function bind(){
 qs('[data-preset]').forEach(btn=>btn.addEventListener('click',()=>busy(async()=>{let key=btn.dataset.preset;if(key==='now'){let c=await request('config',{city:$('city1').value});await loadBirth(c.presets.now,key)}else await loadBirth(config.presets[key],key)})));
 $('birth-form').addEventListener('submit',e=>{e.preventDefault();busy(()=>loadBirth(input1()))});
 qs('[data-weather]').forEach(btn=>btn.addEventListener('click',()=>busy(async()=>{if(!birth)return;await loadBirth({...birth,weather:btn.dataset.weather})})));
 $('replay').addEventListener('input',()=>{stopPlay();replayAt(Number($('replay').value))});
 const sky=$('sky');let drag=null,dragTimer=0;
 const seek=m=>{let v=Math.max(0,Math.min(1439,Math.round(m)));$('replay').value=String(v);text('replay-time',clock(v));clearTimeout(dragTimer);dragTimer=setTimeout(()=>replayAt(v),65)};
 sky.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:Number($('replay').value),horizontal:false}});
 sky.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.horizontal){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag=null;return}if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.2)return;drag.horizontal=true;stopPlay();sky.setPointerCapture(e.pointerId)}seek(drag.m+dx/Math.max(200,sky.clientWidth)*1440)});
 function endDrag(e){if(!drag||e.pointerId!==drag.id)return;let moved=drag.horizontal;drag=null;if(moved){clearTimeout(dragTimer);replayAt(Number($('replay').value))}}
 sky.addEventListener('pointerup',endDrag);sky.addEventListener('pointercancel',endDrag);sky.addEventListener('lostpointercapture',endDrag);
 sky.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();stopPlay();seek(e.key==='Home'?0:e.key==='End'?1439:Number($('replay').value)+(e.key==='ArrowLeft'?-15:15))});
 // Animation only while in view; no redraws on hidden or reduced-motion documents.
 let seenSky=false,seenTrack=false,lastSky=0,lastTrack=0,frame=0;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const animator=t=>{frame=0;if(document.hidden||motion.matches)return;if(seenSky&&t-lastSky>160){lastSky=t;drawSky(t/1000)}if(seenTrack&&t-lastTrack>80){lastTrack=t;drawTrack(t)}if(seenSky||seenTrack)frame=requestAnimationFrame(animator)};
 const wake=()=>{if(!frame&&!document.hidden&&!motion.matches&&(seenSky||seenTrack))frame=requestAnimationFrame(animator)};
 const watcher=new IntersectionObserver(es=>{es.forEach(e=>{if(e.target.id==='sky')seenSky=e.isIntersecting;else seenTrack=e.isIntersecting});wake()});
 watcher.observe(sky);watcher.observe($('track'));document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;clearTimeout(dragTimer);drag=null}else wake()});motion.addEventListener('change',()=>{if(motion.matches){cancelAnimationFrame(frame);frame=0;drawSky();drawTrack()}else wake()});
 $('play').addEventListener('click',()=>{if(playing){stopPlay();return}playing=true;$('play').setAttribute('aria-pressed','true');text('play','Ⅱ 暂停');$('replay').value='0';replayAt(0).finally(()=>{if(playing)playTimer=setTimeout(playStep,190)})});
 $('compare').addEventListener('click',()=>busy(async()=>{if(!birth)return;compare=!compare;if(compare){stopPlay();++replayToken;const res=await request('sky',{birth,time:birth.time});current.present=res.present;$('replay').value=minute(birth.time);updateSky(current.birth)}$('compare').setAttribute('aria-pressed',String(compare));$('compare-label').hidden=!compare;drawSky()}));
 $('sound').addEventListener('click',()=>busy(toggleAudio));
 $('speed').addEventListener('input',()=>busy(async()=>{const token=++speedToken,level=Number($('speed').value);let s=await request('slow',{birth,level});if(token===speedToken)displaySlow(s)}));
 $('mood').addEventListener('change',updateEnvelope);
 $('mail-form').addEventListener('submit',e=>{e.preventDefault();busy(async()=>{if(!birth)throw Error('先选择出生时刻。');const m=await request('mail/send',{birth,message:$('message').value,mood:$('mood').value,destination:$('destination').value});displayMail(m);$('message').value=''})});
 $('find-form').addEventListener('submit',e=>{e.preventDefault();busy(()=>lookup())});
 qs('[data-preview]').forEach(b=>b.addEventListener('click',()=>busy(()=>lookup(b.dataset.preview))));
 $('delete').addEventListener('click',()=>busy(async()=>{if(!confirm('永久删除这个单号对应的信件？'))return;await request('mail/delete',{code:$('code').value.trim()});mailCode='';$('code').value='';text('mail-status','信件已删除。')}));
 $('drift').addEventListener('click',()=>busy(async()=>{const d=await request('mail/drift');text('drift-text',`「${d.mood}」${d.message} — 内置示例光信`)}));
 $('pair-form').addEventListener('submit',e=>{e.preventDefault();busy(async()=>{const t=++pairToken,b=input2();const p=await request('pair',{first:birth,second:b});if(t===pairToken){second=b;displayPair(p)}})});
 $('share').addEventListener('click',()=>busy(async()=>{if(!pair)throw Error('先计算双人光距。');const url=new URL(location.href);url.search='';url.hash='pair';for(const [i,b] of [[1,birth],[2,second]]){url.searchParams.set('d'+i,b.date);url.searchParams.set('t'+i,b.time);url.searchParams.set('c'+i,b.city);url.searchParams.set('w'+i,b.weather)}$('share-link').value=url.href;$('share-link').hidden=false;const copied=await copyString(url.href);text('share',copied?'已复制分享链接':'链接已生成 · 请手动复制')}));
 qs('[data-card]').forEach(b=>b.addEventListener('click',()=>busy(()=>download(b.dataset.card,b))));
 const ro=new ResizeObserver(()=>{drawSky();drawTrack();drawPair()});['sky','track','pair-canvas'].forEach(id=>ro.observe($(id)));
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPlay();if(soundOn){soundOn=false;audio?.gain.gain.setTargetAtTime(0,audio.ctx.currentTime,.1);text('sound','♪ 环境音 · 关');$('sound').setAttribute('aria-pressed','false')}}});
}
async function init(){
 if(!demo)throw Error('示例数据未加载，请保持 assets 文件夹完整。');
 await window.SkyStudio.ready;
 config=await request('config');
 populate($('city1'),config.cities.map(c=>[c.key,c.name]));populate($('city2'),config.cities.map(c=>[c.key,c.name]));
 populate($('mood'),Object.entries(config.moods));populate($('destination'),Object.entries(config.destinations));
 setSecond(demo.second);text('mode',live?'PYTHON · 本地实时':'WEB · 离线实时');$('static-notice').hidden=live;
 if(!live){text('mail-privacy',config.persistent?'信件存于当前浏览器，清除网站数据会删除信件。请勿写敏感信息。':'当前浏览器不允许本地存储；信件仅在本页有效，刷新即丢失。');text('tracking-copy',config.persistent?'凭 6 位单号，在寄出信件的同一浏览器中找回你的信。':'凭单号查询本页临时信件，刷新后不可查询。');text('print-engine','浏览器 Canvas · 高清 PNG');text('print-status','每一次冲印，都使用当前选定的时间与色彩。');}
 bind();const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)qs('.bl-actnav a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+e.target.id?'location':'false'))},{rootMargin:'-18% 0px -48% 0px'});['act1','act2','act3'].forEach(id=>io.observe($(id)));await loadBirth(config.presets.summer,'summer');
 {let p=new URLSearchParams(location.search);if(['d1','t1','c1','d2','t2','c2'].every(k=>p.has(k))){setSecond({date:p.get('d2'),time:p.get('t2'),city:p.get('c2')});await loadBirth({date:p.get('d1'),time:p.get('t1'),city:p.get('c1'),weather:p.get('w1')||'clear'})}}
}
busy(init);
})();
