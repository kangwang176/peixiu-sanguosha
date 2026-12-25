'use strict';
// Wind, spray, paper and the stroke of light from the review build. Times
// are in clip seconds, including when the viewer seeks or plays in slow motion.
function BZSound(){
 const cues={
  entrance:[[1/30,2.8,380,130,.57,.45,.24],[9/30,.81,1300,230,.28,.8,.29],[61/30,.81,1300,230,.28,.8,.29]],
  attack:[[.4,.57,340,2800,.48,.95,.46],[.57,.77,3900,700,.19,2],[.53,.68,170,90,.85,.4]],
  skill:[[5/30,.95,1700,400,.25,.62],[29/30,.56,270,1630,.4,.9],[29/30+.12,1.06,137,43,1.6,.52],[29/30+.24,1,3200,590,.19,.56]]
 };
 let audio;
 const active=new Set();
 function stop(){
  for(const source of active)source.stop();
  active.clear();
 }
 function play(action,offset,speed){
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx||!cues[action])return;
  try{
   audio??=new AudioCtx();
   const c=audio;
   if(c.state==='suspended')c.resume().catch(()=>{});
   for(const [at,duration,lo,hi,volume,Q,attack=.12] of cues[action]){
    const skip=Math.max(0,offset-at);
    if(skip>=duration)continue;
    const t=c.currentTime+Math.max(0,at-offset)/speed,span=(duration-skip)/speed;
    const buf=c.createBuffer(1,Math.ceil(duration*c.sampleRate),c.sampleRate),wave=buf.getChannelData(0);
    for(let i=0;i<wave.length;i++)wave[i]=(Math.random()*2-1)*(.85+.15*Math.sin(i*.0012));
    const source=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();
    source.buffer=buf;source.playbackRate.value=speed;
    filter.type='bandpass';filter.Q.value=Q;
    filter.frequency.setValueAtTime(lo*(hi/lo)**(skip/duration),t);
    filter.frequency.exponentialRampToValueAtTime(hi,t+span);
    const peak=duration*attack;
    const level=volume*(.0001/volume)**Math.max(0,(skip-peak)/(duration-peak));
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(level,t+Math.min(span,Math.max(.004,(peak-skip)/speed)));
    gain.gain.exponentialRampToValueAtTime(.0001,t+span);
    source.connect(filter).connect(gain).connect(c.destination);
    source.onended=()=>{active.delete(source);source.disconnect();filter.disconnect();gain.disconnect()};
    source.start(t,skip);active.add(source);
   }
  }catch{stop()} // Browser audio restrictions must never prevent drawing.
 }
 return {play,stop};
}
