'use strict';
// Compare the incremental preview with a fresh render for each map and screen.
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'), fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const errors=[],out=[];
  for(const [width,height] of [[1366,768],[390,844],[844,390]]){
   const p=await b.newPage({viewport:{width,height},offline:true,locale:'zh-CN',reducedMotion:'reduce'});
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'peixiu/peixiu-offline.html')).href+'#map=4&demo=0&seed=1351&layout=reference&hp=4');
   await p.click('#startGame');await p.click('#sheet [data-c=start]');
   const report=await p.evaluate(()=>{
    const read=()=>JSON.stringify([
     [...document.querySelectorAll('#atlas [data-pos]')].map(t=>[t.dataset.pos,...[...t.classList].sort()]),
     [...document.querySelectorAll('#atlas .mark')].map(t=>t.className),
     $('atlas').querySelector('.routevec path')?.getAttribute('d'),$('atlas').querySelector('.routevec circle')?.outerHTML,
     $('atlas').querySelector('.handhint')?.textContent,$('atlas').querySelector('.hintpanel')?.textContent,
     $('theirs').classList.contains('targeted'),!!$('theirs').querySelector('.lockon'),
     $('brief').textContent,$('command').textContent,$('journey')?.textContent,
     $('walk').checked,$('walk').disabled,$('foldwalk')?.checked,[...$('cards').querySelectorAll('.sel')].map(c=>c.dataset.i)
    ]);
    let cases=0;
    for(const mode of ['reference','compact','classic'])for(let i=0;i<16;i++){
     g=makeGame({start:i,seed:1500+i,reference:mode==='reference',compact:mode!=='classic'});
     resetUI();hint=i%2===1;folded=i%5===0;plan=i%4!==1;
     const m=D.map(g);
     if(i%3===0)g.trail=[g.pos,...m.tiles.slice(0,3)];
     render();const state=JSON.stringify(g);
     for(const id of [g.hand[0][0].id,g.hand[0].at(-1).id,null]){
      if(id!==null) $('cards').querySelector('[data-i="'+id+'"]').dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));
      else $('cards').dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'}));
      const before=read();
      renderMap();renderSide(1);renderCommand();renderFeed();
      if(read()!==before)throw Error('Hover parity '+mode+' '+i+' '+id);
      cases++
     }
     for(const id of [g.hand[0][0].id,g.hand[0].at(-1).id,null]){
      if(id===null)click('clear');else pickCard(id);
      const snap=()=>[read(),$('mine').classList.contains('targeted'),!!$('mine').querySelector('.lockon'),$('cardtip').className].join('|');
      const before=snap();
      render();
      if(snap()!==before)throw Error('Pick parity '+mode+' '+i+' '+id);
      cases++
     }
     if(state!==JSON.stringify(g))throw Error('State mutation')
    }
    return {cases}
   });
   console.log(width,height,report);out.push({width,height,...report});await p.close()
  }
  assert.deepEqual(errors,[]);fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/preview-matrix.json',JSON.stringify(out,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})