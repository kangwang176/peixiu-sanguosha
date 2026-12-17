// 每种动作的短句在首次使用时合成，静音时不创建 AudioContext。
// 五声音阶。每个音依次为起音秒数、音色、频率、时长与相对力度。
const sfx=(()=>{
 const q='琴',j='玉',p='纸';
 const score={
  pick:[[0,j,880,.22,.45]], unpick:[[0,j,659,.15,.32]],
  play:[[0,p,175,.09,.65],[.018,q,294,.28,.52]],
  slash:[[0,p,196,.12,.73],[.012,q,147,.34,.88],[.043,q,220,.25,.4]],
  dodge:[[0,p,350,.10,.37],[.012,j,659,.18,.34],[.052,j,880,.25,.46]],
  equip:[[0,j,587,.37,.5],[.059,j,880,.52,.48]],
  trick:[[0,q,330,.35,.59],[.064,q,440,.36,.57]],
  damage:[[0,p,132,.14,.58],[.02,q,110,.4,.98]],
  heal:[[0,q,392,.47,.6],[.085,j,587,.47,.42]],
  city:[[0,q,440,.57,.61],[.102,j,659,.56,.55]],
  newmap:[[0,q,294,.54,.65],[.12,q,440,.62,.55],[.23,j,587,.6,.44]],
  start:[[0,q,147,.87,.72],[.09,q,220,.84,.65],[.21,q,330,.86,.68],[.4,j,587,.92,.4]],
  win:[[0,q,294,.7,.72],[.12,q,392,.66,.65],[.24,q,440,.69,.58],[.43,q,587,1,.63],[.48,j,880,1,.38]],
  loss:[[0,q,330,.67,.56],[.2,q,220,.78,.63],[.46,q,147,1.09,.76]]
 };
 const rate=24000,cache=new Map(),active=[];
 // 琴弦高次泛音衰减快；玉声采用不等距分音，轻碰后留下清亮尾音。
 const partials={
  [q]:[[1,.62,4.9],[2.002,.35,7.4],[3.007,.20,10],[4.01,.09,14],[6.04,.06,24]],
  [j]:[[1,.75,5.6],[2.31,.19,8],[3.84,.095,15],[5.09,.05,21]]
 };
 function sample(cx,key){
  if(cache.has(key))return cache.get(key);
  const notes=score[key],len=Math.ceil(rate*(Math.max(...notes.map(n=>n[0]+n[3]))+.08));
  const buf=cx.createBuffer(1,len,rate),data=buf.getChannelData(0);
  for(const [start,voice,hz,duration,power] of notes){
   const at=Math.round(start*rate),n=Math.floor(duration*rate);
   for(const [ratio,amp,fall] of partials[voice]||[]){
    // 带指数衰减的正弦递推，避免在按键时为每个采样点计算三角函数。
    const w=2*Math.PI*ratio*hz/rate,r=Math.exp(-fall/n),a=2*r*Math.cos(w),b=r*r;
    let last=0,y=Math.sin(w)*amp*power;
    for(let i=0;i<n;i++){
     data[at+i]+=y*Math.min(1,i/55,(n-i)/240);
     const next=a*y-b*last;last=y;y=next;
    }
   }
   if(voice===p){
    // 纸触案面的一声轻响。噪声源独立于游戏的洗牌与发牌。
    let noise=0x72abd,low=0;
    for(let i=0;i<n;i++){
     noise=(Math.imul(1664525,noise)+1013904223)>>>0;
     low+=.28*(noise/2147483648-1-low);
     const t=i/n;
     data[at+i]+=power*(.7*low+.42*Math.sin(2*Math.PI*hz*i/rate*(1-.19*t)))*Math.min(1,i/32)*(1-t)**5;
    }
   }
  }
  // 单次近反射，不使用长混响，连续操作时仍听得清。
  for(let i=len-1;i>=1440;i--)data[i]+=.065*data[i-1440];
  cache.set(key,buf);
  return buf;
 }
 let pending=null,lastAt=-Infinity,lastWeight=0;
 const priority={pick:1,unpick:1,play:2,damage:4,heal:4,city:5,newmap:6,start:7,win:8,loss:8};
 function fade(node){
  const t=node.context.currentTime;
  node.gain.gain.setTargetAtTime(0,t,.004);
  node.source.stop(t+.025);
 }
 function silence(){
  pending=null;lastAt=-Infinity;
  while(active.length)fade(active.shift());
 }
 function play(cx,key){
  if(!sound||document.hidden||cx.state!=='running')return;
  const t=cx.currentTime,weight=priority[key]||3;
  if(weight<=lastWeight&&t-lastAt<.052)return;
  if(weight>=6)silence();
  lastAt=t;lastWeight=weight;
  while(active.length>=3)fade(active.shift());
  const source=cx.createBufferSource(),gain=cx.createGain(),node={source,gain,context:cx};
  source.buffer=sample(cx,key);gain.gain.value=.105;
  source.connect(gain);gain.connect(cx.destination);
  source.onended=()=>{
   const i=active.indexOf(node);if(i>=0)active.splice(i,1);
   source.disconnect();gain.disconnect();
  };
  source.start();active.push(node);
 }
 if(typeof document!=='undefined')document.addEventListener?.('visibilitychange',()=>{if(document.hidden)silence()});
 return kind=>{
  try{
   if(!sound){silence();return}
   if(typeof window==='undefined'||typeof document==='undefined'||document.hidden)return;
   if(!audioCx||audioCx.state==='closed')audioCx=new (window.AudioContext||window.webkitAudioContext)();
   const cx=audioCx,key=Object.hasOwn(score,kind)?kind:'play';
   // 同一结算可同时出牌、扣血、绘城甚至结束。只发出优先级最高的一句。
   if(pending&&cx.state==='running'){
    if((priority[key]||3)>(priority[pending.key]||3))pending.key=key;
    return;
   }
   const batch={key};pending=batch;
   const ready=cx.state==='running'?null:cx.resume();
   Promise.resolve(ready).then(()=>{
    if(pending!==batch)return;
    pending=null;play(cx,batch.key);
   }).catch(()=>{if(pending===batch)pending=null});
  }catch{pending=null} // 不支持音频的设备仍可照常出牌
 };
})();

