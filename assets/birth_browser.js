/* Browser counterpart to solar_sky.py and light_journey.py.
   Static mode uses real local calculations, no network, no persistence.
   Solar/lunar models are teaching approximations; Python remains the local server reference. */
(()=>{
"use strict";
const K={"cities":[{"key":"kunming","name":"昆明","lat":25.0389,"lon":102.7183,"tz":"Asia/Shanghai"},{"key":"beijing","name":"北京","lat":39.9042,"lon":116.4074,"tz":"Asia/Shanghai"},{"key":"shanghai","name":"上海","lat":31.2304,"lon":121.4737,"tz":"Asia/Shanghai"},{"key":"tokyo","name":"东京","lat":35.6762,"lon":139.6503,"tz":"Asia/Tokyo"},{"key":"london","name":"伦敦","lat":51.5074,"lon":-0.1278,"tz":"Europe/London"},{"key":"reykjavik","name":"雷克雅未克","lat":64.1466,"lon":-21.9426,"tz":"Atlantic/Reykjavik"},{"key":"tromso","name":"特罗姆瑟","lat":69.6492,"lon":18.9553,"tz":"Europe/Oslo"},{"key":"sydney","name":"悉尼","lat":-33.8688,"lon":151.2093,"tz":"Australia/Sydney"}],"weather":{"clear":"晴朗","sunset":"晚霞","cloud":"多云","rain":"小雨","stars":"繁星"},"moods":{"home":"想家","lost":"迷茫","hope":"期待","flag":"给未来的 flag"},"destinations":{"week":["7 天后的自己",604800],"year":["365 天后的自己",31536000],"moon":["月球",1.2822203819416966],"mars":["火星（参考距离）",750.5192141958421],"sirius":["天狼星",271395360.0],"galaxy":["银河另一头（十万光年示意）",3155760000000.0]},"stars":[{"name":"比邻星","distance_ly":4.246,"constellation":"半人马座","magnitude":11.13,"description":"离太阳最近的恒星"},{"name":"巴纳德星","distance_ly":5.96,"constellation":"蛇夫座","magnitude":9.54,"description":"一颗自行速度很大的红矮星"},{"name":"天狼星","distance_ly":8.6,"constellation":"大犬座","magnitude":-1.46,"description":"夜空视亮度最高的恒星"},{"name":"波江座ε","distance_ly":10.5,"constellation":"波江座","magnitude":3.73,"description":"近邻类太阳恒星"},{"name":"南河三","distance_ly":11.46,"constellation":"小犬座","magnitude":0.34,"description":"冬季大三角的成员"},{"name":"鲸鱼座τ","distance_ly":11.91,"constellation":"鲸鱼座","magnitude":3.5,"description":"距离太阳很近的类太阳恒星"},{"name":"河鼓二","distance_ly":16.73,"constellation":"天鹰座","magnitude":0.77,"description":"牛郎星"},{"name":"织女星","distance_ly":25.04,"constellation":"天琴座","magnitude":0.03,"description":"夏季大三角的成员"},{"name":"大角星","distance_ly":36.7,"constellation":"牧夫座","magnitude":-0.05,"description":"橙色巨星"}],"missions":[["旅行者2号","1977-08-20",null],["旅行者1号","1977-09-05",null],["卡西尼号","1997-10-15","2017-09-15"],["新视野号","2006-01-19",null]],"samples":[["想家","刚到新城市的第一个周末，记得给家里打个电话。"],["期待","今天第一次看见实验曲线与计算结果重合，想把这份开心寄出去。"],["迷茫","考试周的图书馆灯很亮。做完这一页，就去好好睡一觉。"],["期待","还没有想明白所有问题，但我愿意继续往前走。"],["想家","雨停以后，校园的树闻起来像故乡。"],["迷茫","今天没有很厉害也没关系，先把晚饭吃好。"],["给未来的 flag","希望明年仍会为一个小小的发现而高兴。"],["期待","从一门陌生的课开始，慢慢学会一点新东西。"],["想家","隔着很远的路，也可以给想念的人留一句问候。"],["迷茫","深夜的难题留到明天。太阳会准时回来。"],["给未来的 flag","想在忙碌之外，给自己保留一点看天空的时间。"],["期待","如果你捞到这封信，祝你今天有一件值得开心的小事。"]]};
const DAY=86400000,YEAR=365.25*86400,C=299792.458,LY=C*YEAR,AU=149597870.7,MARS=225000000,SYN=29.530588853,NEW=Date.UTC(2000,0,6,18,14);
const mod=(n,m)=>((n%m)+m)%m,cl=(n,a=-1,b=1)=>Math.max(a,Math.min(b,n)),rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI,round=(x,n=3)=>+x.toFixed(n);
const {sin,cos,tan,asin,acos,atan2}=Math;
const fmtCache=new Map(), offsets=new Map();
function local(ms,tz){
 if(!fmtCache.has(tz))fmtCache.set(tz,new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
 const x=Object.fromEntries(fmtCache.get(tz).formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
 const date=`${x.year}-${x.month}-${x.day}`,time=`${x.hour}:${x.minute}`,nominal=Date.parse(`${date}T${time}:${x.second}Z`),offset=Math.round((nominal-Math.floor(ms/1000)*1000)/1000);
 return {date,time,offset};
}
function offsetText(m){const a=Math.abs(m);return `${m<0?'-':'+'}${String(Math.floor(a/3600)).padStart(2,'0')}${String(Math.floor(a/60)%60).padStart(2,'0')}${a%60?String(a%60).padStart(2,'0'):''}`}
function parse(b,now,allow=false){
 if(!b||typeof b!=='object')throw Error('请输入日期、时间和城市。');
 const city=K.cities.find(c=>c.key===b.city);
 if(!city)throw Error('请选择列表中的城市。');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(b.date||'')||!/^\d{2}:\d{2}$/.test(b.time||'')||+b.date.slice(0,4)<1900)throw Error('请输入 1900 年起的合法日期和时间。');
 const input=`${b.date}T${b.time}:00Z`,nominal=Date.parse(input);
 if(!Number.isFinite(nominal)||new Date(nominal).toISOString().slice(0,16)!==input.slice(0,16))throw Error('日期或时间不正确。');
 const key=city.tz+'|'+b.date;
 let o=offsets.get(key);
 if(!o){o=[...new Set([-2,-1,0,1,2].map(d=>local(nominal+d*DAY,city.tz).offset))];if(offsets.size>2048)offsets.clear();offsets.set(key,o)}
 const candidates=o.map(off=>nominal-off*1000).filter(t=>{let l=local(t,city.tz);return l.date===b.date&&l.time===b.time}).sort((a,b)=>a-b);
 if(!candidates.length)throw Error('当地夏令时跳过了这一刻，请换一个时间。');
 const utc=candidates[0];
 if(!allow&&utc>now)throw Error('出生时间不能晚于现在。');
 const weather=b.weather||'clear';
 if(!Object.hasOwn(K.weather,weather))throw Error('请选择一种天气。');
 return {...city,city:city.key,utc,weather,ambiguous:candidates.length>1};
}
function terms(t){
 const T=(t/DAY+2440587.5-2451545)/36525,L=mod(280.46646+T*(36000.76983+.0003032*T),360),M=rad(mod(357.52911+T*(35999.05029-.0001537*T),360)),e=.016708634-T*(.000042037+.0000001267*T),corr=(1.914602-T*(.004817+.000014*T))*sin(M)+(.019993-.000101*T)*sin(2*M)+.000289*sin(3*M),om=rad(125.04-1934.136*T),lam=rad(L+corr-.00569-.00478*sin(om)),eps=rad(23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*cos(om)),dec=asin(sin(eps)*sin(lam)),y=tan(eps/2)**2,l=rad(L),eq=4*deg(y*sin(2*l)-2*e*sin(M)+4*e*y*sin(M)*cos(2*l)-.5*y*y*sin(4*l)-1.25*e*e*sin(2*M));
 return [dec,eq,eps];
}
function sun(t,lat,lon){
 const [dec,eq]=terms(t),ha=rad(mod(mod(t,DAY)/60000+eq+4*lon,1440)/4-180),phi=rad(lat);
 return [deg(asin(cl(sin(phi)*sin(dec)+cos(phi)*cos(dec)*cos(ha)))),mod(deg(atan2(sin(ha),cos(ha)*sin(phi)-tan(dec)*cos(phi)))+180,360),deg(dec)];
}
function bounds(day,lat,lon){
 let noon=day+(720-4*lon)*60000;const [dec,eq]=terms(noon),phi=rad(lat);noon-=eq*60000;
 const q=(sin(rad(-.833))-sin(phi)*sin(dec))/(cos(phi)*cos(dec));
 if(q>=1)return [noon,noon,'polar_night'];if(q<=-1)return [noon-12*3600000,noon+12*3600000,'midnight_sun'];
 const half=4*deg(acos(q))*60000;return [noon-half,noon+half,'normal'];
}
function moon(t,lat,lon){
 const age=mod((t-NEW)/DAY,SYN),angle=2*Math.PI*age/SYN,d=t/DAY+2440587.5-2451545,L=rad(mod(218.316+13.176396*d,360)),M=rad(mod(134.963+13.064993*d,360)),F=rad(mod(93.272+13.229350*d,360)),D=rad(mod(297.850+12.190749*d,360)),lam=L+rad(6.289*sin(M)+1.274*sin(2*D-M)+.658*sin(2*D)+.214*sin(2*M)-.186*sin(rad(357.529+.98560028*d))),beta=rad(5.128*sin(F)+.280*sin(M+F)+.277*sin(M-F)+.173*sin(2*D-F)),eps=terms(t)[2],ra=atan2(sin(lam)*cos(eps)-tan(beta)*sin(eps),cos(lam)),dec=asin(cl(sin(beta)*cos(eps)+cos(beta)*sin(eps)*sin(lam))),ha=rad(mod(280.46061837+360.98564736629*d+lon,360))-ra,phi=rad(lat);
 return {age:round(age),angle:round(deg(angle)),lit:round((1-cos(angle))/2,5),name:['新月','娥眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'][Math.floor(mod(age/SYN*8+.5,8))],waxing:age<SYN/2,alt:round(deg(asin(cl(sin(phi)*sin(dec)+cos(phi)*cos(dec)*cos(ha)))),2),az:round(mod(deg(atan2(sin(ha),cos(ha)*sin(phi)-tan(dec)*cos(phi)))+180,360),2)};
}
const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-cl(t,0,1))+parseInt(b.slice(i,i+2),16)*cl(t,0,1)).toString(16).padStart(2,'0')).join('');
function palette(alt,w){
 let t=cl((alt+18)/18,0,1),day=cl(alt/30,0,1),top=blend(blend('#101b38','#344b81',t),'#548cb8',day),h=blend(blend('#38445c','#ec9b73',t),'#c9e0df',day),l=blend('#b9cbe9','#f7d5a1',t);
 if(w==='sunset'){h=blend(h,'#e9a078',alt>-18?.38:.12);top=blend(top,'#735e83',.23)}
 if(w==='cloud'||w==='rain'){let k=w==='cloud'?.45:.62;top=blend(top,'#667987',k);h=blend(h,'#8d9fa4',k);l=blend(l,'#a5c5c7',k)}
 if(w==='stars'&&alt<-6)top=blend(top,'#11182f',.25);
 const names=w==='cloud'||w==='rain'?['雾灰青','远山薄雾','雨后微光']:[alt<0?'深空暮蓝':'晴空远蓝',alt>-18&&alt<15?'余晖琥珀':'地平微光',alt<0?'月白银辉':'暖日浅金'];
 return [top,h,l].map((hex,i)=>({hex,name:names[i]}));
}
function frame(b,t){
 const [alt,az,declination]=sun(t,b.lat,b.lon),l=local(t,b.tz),noon=parse({date:l.date,time:'12:00',city:b.city,weather:b.weather},t,true).utc,day=Math.floor(noon/DAY)*DAY;
 let [rise,set,regime]=[-1,0,1].map(i=>bounds(day+i*DAY,b.lat,b.lon)).sort((a,b)=>Math.abs((a[0]+a[1])/2-noon)-Math.abs((b[0]+b[1])/2-noon))[0],shadow=alt<=0?null:1/tan(rad(alt));
 const state=regime==='polar_night'?'极夜 · 仍可能有暮光':regime==='midnight_sun'?'极昼':alt>=-.833?'白昼':alt>=-6?'民用暮光':alt>=-12?'航海暮光':alt>=-18?'天文暮光':'夜晚';
 const description=regime==='polar_night'?`${l.time}，太阳始终不升起，但天空仍可能亮起柔和的暮光。`:regime==='midnight_sun'?`${l.time}，这里的太阳整天不落下。`:shadow===null?`${l.time}，太阳在地平线下，直射阳光的影子已经消失。`:shadow<100?`${l.time}，你的影子约是身高的 ${shadow.toFixed(1)} 倍。`:`${l.time}，太阳贴近地平线，影子变得很长。`;
 return {local:l.date+'T'+l.time,utc:new Date(t).toISOString(),time:l.time,offset:offsetText(l.offset),alt:round(alt),az:round(az),declination:round(declination),moon:moon(t,b.lat,b.lon),shadow:shadow===null?null:round(shadow),regime,state,daylight_hours:round((set-rise)/3600000,2),sunrise:regime==='normal'?local(rise,b.tz).time:null,sunset:regime==='normal'?local(set,b.tz).time:null,palette:palette(alt,b.weather),weather:b.weather,description};
}
function result(b,now){return {city:b.city,name:b.name,lat:b.lat,lon:b.lon,tz:b.tz,ambiguous:b.ambiguous,birth:frame(b,b.utc),present:frame(b,now)}}
const ledgerCache=new Map();
function ledger(b,now){
 let total=Math.max(0,(now-b.utc)/1000),daylight=0,sunrises=0;const key=b.city+'|'+b.utc+'|'+Math.floor(now/60000);
 if(ledgerCache.has(key))return ledgerCache.get(key);
 for(let d=Math.floor(b.utc/DAY)*DAY-2*DAY;d<=now+2*DAY;d+=DAY){let [r,s,k]=bounds(d,b.lat,b.lon);if(k==='normal'&&r>=b.utc&&r<now)sunrises++;daylight+=Math.max(0,Math.min(s,now)-Math.max(r,b.utc))/1000}
 daylight=cl(daylight,0,total);let v={days:round(total/86400,2),orbits:round(total/YEAR),sunrises,full_moons:Math.max(0,Math.floor((now-NEW)/DAY/SYN-.5)-Math.floor((b.utc-NEW)/DAY/SYN-.5)),daylight:round(daylight/3600,1),night:round((total-daylight)/3600,1),total_hours:round(total/3600,1)};
 if(ledgerCache.size>40)ledgerCache.clear();ledgerCache.set(key,v);return v;
}
function readable(n){return n.toLocaleString('zh-CN',{maximumFractionDigits:Math.max(0,Math.min(8,3-Math.floor(Math.log10(n||1))))})}
function format(n,units,zero){n=Math.abs(n);if(!n)return zero;for(let [q,u] of units)if(n>=q)return readable(n/q)+' '+u;return readable(n/units.at(-1)[0])+' '+units.at(-1)[1]}
const time=n=>format(n,[[YEAR*1e8,'亿年'],[YEAR*1e4,'万年'],[YEAR,'年'],[86400,'天'],[3600,'小时'],[60,'分钟'],[1,'秒'],[.001,'毫秒'],[.000001,'微秒'],[1e-9,'纳秒'],[1e-12,'皮秒']],'0 秒');
const dist=n=>format(n,[[LY,'光年'],[1e12,'万亿公里'],[1e8,'亿公里'],[1e4,'万公里'],[1,'公里'],[.001,'米'],[.000001,'毫米']],'0 米');
const count=n=>n>=1e8?(n/1e8).toFixed(2)+' 亿':n>=1e4?(n/1e4).toFixed(2)+' 万':n.toFixed(1);
function journey(b,now){
 const seconds=Math.max(0,(now-b.utc)/1000),years=seconds/YEAR,ss=K.stars,previous=ss.filter(s=>s.distance_ly<=years).at(-1)||{name:'地球',distance_ly:0},next=ss.find(s=>s.distance_ly>years)||{name:'银河系中心（径向参考）',distance_ly:26000},year=new Date(now).getUTCFullYear();
 return {seconds,years,distance:dist(seconds*C),distance_km:seconds*C,earth_laps:count(seconds*C/40075.017),previous,next,percent:round(cl((years-previous.distance_ly)/(next.distance_ly-previous.distance_ly)*100,0,100),2),stars:[...ss,{name:'银河系中心',distance_ly:26000,constellation:'人马座方向',magnitude:null,description:'银河系的中心区域'}].map(s=>({...s,emission:s.distance_ly<year-1?new Date(now-s.distance_ly*YEAR*1000).getUTCFullYear()+' 年':'约公元前 '+Math.round(s.distance_ly-year+1).toLocaleString('zh-CN')+' 年',stage:s.distance_ly>years?'出生前':years-s.distance_ly<1?'出生附近':`约 ${(years-s.distance_ly).toFixed(1)} 岁时`})),missions:K.missions.filter(([n,a,z])=>Date.parse(a)<=b.utc&&(!z||b.utc<Date.parse(z))).map(([name,launch,end])=>({name,launch,end}))};
}
function slow(seconds,level){
 const s=[['正常光速',C],['飞机',900/3600],['高铁',350/3600],['骑车',20/3600],['走路',5/3600]][level];if(!s)throw Error('请选择有效档位。');const [label,v]=s;
 return {label,speed_kms:v,speed_ratio:v/C,travel_km:seconds*v,travel_ly:seconds*v/LY,travel:dist(seconds*v),scenes:[.001,AU,MARS].map(d=>({seconds:d/v,display:time(d/v)}))};
}
function pair(a,b,now){const delta=Math.abs(a.utc-b.utc)/1000,mid=Math.min(a.utc,b.utc)+delta*500;return {seconds:delta,distance_km:delta*C,distance:dist(delta*C),gap:time(delta),midpoint:new Date(mid).toISOString(),description:delta<86400?'你们的第一束光几乎同时出发。':delta<YEAR?'只隔着几页日历，两束光便开始同一段旅程。':'两束光先后出发，如今在同一段故事里相遇。',first:result(a,now),second:result(b,now),simultaneous:[frame(a,a.utc),frame(b,a.utc)]}}
const letters=(()=>{try{return new Map(JSON.parse(localStorage.getItem('ds.letters'))||[])}catch{return new Map()}})();
const keep=()=>{try{localStorage.setItem('ds.letters',JSON.stringify([...letters]));return true}catch{return false}};
const persistent=()=>{try{localStorage.setItem('ds.storage.probe','1');localStorage.removeItem('ds.storage.probe');return true}catch{return false}};
function lookup(code,preview,now){code=String(code||'').toUpperCase();if(!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(code))throw Error('请输入 6 位光邮单号。');let r=letters.get(code);if(!r)throw Error('没有找到这封信。公开版的信只能在寄出它的浏览器里查到。');let elapsed=Math.max(0,(now-r.sent)/1000),duration=r.duration,extra={none:0,day:86400,year:YEAR,arrival:duration}[preview||'none'];if(extra===undefined)throw Error('无效快进方式。');let simulated=elapsed+extra,age=r.age+duration/YEAR,arrived=simulated>=duration;return {code,mood:K.moods[r.mood],destination:K.destinations[r.dest][0],sent:new Date(r.sent).toISOString(),arrival:duration/YEAR>9998-new Date(now).getUTCFullYear()?`约 ${Math.round(duration/YEAR).toLocaleString('zh-CN')} 年后（超出日历范围）`:new Date(r.sent+duration*1000).toISOString(),duration:time(duration),age:age<130?`约 ${age.toFixed(1)} 岁`:'这封信比一生走得更远。',color:r.color,progress:round(Math.min(1,simulated/duration)*100),arrived,message:arrived?r.message:null,preview:preview!=='none'&&!!preview}}
window.BirthBrowser={async request(path,data={},now=Date.now()){
 switch(path){
 case 'config':{let city=K.cities.find(c=>c.key===(data.city||'kunming'));if(!city)throw Error('请选择城市。');let l=local(now,city.tz);return {persistent:persistent(),cities:K.cities,weather:K.weather,moods:K.moods,destinations:Object.fromEntries(Object.entries(K.destinations).map(([k,v])=>[k,v[0]])),presets:{now:{date:l.date,time:l.time,city:city.key,weather:'clear'},summer:{date:'2006-07-15',time:'20:30',city:'kunming',weather:'stars'},iceland:{date:'2006-12-21',time:'13:00',city:'reykjavik',weather:'cloud'},polar:{date:'2006-12-21',time:'12:00',city:'tromso',weather:'clear'},moon:{date:'2006-07-10',time:'23:30',city:'kunming',weather:'stars'}}}}
 case 'calculate':{let b=parse(data,now),j=journey(b,now);return {...result(b,now),journey:j,ledger:ledger(b,now),slow:slow(j.seconds,0)}}
 case 'sky':{let b=parse(data.birth,now),r=parse({...data.birth,time:data.time},now,true);return {frame:frame(r,r.utc),present:frame(b,now)}}
 case 'slow':return slow((now-parse(data.birth,now).utc)/1000,data.level);
 case 'pair':return pair(parse(data.first,now),parse(data.second,now),now);
 case 'mail/send':{let b=parse(data.birth,now),m=String(data.message||'').trim();if(!m||m.length>240||!K.moods[data.mood]||!K.destinations[data.destination])throw Error('请填写 1–240 字信件，选择心情和目的地。');let code,alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';do{code=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>alphabet[v%32]).join('')}while(letters.has(code));letters.set(code,{message:m,mood:data.mood,dest:data.destination,sent:now,duration:K.destinations[data.destination][1],age:(now-b.utc)/1000/YEAR,color:frame(b,b.utc).palette[({home:1,lost:0,hope:2,flag:1})[data.mood]].hex});const saved=keep();return {...lookup(code,'none',now),persistent:saved}}
 case 'mail/find':return lookup(data.code,data.preview,now);
 case 'mail/delete':{lookup(data.code,'none',now);letters.delete(String(data.code).toUpperCase());keep();return {deleted:true}}
 case 'mail/drift':{const [mood,message]=K.samples[Math.floor(Math.random()*K.samples.length)];return {mood,message}}
 default:throw Error('这个功能需要 Python 本地服务。')
 }
}};
})();
