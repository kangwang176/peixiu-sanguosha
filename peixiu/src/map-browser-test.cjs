// node peixiu/src/map-browser-test.cjs [compact]
// 默认按 reference-cases.json 顺序核对公开路线。compact 保留交接 CSV 的旧版检查。
// 浏览器全程断网，速查图复用单文件实际渲染的格子、人物和奖励图形。
'use strict';
const {enterGame}=require('./browser-test.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const local=f=>path.resolve(__dirname,f);
const read=f=>fs.readFileSync(local(f),'utf8').replace(/^\uFEFF/,'');
const layout=process.argv[2]||'reference';
assert.ok(['reference','compact'].includes(layout),'用法：node peixiu/src/map-browser-test.cjs [compact]');
const legacy=layout==='compact',viewports=[[390,844],[844,390],[1366,768],[1920,1080]];
const output=local('../../reports/'+(legacy?'旧版十六州简图.png':'十六州简图.png'));
const arrow={'♦':'↑','♥':'←','♣':'↓','♠':'→'};
const refs=legacy?read('../../data/peixiu/十六州路线.csv').trim().split(/\r?\n/).slice(1).map(row=>{
 const [name,route,,,steps,draws]=row.split(',');
 assert.equal(route.length,Number(steps));
 return {name,route,draws:Number(draws)}
}):JSON.parse(read('reference-cases.json'));
assert.equal(refs.length,16);assert.equal(new Set(refs.map(r=>r.name)).size,16);
function reward(label){
 const n=Number(label.match(/\d+/)?.[0]);
 assert.ok(n>0,'缺少奖励数量 '+label);
 if(/抽牌|摸/.test(label))return 'draw:'+n;
 if(/回血|回复|恢复/.test(label))return 'heal:'+n;
 const d=label.match(/向([上下左右东西南北])/)?.[1];
 assert.ok(d,'无法识别位移 '+label);
 return 'shift:'+({上:'↑',北:'↑',下:'↓',南:'↓',左:'←',西:'←',右:'→',东:'→'})[d]+n
}
async function inspect(grid,ref){
 const {name}=ref;
 const snap=await grid.evaluate(el=>{
  const tiles=Array.from(el.querySelectorAll('.tile'));
  const cells=tiles.map((tile,i)=>{
   const style=getComputedStyle(tile);
   const city=tile.querySelector('.cityname')?.textContent.trim();
   const type=['draw','heal','shift'].find(t=>tile.classList.contains(t));
   const label=tile.querySelector('.reward .shifticon')?.textContent.trim()||'';
   const dir=({'向上':'↑','向下':'↓','向左':'←','向右':'→'})[label]||label;
   const n=tile.querySelector('.reward i')?.textContent.trim();
   return {pos:i+1,number:tile.dataset.pos,rock:tile.classList.contains('rock'),here:tile.classList.contains('here'),
    visible:style.visibility==='visible'&&style.display!=='none'&&Number(style.opacity)>0&&tile.clientWidth>0&&tile.clientHeight>0,
    town:tile.classList.contains('town'),city,effect:type+':'+dir+n}
  });
  const copy=el.cloneNode(true);
  copy.querySelectorAll('.tile').forEach((t,i)=>{
   if(cells[i].rock)return;
   const id=document.createElement('span');id.className='atlas-cell-index';id.textContent=String(i+1);
   t.appendChild(id)
  });
  return {cells,markup:copy.outerHTML}
 });
 const {cells,markup}=snap;
 assert.equal(cells.length,25,name+' 格数');
 if(!legacy||cells.some(c=>c.number!==undefined)){
  for(const c of cells)assert.equal(c.number,String(c.pos),name+' 格号 '+c.pos)
 }
 const visible=cells.filter(c=>c.visible).map(c=>c.pos);
 assert.deepEqual(visible,cells.filter(c=>!c.rock).map(c=>c.pos),name+' 亮格显示');
 const here=cells.filter(c=>c.here).map(c=>c.pos),towns=cells.filter(c=>c.town);
 assert.equal(here.length,1);assert.ok(visible.includes(here[0]));
 assert.equal(towns.length,4,name+' 城市数');
 const draws=towns.reduce((n,c)=>n+(c.effect.startsWith('draw:')?Number(c.effect.slice(5)):0),0);
 if(legacy){
  assert.ok(visible.length>=11&&visible.length<=14);
  assert.equal(draws,ref.draws,name+' 城市摸牌总数')
 }else{
  assert.deepEqual(visible,ref.moves.slice().sort((a,b)=>a-b),name+' 可走格号');
  assert.equal(here[0],ref.start,name+' 起点');
  const expected=ref.cells.map(([pos,city,label])=>[pos,city,reward(label)]).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(towns.map(c=>[c.pos,c.city,c.effect]),expected,name+' 城市格号、名称或奖励')
 }
 return {markup,towns,draws,count:visible.length,start:here[0]}
}
async function checkViewport(page,grid,name,width,height){
 await page.setViewportSize({width,height});
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const hidden=await grid.locator('.town').evaluateAll(list=>list.filter(t=>{
  const r=t.getBoundingClientRect(),center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return !t.contains(center)||r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight;
 }).map(x=>x.title));
 assert.deepEqual(hidden,[],name+' '+width+'×'+height+' 城市遮挡 '+JSON.stringify(hidden))
}
function panel(ref,snap){
 const move=Array.from(ref.route,s=>'<span class="'+('♦♥'.includes(s)?'ruby':'')+'">'+s+arrow[s]+'</span>').join(' ');
 return '<section class="compact"><div class="legend"><b>'+ref.name+'</b><span>起点 '+snap.start+'　'+snap.count+' 格　'+ref.route.length+' 步　摸 '+snap.draws+' 张</span></div>'+
  '<div class="plot">'+snap.markup+'</div><div class="route">'+move+'</div></section>'
}
const sheetCss=`
 html,body{height:auto;background:#30211b;color:#422817}
 body{padding:26px 32px}
 .mast{display:flex;align-items:center;justify-content:space-between;padding:0 8px 18px;color:#ebd4a0}
 .mast b{font:700 40px var(--song);letter-spacing:4px}
 .mast span{font:600 22px var(--song)}
 .mast small{font-size:17px;color:#f0dfbc}
 .overview{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px}
 .overview section{background:radial-gradient(ellipse at top,#fff4d6,#ecd0a1);border:3px double #ab773f;padding:12px 16px 10px;border-radius:5px}
 .legend{display:flex;justify-content:space-between;align-items:center}
 .legend b{color:#8b2716;font:700 28px var(--song);letter-spacing:.1em}
 .legend span{font-size:16px;color:#704721}
 .plot{height:275px;margin:11px auto 10px;width:100%}
 .plot .grid{translate:none;transform:none}
 .plot .tile:not(.rock){padding-top:10px}
 .plot .tile.town{font:700 18px var(--song);gap:4px}
 .plot .tile.town .cityname{font:inherit}
 .plot .tile.town .reward{height:27px}
 .plot .reward{gap:3px}
 .plot .reward i{position:static;width:15px;font-size:13px}
 .plot .reward svg{max-width:26px}
 .plot .tile .reward,.plot .tile .cityname,.plot .tile .piece,.plot .tile .pinpoint{transform:none}
 .plot .shifticon{font-size:17px;white-space:nowrap}
 .plot .tile.here .piece{height:70%;animation:none}
 .plot .atlas-cell-index{position:absolute;top:1px;left:4px;font:600 13px/1 Georgia,serif;color:#815530}
 .plot .here .atlas-cell-index{color:#124834}
 .route{text-align:center;font:700 23px/30px Georgia,"Microsoft YaHei",serif;color:#1f2430;word-spacing:3px;white-space:nowrap}
 .route .ruby{color:#ad201a}
 footer{color:#e8cfa1;text-align:center;letter-spacing:.08em;font-size:18px;padding-top:17px}
`;
async function renderSheet(ctx,css,diagrams){
 const page=await ctx.newPage();
 await page.setViewportSize({width:1820,height:1820});
 const title=legacy?'旧版十六州简图':'十六州路线速查';
 const foot=legacy?'旧版简图　·　按交接资料中的十六州路线核对':'起点与走法对照 peixiu.hmty.top　·　摸牌数仅统计城市奖励';
 await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+css+sheetCss+'</style>'+
  '<body><div class="mast"><b>'+title+'</b><span>♦ 北 ↑　 ♥ 西 ←　 ♣ 南 ↓　 ♠ 东 →</span>'+
  '<small>左上为格号　·　扇形摸牌　勾玉回复　方向表示位移</small></div>'+
  '<div class="overview">'+diagrams.join('')+'</div><footer>'+foot+'</footer></body></html>');
 await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.locator('.plot .town:visible').count(),64);
 assert.equal(await page.locator('.plot .here:visible').count(),16);
 const overflow=await page.locator('.route,.legend').evaluateAll(items=>items.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText));
 assert.deepEqual(overflow,[],'速查图文字超宽');
 await page.locator('body').screenshot({path:output,animations:'disabled'})
}
async function main(){
 const url=pathToFileURL(local('../peixiu-offline.html')).href;
 const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
 const b=await chromium.launch({channel,headless:true});
 try{
  const ctx=await b.newContext({offline:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1366,height:768}});
  const errors=[],diagrams=[];
  ctx.on('request',req=>{if(!/^(file:|blob:|data:)/.test(req.url()))errors.push(req.url())});
  ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
  const p=await ctx.newPage();p.setDefaultTimeout(6500);
  const click=c=>p.locator('button[data-c="'+c+'"]:visible').first().click();
  for(const ref of refs){
   const {name,route}=ref;
   assert.match(route,/^[♦♣♥♠]+$/);
   await p.goto('about:blank');
   await p.goto(url+'#map='+encodeURIComponent(name)+'&demo=1&seed=2524&layout='+layout);
   await enterGame(p);
   await p.waitForFunction(n=>document.querySelector('.compact .chop')?.textContent===n&&!CardArt.busy(),name);
   assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('layout'),layout,name+' 地图版本');
   const grid=p.locator('.compact .grid'),snap=await inspect(grid,ref);
   for(const [width,height] of viewports)await checkViewport(p,grid,name,width,height);
   for(const {pos,city,effect} of snap.towns){
    await grid.locator('.tile').nth(pos-1).click();
    assert.equal(await p.locator('#popupTitle').textContent(),city,name+' 第 '+pos+' 格弹窗');
    const description=await p.locator('#sheet p').first().innerText();
    assert.equal(Number(description.match(/第\s*(\d+)\s*格/)?.[1]),pos,name+' '+city+' 弹窗格号');
    const visibleSkill=await p.locator('#sheet p').nth(1).innerText();
    assert(visibleSkill.trim()&&!visibleSkill.includes('undefined'),name+' '+city+' 缺少城技说明');
    assert.equal(reward(description.replace(/^.*?经过时/,'')),effect,name+' '+city+' 弹窗与图示奖励');
    await p.locator('#sheet [data-c=close]').first().click();
   }
   await click('hint');
   const hint=await p.locator('.hintpanel').innerText();
   assert.equal(hint.replace(/[^♦♣♥♠]/g,''),route,name+' 起点提示');
   await click('hint');assert.equal(await p.locator('.hintpanel').count(),0);
   if(!legacy){
    const before=await p.evaluate(()=>JSON.stringify(g));
    const blank=grid.locator('[data-c="study-at"]').first(),pos=await blank.getAttribute('data-pos');
    await blank.click();
    assert.equal(await p.locator('.study-cell.current').getAttribute('data-pos'),pos);
    await p.locator('#sheet [data-c=close]').first().click();
    await grid.locator('.town').first().click();
    await p.locator('#sheet [data-c=study-at]').click();
    assert.equal(await p.locator('.study-cell.current').getAttribute('data-pos'),String(snap.towns[0].pos));
    const result=await p.evaluate(taps=>taps.map(([pos])=>{
     document.querySelector('[data-c=study-reset]').click();
     document.querySelector('.study-cell[data-pos="'+pos+'"]').click();
     const s=document.querySelector('.study-moves').textContent;
     return s.includes('无法')?'':s.replace(/[^♦♥♣♠]/g,'').replace(/[♦♥♣♠]/g,c=>({'♦':'U','♥':'L','♣':'D','♠':'R'}[c]))||'无提示'
    }),ref.taps);
    assert.deepEqual(result,ref.taps.map(t=>t[1]),name+' 逐格推演与无解提示');
    await p.locator('#sheet [data-c=close]').first().click();
    assert.equal(await p.evaluate(()=>JSON.stringify(g)),before,'推演不应改动牌局')
   }
   diagrams.push(panel(ref,snap))
  }
  assert.equal(diagrams.length,16);
  assert.deepEqual(errors,[]);
  await renderSheet(ctx,await p.locator('#game-style').textContent(),diagrams);
  if(!legacy)console.log('PASS 空格及城市推演入口、193 个起点的逐格走法和无解提示，试算不影响对局。');
  assert.deepEqual(errors,[]);
  console.log('PASS '+channel+' '+b.version()+' '+layout+' 断网核对 16 州亮格、起点、64 个城市及奖励弹窗、16 条提示，4 个视口共 256 个城市中心无遮挡。');
  console.log(output)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
