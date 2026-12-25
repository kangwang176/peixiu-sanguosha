'use strict'
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-dingchuan-beta.html'))).href+'#map=1&seed=2524&demo=1&layout=reference'
const {limited,timeline}=require('./limited.cjs')
const samples={canglong:[125,205,306],dingchuan:[174,423,296],buzhang:[140,411,495]}
assert.deepEqual(Object.keys(samples).sort(),limited.slice().sort())
const dir=__dirname+'/breakout/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true}),rows=[],errors=[]
 try{
 for(const [mode,width,height] of [['desk',1718,1239],['land',844,390],['port',390,844]]){
  const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:mode!=='desk',isMobile:mode!=='desk',locale:'zh-CN'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.text().includes('出框层不可用'))errors.push(m.text())})
  await p.goto(url)
  await p.click('#startGame');await p.click('#sheet [data-c=start]')
  await p.waitForFunction(()=>g.phase==='play')
  for(const [id,frames] of Object.entries(samples)){
   await p.evaluate(x=>Court.setHeroSkin(x),id)
   await p.waitForFunction(x=>{const v=document.querySelector('#dcPortrait');return v&&v.dataset.skin===x&&v.dataset.ready==='1'},id)
   for(const [i,action] of ['idle','attack','skill'].entries()){
    const [start,end]=timeline(id).cuts[action]
    assert(frames[i]>=start&&frames[i]<end,id+' '+action+' sample outside action')
    await p.evaluate(a=>Dingchuan.burst(a),action)
    await p.waitForFunction(([a,n])=>{
     const v=document.getElementById('dcPortrait')
     return v.dataset.action===a&&v.dataset.ready==='1'&&Number(v.dataset.frame)>=n&&!!document.getElementById('dcBreakout')===(a!=='idle')
    },[action,frames[i]],{timeout:8000})
    const stats=await p.evaluate(()=>{
     const box=document.querySelector('#mine .artbox').getBoundingClientRect()
     const v=document.querySelector('#dcPortrait'),c=document.querySelector('#dcBreakout')
     const hand=document.querySelector('#mine .handpill').getBoundingClientRect()
     const result={handBlocked:0,frame:Math.floor(Number(v.dataset.frame)),box:box.toJSON(),outside:0,inside:0,top:0,left:0}
     if(!c)return result
     const b=c.getBoundingClientRect(),img=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     result.mouse=getComputedStyle(c).pointerEvents
     for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      if(img[(y*c.width+x)*4+3]<85)continue
      const px=x*b.width/c.width+b.x,py=y*b.height/c.height+b.y
      if(px<0||py<0||px>=innerWidth||py>=innerHeight)continue
      if(Math.abs(px-hand.x-hand.width/2)<.3*hand.width&&Math.abs(py-hand.y-hand.height/2)<.3*hand.height)result.handBlocked++
      if(px<box.x-4)result.left++
      if(py<box.y-4)result.top++
      if(px<box.x-4||py<box.y-4)result.outside++
      if(px>=box.x+Math.max(10,box.width*.10)&&py>=box.y+Math.max(10,box.height*.26)&&px<box.right-Math.max(10,box.width*.10)&&py<box.bottom-10)result.inside++
     }
     return result
    })
    const {box,...metrics}=stats
    console.log(mode,id,action,JSON.stringify(metrics))
    rows.push({mode,id,action,...stats})
    const x=Math.max(0,Math.floor(box.x-box.height*1.07)),y=Math.max(0,Math.floor(box.y-box.height*.52))
    await p.screenshot({path:dir+mode+'-'+id+'-'+action+'.png',...(mode==='desk'?{clip:{x,y,width:width-x,height:height-y}}:{})})
    if(action!=='idle'){
     assert(stats.handBlocked===0&&stats.outside>800&&stats.inside===0&&stats.mouse==='none','Out-of-frame coverage, HUD or pointer problem')
     await p.evaluate(()=>Dingchuan.burst('idle'))
     assert.equal(await p.locator('#dcBreakout').count(),0)
    }
   }
   await p.evaluate(()=>{Dingchuan.burst('attack')})
   await p.waitForSelector('#dcBreakout')
   await p.evaluate(()=>Court.setHeroSkin('default'))
   await p.waitForSelector('#dcBreakout',{state:'detached'})
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 fs.writeFileSync(dir+'report.json',JSON.stringify(rows,null,2))
 console.log(rows.length,'checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
