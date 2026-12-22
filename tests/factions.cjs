'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),sharp=require('sharp'),crypto=require('node:crypto');
const {limited,skins,timeline}=require('./limited.cjs');
const out=path.resolve(__dirname,'results'),base=fs.readFileSync(path.resolve(__dirname,'../peixiu/peixiu-offline.html'),'utf8'),target=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-dingchuan-beta.html')),html=fs.readFileSync(target,'utf8');
fs.mkdirSync(out,{recursive:true});
const evidence={sha256:crypto.createHash('sha256').update(html).digest('hex'),assets:[],runs:[]};
for(const m of base.matchAll(/--(ol\w+):url\(data:image[^)]+\)/g)){assert(html.includes(m[0]),m[1]);evidence.assets.push(m[1])}
assert.equal(evidence.assets.length,6);
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const cuts=[];
 try{
 for(let [mode,width,height] of [['desktop',1718,1239],['landscape',844,390],['portrait',390,844]]){
  const p=await b.newPage({offline:true,viewport:{width,height},hasTouch:mode!=='desktop',isMobile:mode!=='desktop',locale:'zh-CN'});
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url().slice(0,80))});
  await p.goto(pathToFileURL(target).href+'#map=1&seed=2524&demo=1&layout=reference');
  await p.click('#startGame');await p.fill('#soldierHp','8');await p.click('#sheet [data-c=start]');
  await p.waitForFunction(()=>g.phase==='play'&&document.getElementById('dcPortrait')?.dataset.action==='idle');
  assert.equal(await p.evaluate(()=>Court.heroSkin),'dingchuan');
  for(const id of [...limited,'default','xingyu']){
   const [name,key]=id==='default'?['魏','olWeiFlag']:['晋','olJinFlag'];
   if(id!=='dingchuan')await p.evaluate(x=>Court.setHeroSkin(x),id);
   let media=null;
   if(limited.includes(id)){
    const {cuts}=timeline(id);
    await p.waitForFunction(({id,start,end})=>{
     const v=document.querySelector('#mine #dcPortrait');
     return v&&v.dataset.skin===id&&v.dataset.action==='idle'&&v.dataset.frame/30>start+.1&&v.dataset.frame/30<end&&v.dataset.ready==='1';
    },{id,start:cuts.idle[0]/30,end:cuts.idle[1]/30});
    const box=await p.locator('#mine .artbox').boundingBox();
    const frame=await p.locator('#dcPortrait').boundingBox();
    media=await p.locator('#dcPortrait').evaluate(v=>({size:[v.width,v.height],...Dingchuan.stats()}));
    assert(media.decodedBytes>0&&media.draws>1&&frame.width>0&&frame.height>0);
    for(const k of ['width','height','x','y'])assert(Math.abs(frame[k]-box[k])<2,id+' camera '+k);
    assert(Math.abs(media.size[0]/media.size[1]-box.width/box.height)<.02,id+' aspect ratio');
   }
   await p.waitForTimeout(220);
   const info=await p.evaluate(async key=>{
    const test=async(sel,key)=>{
     const el=document.querySelector(sel),rect=el.getBoundingClientRect(),style=getComputedStyle(el);
     const data=style.getPropertyValue('--'+key).match(/data:image\/png;base64,[\w+/=]+/)[0];
     const img=new Image();img.src=data;await img.decode();
     return {matches:style.backgroundImage.includes(data),size:[img.naturalWidth,img.naturalHeight],visible:style.opacity!=='0'&&style.visibility==='visible'&&rect.width>0&&rect.height>0&&rect.x>=0&&rect.y>=0&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1};
    };
    if(document.documentElement.matches('.mob-port,.mob-land')){
     const flag=document.querySelector('#mine .portrait .ribbon');
     const mark=flag.querySelector('i').getBoundingClientRect();
     const qun=document.querySelector('#theirs .portrait .ribbon i').getBoundingClientRect();
     if(getComputedStyle(flag).backgroundSize!=='auto 100%'||Math.abs(mark.width-mark.height)>.1||Math.abs(qun.width-qun.height)>.1)
      throw Error(key+' 手机势力标记比例异常');
    }
    return {me:await test('#mine .portrait .ribbon',key),foe:await test('#theirs .portrait .ribbon i','olQunBadge'),text:[...document.querySelectorAll('#mine .ribbon i,#theirs .ribbon i')].map(e=>e.innerText||e.textContent).sort(),hp:g.hp[1]};
   },key);
   console.log(mode,id,info.text,info.me.matches,info.foe.matches,info.me.visible,info.foe.visible);
   evidence.runs.push({mode,id,media,...info});
   assert(info.me.matches&&info.foe.matches&&info.me.visible&&info.foe.visible);
   assert.deepEqual(info.text,[name,'群'].sort());assert.equal(info.hp,8);
   if(media)await p.screenshot({path:path.join(out,mode+(id==='canglong'?'-canglong':'')+'-factions.jpg'),quality:92});
   if(mode==='desktop'){
    for(let [j,sel] of ['#theirs .portrait','#mine'].entries()){
     const r=await p.locator(sel).boundingBox();
     const w=310,h=294;
     const input=await p.screenshot({clip:{x:Math.max(0,Math.min(width-w,r.x+r.width-w+12)),y:Math.max(0,Math.min(height-h,r.y-4)),width:w,height:h}});
     cuts.push({input,left:j*312,top:(evidence.runs.length-1)*296});
    }
   }
  }
  assert.deepEqual(issues,[]);await p.close()
 }
 assert.equal(evidence.runs.length,3*Object.keys(skins).length);
 await sharp({create:{width:622,height:296*Object.keys(skins).length-2,channels:3,background:'#c5a26c'}}).composite(cuts).png().toFile(path.join(out,'all-factions.png'));
 fs.writeFileSync(path.join(out,'factions.json'),JSON.stringify(evidence,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
