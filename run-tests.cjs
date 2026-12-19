// node run-tests.cjs [--browser | --browser-only]。按交接验收顺序执行，失败即停。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
assert(Number(process.versions.node.split('.')[0])>=22,'需要 Node.js 22 或更新版本');
process.chdir(__dirname);
const html='peixiu/peixiu-offline.html';
const steps=[
 'verify.cjs','peixiu/src/build.cjs','verify.cjs','peixiu/src/deck-test.cjs',
 'peixiu/src/terrain-test.cjs','peixiu/src/compact-test.cjs','peixiu/src/reference-test.cjs','peixiu/src/card-zip-test.cjs','peixiu/src/junzheng-test.cjs',
 'peixiu/src/duel-test.cjs 5000','peixiu/src/duel-test.cjs 5000 compact','peixiu/src/duel-test.cjs 5000 reference','peixiu/src/ui-test.cjs '+html,'peixiu/src/art-test.cjs '+html,
 'peixiu/src/pair-test.cjs','peixiu/src/rules-test.cjs','peixiu/src/session-test.cjs 1000','peixiu/src/session-test.cjs 1000 compact','peixiu/src/session-test.cjs 1000 reference'
];
if(process.argv.includes('--browser-only'))steps.length=0;
if(process.argv.includes('--browser')||process.argv.includes('--browser-only')){
 steps.push(...['browser','card-art','recovery','interaction','presentation','welcome','zhou-map','face','hand-layout','card-frame','crest','soldier','court','reorder','hand-choice','card-flow','landscape'].map(test=>'peixiu/src/'+test+'-test.cjs '+html),
  'peixiu/src/map-browser-test.cjs','peixiu/src/map-browser-test.cjs compact')
}
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const original=fs.readFileSync('reports/交接清单.sha256','utf8').trim().split(/\r?\n/).map(line=>line.split('  '));
const baseline=original.filter(([,name])=>name.startsWith('data/'));
function checkBaseline(){
 assert.equal(baseline.length,8);
 for(const [expected,file] of baseline)assert.equal(hash(file),expected,file+' 相对交接数据有修改');
 const previous=original.find(([,name])=>name===html)[0];
 assert.equal(hash('reports/交接快照.html'),previous);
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
console.log('\nPASS 原始 data/ 下 '+baseline.length+' 个文件及交接快照的 SHA-256 未变。');
const delivered=fs.readFileSync(html,'utf8');
const meta=JSON.parse(fs.readFileSync('peixiu/src/wide-rig/layers_meta.json','utf8'));
const files=Object.keys(meta).map(k=>'peixiu/src/wide-rig/'+k).map(x=>fs.existsSync(x+'.webp')?x+'.webp':x+'.png');
for(const f of [...files,'peixiu/src/wide-rig/peixiu-wide-bg.jpg'])assert(delivered.includes(';base64,'+fs.readFileSync(f).toString('base64')),f);
assert.equal((delivered.match(/data:image\/jpeg;base64,/g)||[]).length,5);
assert.equal((delivered.match(/data:image\/webp;base64,/g)||[]).length,1+files.filter(f=>f.endsWith('.webp')).length);
assert.equal((delivered.match(/data:image\/png;base64,/g)||[]).length,12+files.filter(f=>f.endsWith('.png')).length);
assert(!delivered.includes('AtlasFilm')&&!delivered.includes('data-brush='),'待审皮肤不得进游戏');
for(const image of ['zhou-map.webp','peixiu-skin-xingyu.jpg','ol-portrait-only.png','ol-left-col.png','ol-right-cap.png','ol-wei-flag.png']){
 const bytes=fs.readFileSync('peixiu/src/'+image).toString('base64');
 assert(delivered.includes(';base64,'+bytes),image+' 未嵌入成品');
}
for(const file of ['zhou-map.js','zhou-map.css','hand-choice.js','card-flow.js','hand-choice.css','card-flow.css','landscape.css']){
 const code=fs.readFileSync('peixiu/src/'+file,'utf8').trim();
 assert(code&&delivered.includes(code),file+' 与构建成品不符');
}
assert(!/\b(?:href|src)=["']https?:|url\(["']?https?:/i.test(delivered));
for(const tag of ['STYLE','CORE','ICON'])assert(!delivered.includes('/*'+tag+'*/'));
console.log('PASS 单文件内联 既有场景和武将素材、4 张武将框图、3 张图鉴分格、1 张实战图集、1 张原牌图集、棋子与图标，未引用远程脚本、样式或资源。');
for(const f of [html,'peixiu/Junzheng-160.csv'])console.log(f,fs.statSync(f).size,'bytes',hash(f));
