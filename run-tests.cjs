// node run-tests.cjs [--browser | --browser-only]。按交接验收顺序执行，失败即停。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
assert(Number(process.versions.node.split('.')[0])>=22,'需要 Node.js 22 或更新版本');
process.chdir(__dirname);
const html='reports/extended-test.html';
const steps=[
 'verify.cjs','peixiu/src/build.cjs','peixiu/src/build.cjs --extended '+html,'verify.cjs','peixiu/src/deck-test.cjs',
 'peixiu/src/terrain-test.cjs','peixiu/src/compact-test.cjs','peixiu/src/reference-test.cjs','peixiu/src/card-zip-test.cjs','peixiu/src/junzheng-test.cjs',
 'peixiu/src/duel-test.cjs 5000','peixiu/src/duel-test.cjs 5000 compact','peixiu/src/duel-test.cjs 5000 reference','peixiu/src/ui-test.cjs '+html,'peixiu/src/art-test.cjs '+html,
 'peixiu/src/pair-test.cjs','peixiu/src/rules-test.cjs','peixiu/src/session-test.cjs 1000','peixiu/src/session-test.cjs 1000 compact','peixiu/src/session-test.cjs 1000 reference'
];
if(process.argv.includes('--browser-only'))steps.splice(0,steps.length,'peixiu/src/build.cjs --extended '+html);
if(process.argv.includes('--browser')||process.argv.includes('--browser-only')){
 steps.push('peixiu/src/webp-export-test.cjs',...['browser','card-art','monthly','recovery','interaction','presentation','welcome','unroll','zhou-map','face','hand-layout','card-frame','crest','soldier','court','reorder','hand-choice','card-flow','landscape'].map(test=>'peixiu/src/'+test+'-test.cjs '+html),
  'peixiu/src/map-browser-test.cjs','peixiu/src/map-browser-test.cjs compact',
  'tests/preview-perf.cjs '+html,'peixiu/src/equipment-test.cjs '+html,'tests/cycle.cjs '+html,'tests/cycle-seed.cjs index.html','tests/pace.cjs '+html,'tests/tray-layout.cjs '+html,
  'tests/discards.cjs '+html,'tests/judgment.cjs '+html,'tests/upgrade.cjs peixiu/peixiu-lite.html '+html+' peixiu/peixiu-dingchuan-beta.html')
}
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
// Git checkouts carry the data hashes. A local handoff also has an archived HTML snapshot.
fs.mkdirSync('reports',{recursive:true});
const archive=fs.existsSync('reports/交接清单.sha256');
const original=fs.readFileSync(archive?'reports/交接清单.sha256':'peixiu/src/data-baseline.sha256','utf8').trim().split(/\r?\n/).map(line=>line.split('  '));
const baseline=original.filter(([,name])=>name.startsWith('data/'));
function checkBaseline(){
 assert.equal(baseline.length,8);
 for(const [expected,file] of baseline){
  // Restore only line endings changed by the checkout, in memory.
  const eol=file.endsWith('.csv')||file.startsWith('data/peixiu/')?'\r\n':'\n';
  const content=fs.readFileSync(file,'utf8').replace(/\r?\n/g,eol);
  assert.equal(createHash('sha256').update(content).digest('hex'),expected,file+' 相对交接数据有修改');
 }
 if(archive){
  const previous=original.find(([,name])=>name==='peixiu/peixiu-offline.html')[0];
  assert.equal(hash('reports/交接快照.html'),previous);
 }
}
console.log(new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}),'北京时间',process.platform,process.arch,process.version);
checkBaseline();
for(const step of steps){
 console.log('\nnode '+step);
 const run=spawnSync(process.execPath,step.split(' '),{stdio:'inherit',windowsHide:true});
 if(run.error)throw run.error;
 if(run.status!==0)process.exit(run.status||1);
}
checkBaseline();
console.log('\nPASS 原始 data/ 下 '+baseline.length+' 个文件的 SHA-256 未变。'+(archive?'已核对交接快照。':'Git 副本不含历史快照。'));
for(const target of [html,'peixiu/peixiu-offline.html','peixiu/peixiu-dingchuan-beta.html']){
const delivered=fs.readFileSync(target,'utf8');
const meta=JSON.parse(fs.readFileSync('peixiu/src/wide-rig/layers_meta.json','utf8'));
const files=[...Object.keys(meta).map(k=>'xy-'+k),'xy-bg','scene','portraits','atlasink','peixiuXingyu','ink0','ink1','ink2','ink3','basic-sheet',
 'bzHomeStill','bzPose'];
for(const k of files)assert(delivered.includes(';base64,'+fs.readFileSync('peixiu/src/skin-data/'+k+'.webp').toString('base64')),k);
assert.deepEqual([...delivered.matchAll(/<script type="application\/octet-stream" id="(\w+)">/g)].map(m=>m[1]),['bzRig']);
assert(!/一笔定川|笔引苍龙|CCActor\(|CCWater\(|DCModel\(|--(?:cc|dc)(HomeStill|Pose|Still)\b/.test(delivered),'历史限定皮资源混入成品');
const bzDir='peixiu/src/rig-bz/art';
const bzPack=delivered.match(/id="bzRig">([^<]+)</)?.[1];
assert(bzPack,'步丈山河资源包缺失');
for(const file of fs.readdirSync(bzDir).filter(f=>f.endsWith('.webp'))){
 assert(bzPack.includes(fs.readFileSync(path.join(bzDir,file)).toString('base64')),file+' 未打包到步丈山河');
}
assert.equal((delivered.match(/data:image\/jpeg;base64,/g)||[]).length,0);
assert.equal((delivered.match(/data:image\/webp;base64,/g)||[]).length,files.length+1);
assert.equal((delivered.match(/data:image\/png;base64,/g)||[]).length,9);
assert(!delivered.includes('AtlasFilm')&&!delivered.includes('data-brush='),'待审皮肤不得进游戏');
for(const image of ['zhou-map.webp','ol-jin-flag.png','ol-qun-badge.png','ol-portrait-only.png','ol-left-col.png','ol-right-cap.png','ol-wei-flag.png']){
 const bytes=fs.readFileSync('peixiu/src/'+image).toString('base64');
 assert(delivered.includes(';base64,'+bytes),image+' 未嵌入成品');
}
for(const name of ['monthly-face','monthly-back']){
 const svg=fs.readFileSync('peixiu/src/ink/'+name+'.svg','utf8').replace(/\r\n/g,'\n');
 assert(delivered.includes('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')),name+' 嵌入内容不一致');
}
const components=['zhou-map.js','zhou-map.css','judgment.js','judgment.css','hand-choice.js','card-flow.js','hand-choice.css','card-flow.css','landscape.css'];
for(const file of components){
 const code=fs.readFileSync('peixiu/src/'+file,'utf8').replace(/\r\n/g,'\n').trim();
 assert(code&&delivered.includes(code),file+' 与构建成品不符');
}
assert(!/\b(?:href|src)=["']https?:|url\(["']?https?:/i.test(delivered));
for(const tag of ['STYLE','CORE','ICON'])assert(!delivered.includes('/*'+tag+'*/'));
}
console.log('PASS 单文件内联 既有场景和武将素材、6 张武将框图、3 张图鉴分格、1 张实战图集、1 张原牌图集、棋子与图标，未引用远程脚本、样式或资源。');
for(const f of ['peixiu/peixiu-offline.html',html,'peixiu/Junzheng-160.csv'])console.log(f,fs.statSync(f).size,'bytes',hash(f));
