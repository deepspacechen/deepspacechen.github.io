/* V10 / First light cinematic controller. Local artwork and Web Audio, with a single clock. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), motion=matchMedia('(prefers-reduced-motion: reduce)');
const dialog=document.createElement('dialog');dialog.className='rt';dialog.setAttribute('aria-label','寻光仪式');
dialog.innerHTML=`<canvas aria-hidden="true"></canvas><div class="rt-top"><button type="button" class="rt-snd" aria-pressed="false">♪ 声音 · 关</button><span>DEEPSPACE / FIRST LIGHT <i>— 10 SEC FILM</i></span><button type="button" class="rt-skip" hidden>跳过动画 →</button><button type="button" class="rt-close">关闭 ×</button></div>
<form class="rt-form"><p class="rt-label">01 — ORIGIN / 起点</p><h2>你是哪一刻<br>来到这里的？</h2><p>给宇宙一个坐标，它会回赠你一片天空。</p><label>日期<input type="date" name="d" required></label><label>时刻 · 24 小时制<input type="time" name="t" required></label><label>城市<select name="c"></select></label><button class="button">点亮我的光 →</button><small>记不清几点，填个大概也可以。</small></form>
<section class="rt-stage" hidden><p class="rt-label rt-chapter"></p><h2 class="rt-line"></h2><p class="rt-sub"></p><div class="rt-chips"></div><div class="rt-distance" hidden><small>从那一天起 · 真空光程</small><strong class="rt-km"></strong><small class="rt-passed"></small></div><div class="rt-final-actions"><button type="button" class="button rt-go" hidden>去看那天的天空 ↘</button><button type="button" class="rt-replay" hidden>↻ 再看一次</button></div></section><div class="rt-progress" aria-hidden="true"><i></i></div>`;
document.body.append(dialog);
const q=s=>dialog.querySelector(s),cv=q('canvas'),c=cv.getContext('2d'),form=q('form'),stage=q('.rt-stage'),skip=q('.rt-skip'),snd=q('.rt-snd'),go=q('.rt-go'),tip=q('small');
document.querySelectorAll('input[type=date],input[type=time]').forEach(el=>{
 const d=el.type==='date';let value=el.value;el.type='text';el.value=value;el.inputMode='numeric';el.maxLength=d?10:5;el.placeholder=d?'2006-07-15':'20:30';el.title=d?'年-月-日（8 位数字）':'24 小时制（4 位数字）';el.pattern=d?'(19|20)\\d\\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])':'([01]\\d|2[0-3]):[0-5]\\d';
 el.addEventListener('input',()=>{let n=el.value.replace(/\D/g,'').slice(0,d?8:4);el.value=(d?[n.slice(0,4),n.slice(4,6),n.slice(6)]:[n.slice(0,2),n.slice(2)]).filter(Boolean).join(d?'-':':')});
});
const clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};const film=window.FirstLightFilm, DURATION=film.duration;
let waiting=false,data=null,raf=0,started=0,pausedAt=null,final=false,muted=true,ac=null,master=null,audioScheduled=false,heroTimer=0,finalTimer=0,calcAt=0,baseKm=0,heroTick=null;
function tone(f,at,len,amp,offset=0){
 if(!ac||at+len<=offset)return;const delay=Math.max(0,at-offset),remaining=len-Math.max(0,offset-at);
 let t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(remaining*.32,1.3));g.gain.setTargetAtTime(0,t+remaining*.57,Math.max(.025,remaining*.10));
 o.connect(g).connect(master);o.start(t);o.stop(t+remaining);
}
function closeAudio(){if(ac){let old=ac;try{master.gain.setTargetAtTime(0,old.currentTime,.035)}catch{}setTimeout(()=>old.close().catch(()=>{}),170);ac=null;master=null;audioScheduled=false}}
function audioStart(){
 if(muted||document.hidden||ac)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{ac=new AC();master=ac.createGain();master.gain.value=.46;const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=2000;const comp=ac.createDynamicsCompressor();comp.threshold.value=-19;comp.ratio.value=4;master.connect(low).connect(comp).connect(ac.destination);ac.resume().catch(()=>{});audioScheduled=false}catch{closeAudio()}
}
function score(offset=0){
 if(muted||!ac||audioScheduled||offset>=DURATION)return;audioScheduled=true;
 // Original restrained score: low open fifth, harmonic ascent, soft arrival chord.
 const notes=[[65.41,0,4.3,.050],[130.81,.15,4.2,.049],[196,.42,4.0,.034],
 [146.83,2.5,4.4,.036],[220,2.9,4.1,.038],[293.66,3.2,3.7,.033],
 [110,4.1,3.5,.048],[164.81,4.45,3.3,.035],[329.63,4.8,3.0,.028],
 [261.63,7.5,3.6,.046],[329.63,7.82,3.4,.036],[392,8.10,3.05,.035],[523.25,8.33,2.8,.027]];
 for(const n of notes)tone(...n,offset);
 // Airy filtered noise follows the middle camera flight; smooth start/end.
 if(offset<8.6){
  let at=Math.max(0,3.4-offset),len=8.6-Math.max(3.4,offset),rate=ac.sampleRate;
  let b=ac.createBuffer(1,Math.floor(rate*len),rate),samples=b.getChannelData(0),last=0;
  for(let i=0;i<samples.length;i++){last=.975*last+.025*(Math.random()*2-1);samples[i]=last*2.1}
  let src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+at;src.buffer=b;f.type='bandpass';f.Q.value=.65;f.frequency.setValueAtTime(320,t);f.frequency.exponentialRampToValueAtTime(960,t+len*.54);f.frequency.exponentialRampToValueAtTime(280,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.065,t+len*.45);g.gain.linearRampToValueAtTime(0,t+len);
  src.connect(f).connect(g).connect(master);src.start(t);
 }
}
function label(el,s){if(el.textContent!==s)el.textContent=s}
function say(a,b,d){label(q('.rt-chapter'),a);label(q('.rt-line'),b);label(q('.rt-sub'),d)}
function size(){let w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}c.setTransform(dpr,0,0,dpr,0,0);return [w,h]}
function metric(){if(!data)return;let km=baseKm+Math.max(0,Date.now()-calcAt)*299.792458;label(q('.rt-km'),Math.floor(km).toLocaleString('zh-CN')+' km');if(heroTick)label(heroTick,'自本次计算起，光还可再走 '+Math.floor(Math.max(0,Date.now()-calcAt)*299.792458).toLocaleString('zh-CN')+' 公里')}
function timers(){clearInterval(heroTimer);clearInterval(finalTimer);if(document.hidden)return;if(heroTick)heroTimer=setInterval(metric,motion.matches?2000:1000);if(dialog.open&&final)finalTimer=setInterval(metric,motion.matches?2000:400)}
function finish(){if(!data)return;final=true;dialog.dataset.phase="archive";skip.hidden=true;stage.classList.add('rt-final');q(".rt-replay").hidden=false;q('.rt-distance').hidden=false;go.hidden=false;
 const j=data.journey,p=data.birth.palette;
 say('04 — THE ARCHIVE / 光的回信','你的第一束光。',`${data.name} · ${data.birth.local.slice(0,10)}  ${data.birth.time}`);
 let passed=j.previous.name==='地球'?'还在奔向最近的恒星距离':'已越过 '+j.previous.name+' 的径向距离';label(q('.rt-passed'),passed+' · '+j.distance);
 q('.rt-chips').replaceChildren(...p.map(s=>{let box=document.createElement('div'),i=document.createElement('i'),b=document.createElement('b'),small=document.createElement('small');i.style.background=s.hex;b.textContent=s.name;small.textContent=s.hex.toUpperCase();box.append(i,b,small);return box}));metric();timers();}
function draw(now){
 if(!dialog.open||!data||document.hidden)return;
 const t=final||motion.matches?DURATION:Math.max(0,(now-started)/1000),[w,h]=size();
 film.render(c,w,h,data,t);
 if(t<DURATION){
  if(t<2.65){dialog.dataset.phase='origin';say('01 — ORIGIN / 一切的起点','世界在那一刻。',`${data.name} · ${data.birth.local.slice(0,10)}  ${data.birth.time}`)}
  else if(t<4.96){dialog.dataset.phase='departure';say('02 — DEPARTURE / 启程','光，从地球出发。','从此，你的时间有了长度。')}
  else if(t<8.48){
   dialog.dataset.phase='voyage';const k=ease(clamp((t-4.96)/3.5)),ly=data.journey.years*k,passed=data.journey.stars.filter(s=>s.distance_ly<=ly).pop();
   say('03 — VOYAGE / 时间的尺度',ly.toFixed(2)+' 光年',passed?'已越过 '+passed.name+' 的径向距离':'去往那些尚未抵达的远方。')
  }else{dialog.dataset.phase='reveal';say('04 — ARCHIVE / 收藏时间','收藏那一刻。','在浩瀚中，把那天的天空带回自己的时间。')}
 }else if(!final)finish();
 q('.rt-progress i').style.width=Math.min(100,t/DURATION*100)+'%';if(!final)raf=requestAnimationFrame(draw);
}
function startFilm(){
 cancelAnimationFrame(raf);final=false;stage.classList.remove('rt-final');q('.rt-distance').hidden=true;q('.rt-replay').hidden=true;go.hidden=true;q('.rt-chips').replaceChildren();skip.hidden=false;started=performance.now();pausedAt=null;dialog.dataset.phase='origin';
 if(!motion.matches){audioStart();score()}else closeAudio();
 draw(started);
}
function open(){if(!$('city1').options.length)return;form.c.innerHTML=$('city1').innerHTML;form.d.value=$('date1').value;form.t.value=$('time1').value;form.c.value=$('city1').value;waiting=false;final=false;muted=true;snd.setAttribute('aria-pressed','false');snd.textContent='♪ 声音 · 关';stage.hidden=true;stage.classList.remove('rt-final');form.hidden=false;skip.hidden=true;go.hidden=true;q('.rt-distance').hidden=true;q('.rt-chips').replaceChildren();q('.rt-replay').hidden=true;tip.textContent='记不清几点，填个大概也可以。';dialog.dataset.phase='input';dialog.showModal();let [w,h]=size();film.intro(c,w,h);film.ready.then(()=>{if(dialog.open&&!form.hidden){let [w,h]=size();film.intro(c,w,h)}});q('.rt-progress i').style.width='0%'}
snd.onclick=()=>{muted=!muted;snd.setAttribute('aria-pressed',String(!muted));snd.textContent=muted?'♪ 声音 · 关':'♪ 声音 · 开';if(muted)closeAudio();else if(form.hidden&&!final&&!motion.matches){audioStart();score(Math.max(0,(performance.now()-started)/1000))}else if(!form.hidden){audioStart()}};
skip.onclick=()=>{if(!data)return;cancelAnimationFrame(raf);finish();draw(performance.now());closeAudio()};
q('.rt-close').onclick=()=>dialog.close();
q('.rt-replay').onclick=()=>{closeAudio();startFilm()};
go.onclick=()=>{dialog.close();$('act1').scrollIntoView({behavior:motion.matches?'auto':'smooth'})};
form.onsubmit=e=>{e.preventDefault();waiting=true;tip.textContent='正在找回那一刻…';$('date1').value=form.d.value;$('time1').value=form.t.value;$('city1').value=form.c.value;audioStart();$('birth-form').requestSubmit()};
document.addEventListener('birthlight',e=>{data=e.detail;calcAt=Date.now();baseKm=data.journey.distance_km;if(!heroTick){heroTick=document.createElement('small');heroTick.className='bl-tick';$('hero-light-distance').after(heroTick)}metric();timers();if(waiting&&dialog.open){waiting=false;form.hidden=true;stage.hidden=false;startFilm()}});
document.addEventListener('birtherror',e=>{if(waiting){waiting=false;tip.textContent=e.detail;tip.setAttribute('role','alert');closeAudio()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);pausedAt=performance.now();ac?.suspend().catch(()=>{})}else{if(pausedAt!==null)started+=performance.now()-pausedAt;pausedAt=null;if(!muted)ac?.resume().catch(()=>{});if(dialog.open&&form.hidden&&data&&!final)draw(performance.now())}timers()});
window.addEventListener('resize',()=>{if(!dialog.open)return;if(!form.hidden){let [w,h]=size();film.intro(c,w,h)}else if(data){cancelAnimationFrame(raf);draw(performance.now())}});
motion.addEventListener('change',()=>{if(dialog.open&&form.hidden&&data&&motion.matches){cancelAnimationFrame(raf);closeAudio();draw(performance.now())}});
dialog.addEventListener('close',()=>{closeAudio();waiting=false;cancelAnimationFrame(raf);clearInterval(finalTimer);final=false;timers()});
const trigger=document.querySelector('.bl-hero-actions .button');trigger.textContent='输入生日 · 点亮我的光';trigger.onclick=e=>{e.preventDefault();open()};
})();
