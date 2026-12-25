'use strict';
const assert=require('node:assert/strict');
const {timeline,limited,faction}=require('./limited.cjs');
const portrait='#dcPortrait',gal='#dcGallery';
module.exports=({page,device,click,shot,mark,result,skin})=>{
 const desktop=device==='desktop';
 const {cuts,prefix,name,homeFrames}=timeline(skin);
 result.motion=[];
 async function observe(selector,action,nearStart=true,expected=skin){
   const [a,b]=timeline(expected).cuts[action];
   const handle=await page.waitForFunction(({selector,action,a,b,nearStart,expected})=>{
     const v=document.querySelector(selector);
     if(!(v instanceof HTMLCanvasElement)||v.dataset.action!==action||v.dataset.skin!==expected||v.dataset.ready!=='1')return false;
     const r=v.getBoundingClientRect(),s=getComputedStyle(v),t=Number(v.dataset.frame);
     if(!r.width||!r.height||s.visibility==='hidden'||s.display==='none'||Number(s.opacity)===0)return false;
     if(!(t>a+1&&t<b&&(!nearStart||t<a+52)))return false;
     const img=v.toDataURL('image/jpeg',.25);
     if(img.length<500)return false;
     return {skin:v.dataset.skin,width:v.width,height:v.height,t,frameImage:img,effect:v.dataset.effect,draws:+v.dataset.draws,
       box:[r.x,r.y,r.width,r.height].map(Math.round),stats:Dingchuan.stats()};
   },{selector,action,a,b,nearStart,expected},{timeout:11000});
   const {frameImage,...row}=await handle.jsonValue();await handle.dispose();
   assert.equal(row.stats.active,selector.slice(1));
   assert(row.stats.textures>0&&row.stats.decodedBytes>0);
   assert.equal(row.effect,expected==='canglong'?({attack:'龙吼',skill:'水滴'}[action]||action):action);
   const [left,top,w,h]=row.box,{width,height}=page.viewportSize();
   assert(left<width&&top<height&&left+w>0&&top+h>0,'画布在视口外');
   assert(Math.abs(row.width/row.height-w/h)<.055,'画布被非等比拉伸');
   assert.equal(await page.locator(selector).count(),1);
   assert.equal(await page.locator('video').count(),0);
   await page.waitForFunction(({selector,action,draws,a,b,expected,frameImage})=>{
     const v=document.querySelector(selector);
     return v&&v.dataset.skin===expected&&v.dataset.action===action&&v.dataset.ready==='1'&&
       +v.dataset.frame>=a&&+v.dataset.frame<b&&+v.dataset.draws>=draws+2&&v.toDataURL('image/jpeg',.25)!==frameImage;
   },{selector,action,draws:row.draws,a,b,expected,frameImage},{timeout:3600});
   result.motion.push({selector,action,...row});
 }
 async function absent(selector){assert.equal(await page.locator(selector).count(),0,selector+' 仍然挂载')}
 const effect=name=>'#sheet [data-gal-fx="'+name+'"]';
 async function cover(){await observe('#dcCover','idle',false)}
 async function verifyExport(){
   const status=await page.evaluate(async id=>{
     const save=HTMLAnchorElement.prototype.click;
     let exported;
     try{
       HTMLAnchorElement.prototype.click=function(){exported=fetch(this.href).then(r=>r.text())};
       CustomArt.download();
     }finally{HTMLAnchorElement.prototype.click=save}
     const html=await exported;
     if(!html||/<video\b|data:video\//i.test(html))return '页面异常';
     const index=html.indexOf('id="'+id+'"');
     if(index<0)return '未嵌入骨骼贴图';
     const start=html.indexOf('>',index)+1,end=html.indexOf('</script>',start);
     return html.slice(start,end)===document.getElementById(id).textContent?'ok':'贴图包内容不一致';
   },prefix+'Rig');
   assert.equal(status,'ok');
   mark('自定义导出保持内嵌贴图和音频完整');
 }
 async function gallery(){
   // Switch models without leaving the gallery.
   const other=limited.find(id=>id!==skin);
   await click('#sheet [data-gal-tab="'+other+'"]');
   await click(effect('idle'));await observe(gal,'idle',true,other);
   await click('#sheet [data-gal-tab="'+skin+'"]');
   assert((await page.locator('.gal-skin-title').innerText()).includes(name));
   assert((await page.locator('.gal-skin-title small').textContent()).startsWith(faction(skin)),'鉴赏阁势力有误');
   assert.deepEqual((await page.locator('#sheet [data-gal-fx]:visible').evaluateAll(xs=>xs.map(x=>x.dataset.galFx))).sort(),Object.keys(cuts).sort());
   for(const name of Object.keys(cuts)){
     if(skin==='canglong'&&['attack','skill'].includes(name)){
       const button=page.locator(effect(name));
       assert((await button.innerText()).includes(name==='attack'?'龙吼':'水滴'));
       assert(await button.evaluate(b=>b.scrollWidth<=b.clientWidth+1),'按钮文字溢出');
     }
     await click(effect(name));
     await observe(gal,name);
     if(name==='idle')await shot('gallery');
   }
   await click('[data-gal-equip]');
   assert.equal(await page.locator('[data-gal-equip]').isDisabled(),true);
   mark('鉴赏四动作切换、骨骼加载和逐段像素更新');
 }
 async function start(){
   await absent(gal);await observe(portrait,'entrance');
   await observe(portrait,'idle');
   assert(await page.locator('#mine').evaluate(el=>el.contains(document.querySelector('#dcPortrait'))),'实际武将框未挂载画布');
   assert.equal(await page.locator('#theirs video').count(),0);
   if(desktop){
     // Let a full idle cycle elapse and check that it wraps to idle, not attack.
     await page.waitForFunction(end=>Number(document.querySelector('#dcPortrait').dataset.frame)/30>end-.45,cuts.idle[1]/30,{timeout:3000+Math.ceil(homeFrames*1000/30)});
     await observe(portrait,'idle');
   }
   mark('开局登场、自动回待机、武将框等比显示');
 }
 async function battle(name,label){
   await observe(portrait,name);
   await shot(name);
   await observe(portrait,'idle');
   mark('牌局 '+label+' 触发 '+name);
 }
 async function notBurst(){await observe(portrait,'idle',false)}
 async function continueGame(){await observe(portrait,'idle',false)}
 async function switched(other){
   await absent(gal);await observe(portrait,'idle',false,other);
 }
 async function old(id){
   await absent(portrait);await absent(gal);
   // Exercise the exact adapter used by actions on a non-limited skin.
   // Neither attack nor skill is allowed to remount a stale canvas.
   for(const args of [['attack','杀'],['skill','采风']]){
     await page.evaluate(args=>LiveSkin.burst(...args),args);
     await page.waitForTimeout(100);await absent(portrait);
   }
   if(id==='default')assert.equal(await page.locator('#mine .live-skin-canvas:visible').count(),0);
 }
 return {cover,gallery,start,battle,notBurst,continueGame,switched,old,verifyExport};
};
