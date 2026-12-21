const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),uri=f=>'data:image/'+(f.endsWith('.webp')?'webp':f.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(path.join(__dirname,f)).toString('base64');
require('./compile-pack.cjs').generate();
const {core,tags}=require("./pack-rigs.cjs").bundle();
const textures={ccHomeStill:'canglong-cover.jpg',ccPose:'canglong-pose.jpg',dcHomeStill:'dingchuan-cover.jpg',dcPose:'dingchuan-pose.jpg',dcStill:'dingchuan.jpg',scene:'desk2.jpg',portraits:'pairArt.jpg',atlasink:'landArt.jpg',zhouArt:'zhou-map.webp',pawn:'peixiu-pawn.png',peixiuXingyu:'peixiu-skin-xingyu.jpg',olPortraitOnly:'ol-portrait-only.png',olLeftCol:'ol-left-col.png',olRightCap:'ol-right-cap.png',olWeiFlag:'ol-wei-flag.png',olJinFlag:'ol-jin-flag.png',olQunBadge:'ol-qun-badge.png',ink0:'ink/classic0.png',ink1:'ink/classic1.png',ink2:'ink/classic2.png',ink3:'ink/classic3.png','basic-sheet':'ink/sheet0.png'};
for(const k of Object.keys(textures))if(fs.existsSync(path.join(__dirname,'skin-data',k+'.webp')))textures[k]='skin-data/'+k+'.webp';
const css=':root{'+Object.entries(textures).map(([key,file])=>'--'+key+':url('+uri(file)+')').join(';')+';--ccStill:var(--ccHomeStill)}\n'+read('theme.css')+'\n'+read('table.css')+'\n'+read('catalog.css')+'\n'+read('card-art.css')+'\n'+read('cards.css')+'\n'+read('planner.css')+'\n'+read('polish.css')+'\n'+read('court.css')+'\n'+read('seals.css')+'\n'+read('journey-fx.css')+'\n'+read('vip.css')+'\n'+read('hand-choice.css')+'\n'+read('card-flow.css')+'\n'+read('landscape.css')+'\n'+read('zhou-map.css')+'\n'+read('dingchuan.css');
// Refuse a release when a faction texture is referenced by the UI but not bundled.
for(const [,key] of css.matchAll(/var\(--(ol[A-Z]\w*)\)/g)){
 if(!textures[key]||!css.includes('--'+key+':url(data:image/png;base64,'))throw Error('Missing portrait texture: '+key);
}
const jsList=['terrain.js','compact.js','reference.js','junzheng.js','duel.js','skin-catalog.js','custom-art.js','card-zip.js','card-art.js','catalog.js','session.js','ui.js','screen.js','planner.js','resonance.js','seals.js','zhou-map.js','journey-fx.js','controls.js','dingchuan.js','live-skin.js','court.js','hand-choice.js','card-flow.js'];
const rigDir=path.join(__dirname,'wide-rig');
let wideRigJson='null';
if(fs.existsSync(path.join(rigDir,'layers_meta.json'))){
 const meta=JSON.parse(fs.readFileSync(path.join(rigDir,'layers_meta.json'),'utf8'));
 const assets={bg:uri('skin-data/xy-bg.webp')};
 for(const k of Object.keys(meta)){
  assets[k]=uri('skin-data/xy-'+k+'.webp');
 }
 wideRigJson=JSON.stringify({meta,assets});
}
const src=jsList.map(f=>{
 let s=read(f).replace(/\r\n/g,'\n');
 if(f==='dingchuan.js')s=core+'\n;\n'+s;
 if(f==='live-skin.js')s=s.replace('/*WIDE_RIG_START*/null/*WIDE_RIG_END*/',()=>wideRigJson);
 return s;
}).join('\n');
if(/<\/script[ >]/i.test(src)) throw Error('Unexpected script close');
new Function(src);
const deck=require('node:vm').runInNewContext(read('junzheng.js')+'\n;Junzheng');
const rows=deck.cards.map(c=>[c.id+1,c.pack,{U:'方块',L:'红桃',R:'黑桃',D:'梅花'}[c.s],c.r,c.t,c.kind]);
fs.writeFileSync(path.join(__dirname,'..','Junzheng-160.csv'),'\uFEFF序号,牌包,花色,点数,牌名,类型\r\n'+rows.map(r=>r.join(',')).join('\r\n')+'\r\n');
const icon=uri('peixiu-icon.png');
const page=read('frame.html').replace('/*SKIN_MEDIA*/',()=>tags).replaceAll('/*ICON*/',()=>icon).replace('/*STYLE*/',()=>css).replace('/*CORE*/',()=>src).replace(/\r\n/g,'\n');
const output=path.resolve(process.argv[2]||path.join(__dirname,'../..','peixiu-dingchuan-beta.html'));
fs.writeFileSync(output,page);console.log(output,fs.statSync(output).size);
if(!process.argv[2]){
 const js=read('skin-catalog.js')+'\n;\n'+core;
 const viewer=read('rig-viewer.html').replace('/*RIG_TAGS*/',()=>tags).replace('/*RIG_SCRIPT*/',()=>js).replace(/\r\n/g,'\n');
 const target=path.join(path.dirname(output),'peixiu-realtime.html');
 fs.writeFileSync(target,viewer);console.log(target,fs.statSync(target).size);
}
