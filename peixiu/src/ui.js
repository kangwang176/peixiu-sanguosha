'use strict';
const $=id=>document.getElementById(id),sheet=$('sheet'),D=Duel,{dir,suit,arrow,info,talents}=D;
let g=D.create({compact:!!Terrain.compact,reference:!!Terrain.reference}),selected=[],plan=true,walkAsk=typeof document!=='undefined'&&typeof document.createElement==='function'&&typeof requestAnimationFrame==='function',convert=false,sound=false,hint=false,sortMode='suit',aiSpeed='normal',hoverId=null,freshIds=new Set(),timer=null,audioCx=null,notice=null,foeShowTimer=null;
const hasDom=typeof document!=='undefined'&&typeof document.createElement==='function'&&typeof requestAnimationFrame==='function';
const glyph=(d,body='')=>`<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/>${body}</svg>`;
const backs=glyph('M7 7h12v14H7zM4 17l-2-13 12-2 .5 2M10 14l3-3 3 3-3 3z');
const eqIcon=[
 '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M16.2 3.2c-1.8.4-3.7 1.5-5.3 3.1L6.6 10.6l2.8 2.8 4.3-4.3c1.6-1.6 2.7-3.5 3.1-5.3l-.6-.6z" fill="currentColor" opacity=".88"/><path d="M5.2 9.8l5 5M3.5 16.5l3.6-3.6M2.8 14.8l2.4 2.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.4L16.4 4.8v4.7c0 3.7-2.6 6.4-6.4 7.8-3.8-1.4-6.4-4.1-6.4-7.8V4.8L10 2.4z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 4.8v10.2M6.2 8.2h7.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
 '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5.2 16.4c.5-2.6 1.2-4.8 1.2-6.8 0-1.9.7-3.6 2.2-4.8L9.8 3l1.3 1.4c1.7.3 3.2 1.4 4.4 3.4l.7 1.3-1.4 1.3c-.7.4-1.5.2-2.2-.3l-.8-.6c-.2 1.2.4 2.6 1.3 4.1l.8 2.8H5.2z"/><circle cx="11.6" cy="6.6" r=".8" fill="#1a140d" opacity=".45"/></svg>',
 '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M4.2 16.4c1-2.5 2-4.6 2.2-6.6.2-1.8 1.2-3.4 2.9-4.5L11.2 3l.8 1.7c1.8.1 3.4 1 4.8 2.6l.8 1.1-1.3 1.5c-.8.5-1.7.4-2.5 0l-.8-.5c-.4 1.3.1 2.7 1 4.2l.8 2.8H4.2z"/><path d="M2 7.5h3.2M1.5 10.5h2.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
 '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 14.5L4.5 6.5 8 10l2-5.5L12 10l3.5-3.5 1.5 8H3z" fill="currentColor" opacity=".88" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M4 16.5h12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="10" cy="4" r="1.2" fill="currentColor"/></svg>'
];
const skIcon={
 lock:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7.2" width="9" height="6.3" rx="1.2"/><path d="M5.5 7.2V5.3a2.5 2.5 0 0 1 5 0v1.9"/><circle cx="8" cy="10.3" r=".9" fill="currentColor" stroke="none"/></svg>',
 map:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.2L6 2.8l4 1.4 3.5-1.4v9L10 13.2 6 11.8l-3.5 1.4zM6 2.8v9M10 4.2v9"/></svg>',
 seal:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2l1.8 3.6 4 .6-2.9 2.8.7 4L8 11.3l-3.6 1.9.7-4-2.9-2.8 4-.6z"/></svg>',
 swap:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.6 6.2A4.8 4.8 0 0 0 4.2 4.8M3.4 9.8a4.8 4.8 0 0 0 8.4 1.4"/><path d="M12.8 3.4v2.9H9.9M3.2 12.6V9.7h2.9"/></svg>'
};
const hpTone=(hp,max=4)=>hp*4<=max?'red':hp*2<=max?'orange':'green';
const lifePal={green:['url(#gemGreen)','#102b12','#b9ff8a','#f8ffe8','#185722'],orange:['url(#gemOrange)','#421c05','#ffd982','#fff8e0','#7d3408'],red:['url(#gemRed)','#3d0806','#ff9482','#ffece8','#6b0c0a'],out:['url(#gemOut)','#0a0b0d','#5c626b','#8f96a0','#141618']};
const life=(gone,tone='green')=>{const [a,b,c,d,e]=gone?lifePal.out:(lifePal[tone]||lifePal.green);return `<svg class="life ${gone?'out':tone}" viewBox="0 0 26 26" aria-hidden="true"><path d="M3 21C12 20 14 16 12 13C4 17 1 11 4 6C8 -1 22 1 23 11C24 20 13 26 3 21Z" fill="${a}" stroke="${gone?'#5e5340':b}" stroke-width="1.35"/><path d="M5 10C4.2 4.5 14.5 1.6 19.6 7C14 5.4 13.8 12.6 8.2 12.7C6.2 12.7 5.2 11.7 5 10Z" fill="${c}" opacity="${gone?.28:.72}"/><ellipse cx="9.8" cy="6.8" rx="3.4" ry="1.8" transform="rotate(-30 9.8 6.8)" fill="${d}" opacity="${gone?.22:.92}"/><circle cx="15.4" cy="9.2" r="1.05" fill="${d}" opacity="${gone?0:.68}"/><path d="M21.2 12Q19.2 21.2 7.8 21.2Q18 18.2 21.2 12Z" fill="${e}" opacity="${gone?.4:.88}"/></svg>`};
const hill=`<svg viewBox="0 0 76 52" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.4" aria-hidden="true"><path d="M3 43Q16 33 21 20L28 27 42 6 52 26 57 21 72 42Q42 37 3 43" fill="#6d766f2e"/><path d="M42 7L39 19 32 27 37 25 26 39M21 22L17 34 12 37M44 16L48 30 51 33M57 23L54 33 52 38M14 46L43 44M47 46l16 1M28 26L18 40"/></svg>`;
const btn=(cmd,label,cls='',disabled=false,attr='')=>`<button class="btn ${cls}" data-c="${cmd}" ${disabled?'disabled':''} ${attr}>${label}</button>`;
const sts=s=>`<span class="suit ${'UL'.includes(s)?'red':''}">${suit[s]}</span>`;
const peixiuOfficial={
 title:'地载十六州',
 mao:'锁定技，回合开始时，或你绘制了一幅“地图”的所有城市，你将手牌中的花色补至4，并展开一幅“地图”。回合结束时，你获得一个本回合已展开的“地图”技能，直到你下回合结束。',
 jin:'当你于回合内使用♠/♥/♣/♦牌后，你可以绘制东/西/南/北方位的所有“地图”。你绘制一处城市后，执行对应城市的效果。',
 cai:'出牌阶段每幅地图限一次，你可以弃置任意张牌，然后从牌堆或弃牌堆中随机获得等量张其余花色的牌。',
 lines:[
  ['茂著','登东堂综文宣艺，忝作儒林之丈。 / 身负可育之材，当以栋梁处之。'],
  ['尽览','绘湖海于一苇，览山河于一叶。 / 堪舆之经纬，国家之方圆。'],
  ['采风','世皆吾师，当道法自然。 / 言天下之事，形四方之风，吾道不穷。'],
  ['阵亡','此酒微寒，不妨入腹...']
 ]
};
const fmtSkill=s=>esc(s).replace(/♠\/♥\/♣\/♦/g,`${sts('R')}/${sts('L')}/${sts('D')}/${sts('U')}`);
const shiftWord={U:'向上',D:'向下',L:'向左',R:'向右'};
const phaseName={pair:'丈八蛇矛',play:'出牌阶段',jinlan:'尽览询问',exchange:'采风换牌',discard:'弃牌阶段',choice:'回合结束',stargaze:'琅琊 · 观星',mianzhu:'绵竹 · 回合结束',skillpick:'技能发动',ai:'士兵行动',answer:'等待响应',rescue:'濒死求救',end:'对局结束',target:'选择区域牌',harvest:'五谷丰登',fire:'火攻弃牌',show:'展示手牌',counter:'无懈响应',borrow:'借刀杀人',axe:'贯石斧',ice:'寒冰剑',icepick:'寒冰剑 · 弃牌',fan:'朱雀羽扇',qilin:'麒麟弓',zangke:'牂牁',handan:'邯郸'};
const ownCards=()=>(g.phase==='exchange'||g.phase==='axe'||(g.phase==='zangke'&&g.pending?.step==='own')||(g.phase==='skillpick'&&g.pending?.mode==='cards'&&g.pending.allowEquip))?[...g.hand[0],...Object.values(g.equip[0])]:g.hand[0];
const selectedCards=()=>ownCards().filter(c=>selected.includes(c.id));
const first=()=>selectedCards()[0];
const previewCard=()=>{
 const f=first();if(f)return f;
 if(hoverId===null||g.phase!=='play')return null;
 const hc=g.hand[0].find(c=>c.id===hoverId);
 return hc&&!D.reason(g,hc,convert)?hc:null;
};
const outstanding=()=>Math.max(0,g.hand[0].length-D.handLimit(g,0));
const actText=k=>talents[k][1]||'持续生效';
const isAttack=D.attack;
const soldierTurn=()=>g.turn===1&&g.phase!=='end';
const mayWalk=()=>!g.turn&&(['play','counter','rescue'].includes(g.phase)||g.phase==='answer'&&g.pending.need==='闪'&&D.isSha(g.pending.t));
const reveal=()=>g.phase==='jinlan'||mayWalk()&&previewCard()&&plan&&!D.reason(g,previewCard(),convert);
const predicted=()=>g.phase==='jinlan'?Terrain.step(D.map(g),g.pos,g.mask,g.pending.s):(reveal()?Terrain.step(D.map(g),g.pos,g.mask,previewCard().s):null);
const scriptKey='dc-beta-peixiu-table-fk160-v4';
const previousKey=scriptKey+'-previous',rejectedKey=scriptKey+'-unreadable';
let verifiedRaw=null,protectOriginal=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function toast(s){
 clearTimeout(notice);$('toast').textContent=s;$('toast').className='show';notice=setTimeout(()=>$('toast').className='',2150)
}

function worldRoot(){return hasDom?(document.querySelector('.world')||document.body):null}

/* ===== 实时战斗特效：飞牌轨迹、目标指示线、伤害飘字、受击震动 ===== */
function getCenter(el){
 if(!hasDom||!el?.getBoundingClientRect)return null;
 const r=el.getBoundingClientRect();
 if(!r.width&&!r.height)return null;
 return {x:r.left+r.width/2,y:r.top+r.height/2,r};
}
function renderBeamPreview(){
 if(!hasDom)return;
 const svg=$('beamlayer'),arena=$('tabletop');
 if(!svg||!arena?.getBoundingClientRect)return;
 const pc=previewCard(),t=convert?'杀':pc?.t;
 const hitFoe=(g.phase==='play'&&t&&!D.reason(g,pc,convert)&&(isAttack(t)||['五谷丰登','桃园结义'].includes(t)))||(g.phase==='pair'&&g.pairFrom!=='answer');
 svg.querySelectorAll('.beam-preview').forEach(n=>n.remove());
 if(!hitFoe)return;
 const ar=arena.getBoundingClientRect();
 const srcEl=(pc?$('cards')?.querySelector(`[data-i="${pc.id}"]`):null)||$('cards')?.querySelector('.card.sel')||$('mine');
 const dstEl=$('theirs');
 const a=getCenter(srcEl),b=getCenter(dstEl);
 if(!a||!b)return;
 const p1=toArenaPt(a.x,a.y,ar),p2=toArenaPt(b.x,b.y,ar);
 const ah=isAutoLand()?ar.width:ar.height;
 const x1=p1.x,y1=Math.min(ah-8,p1.y),x2=p2.x,y2=p2.y;
 const cx=(x1+x2)/2+(x1<x2?42:-42),cy=(y1+y2)/2-24;
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');
 p.setAttribute('class','beam-preview');
 p.setAttribute('d',`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`);
 svg.appendChild(p);
}
function fireBeam(fromP,toP,color='#ff4829'){
 if(!hasDom)return;
 const svg=$('beamlayer'),arena=$('tabletop');
 if(!svg||!arena?.getBoundingClientRect)return;
 const ar=arena.getBoundingClientRect();
 const a=getCenter($(fromP?'theirs':'mine')),b=getCenter($(toP?'theirs':'mine'));
 if(!a||!b)return;
 const p1=toArenaPt(a.x,a.y,ar),p2=toArenaPt(b.x,b.y,ar);
 const ah=isAutoLand()?ar.width:ar.height;
 const x1=p1.x,y1=Math.max(10,Math.min(ah-10,p1.y));
 const x2=p2.x,y2=Math.max(10,Math.min(ah-10,p2.y));
 const cx=(x1+x2)/2+(fromP?-64:64),cy=(y1+y2)/2;
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');
 p.setAttribute('class','beam-path');
 p.setAttribute('d',`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`);
 p.setAttribute('stroke',color);p.setAttribute('stroke-width','4');
 const len=Math.hypot(x2-x1,y2-y1)*1.3;
 p.style.setProperty('--len',String(Math.round(len)));
 p.setAttribute('stroke-dasharray',String(Math.round(len)));
 svg.appendChild(p);
 setTimeout(()=>p.remove(),620);
}
function spawnFloat(el,text,cls='dmg'){
 const host=worldRoot();if(!host?.appendChild)return;
 const c=getCenter(el);if(!c)return;
 const pt=toWorldPt(c.x,c.y);
 const n=document.createElement('div');
 n.className='fx-float '+cls;n.textContent=text;
 n.style.left=pt.x+'px';n.style.top=pt.y+'px';
 host.appendChild(n);
 setTimeout(()=>n.remove(),1100);
}
function showBanner(text,tone=''){
 if(!hasDom)return;
 const host=$('tabletop');if(!host?.appendChild)return;
 host.querySelectorAll('.fx-banner').forEach(n=>n.remove());
 const b=document.createElement('div');
 b.className='fx-banner'+(tone?' '+tone:'');
 b.textContent=text;
 host.appendChild(b);
 setTimeout(()=>b.remove(),980);
}
// 路线上只保留轨迹和落印，本次拿到的多项奖励在边栏同时显示。
function showRouteRewards(before){
 if(!hasDom||before.m!==g.m)return;
 const rewards=D.map(g).cities.filter((c,i)=>(g.mask&~before.mask)&(1<<i))
  .sort((a,b)=>g.trail.indexOf(a.pos)-g.trail.indexOf(b.pos));
 if(!rewards.length)return;
 const note=document.createElement('div');
 note.id='routeRewards';note.setAttribute('role','status');
 for(const c of rewards){
  const line=document.createElement('span');
  const gain=c.type==='draw'?'摸 '+c.n+' 张':c.type==='heal'?'休整':shiftWord[c.dir]+c.n+' 格';
  line.textContent=c.name+' · '+gain;
  note.appendChild(line)
 }
 $('tabletop').appendChild(note);
 setTimeout(()=>note.remove(),rewards.length===1?1150:1650)
}
const provinceSet=new Set(Terrain.maps.map(m=>m.name));
function skillBadge(name){
 const pTag=provinceSet.has(name)?'<em class="skilltag prov">州技</em>':'';
 const tm=D.skillTiming(name);
 const kTag=tm==='active'?'<em class="skilltag act">每回合主动</em>':tm==='instant'?'<em class="skilltag inst">获技即时</em>':tm==='acquire'?'<em class="skilltag endt">回合末选发</em>':'<em class="skilltag pass">持续生效</em>';
 return pTag+kTag;
}
function showCityTip(btnEl){
 if(!hasDom)return;
 const tip=$('citytip');if(!tip||!btnEl)return;
 const i=Number(btnEl.dataset.i),m=D.map(g),c=m.cities[i];if(!c)return;
 const used=!!(g.mask&(1<<i)),sk=talents[c.name]?.[0]||'';
 tip.innerHTML=`<div><strong>${esc(c.name)}</strong><span class="ctrew">${used?'已绘制':cityText(c)}</span></div><p>${esc(sk)}</p>`;
 const r=logicalRect(btnEl.getBoundingClientRect());
 const below=r.top<290;
 const x=Math.max(136,Math.min(logicalWidth()-136,r.left+r.width/2));
 const y=below?r.bottom:r.top;
 tip.style.left=x+'px';tip.style.top=y+'px';
 tip.className=below?'show below':'show';
}
function hideCityTip(){
 const tip=$('citytip');if(tip)tip.className='';
}
function hideCardTip(){
 const tip=$('cardtip');if(tip)tip.className='';
}
function renderCardTip(){
 if(!hasDom)return;
 const tip=$('cardtip');if(!tip)return;
 if(sheet?.open||(typeof dragState!=='undefined'&&dragState?.active)){tip.className='';return}
 const handSel=selected.filter(id=>g.hand[0].some(c=>c.id===id));
 if(!handSel.length){tip.className='';return}
 const id=handSel[handSel.length-1],c=g.hand[0].find(x=>x.id===id);
 const el=$('cards')?.querySelector(`[data-i="${id}"]`),tr=logicalRect($('tray')?.getBoundingClientRect?.());
 if(!c||!el||!tr){tip.className='';return}
 const r=logicalRect(el.getBoundingClientRect());
 if(!r.width||r.right<tr.left+4||r.left>tr.right-4){tip.className='';return}
 const next=logicalRect(el.nextElementSibling?.getBoundingClientRect?.());
 const visRight=next&&next.left<r.right?Math.max(r.left+26,next.left):r.right;
 const anchorX=Math.max(tr.left+12,Math.min(tr.right-12,(r.left+visRight)/2));
 const type=Junzheng.kinds[c.t],kind=type==='防御马'?'+1马':type==='进攻马'?'−1马':type;
 const why=D.reason(g,c,convert);
 const extra=selected.length>1?`<span class="ct-cnt">已选${selected.length}张</span>`:'';
 const status=why?'<span class="ct-lock">当前不可用</span>':`<span class="ct-dir">${dir[c.s]}${arrow[c.s]}</span>`;
 tip.innerHTML=`<span class="ct-suit">${sts(c.s)}${c.r}</span><strong>${esc(c.t)}</strong><span class="ct-tag">${kind}</span>${status}${extra}`;
 tip.style.left=anchorX+'px';
 tip.style.top=r.top+'px';
 tip.className=why?'show unusable':'show';
 // 在抬起的牌与指令之间优先显示完整气泡。短屏停靠在按钮左侧。
 const controls=logicalRect($('command').querySelector('.buttons')?.getBoundingClientRect());
 const raise=document.documentElement.classList.contains('mob-port-short')?6:10;
 const limit=Math.min(r.top,logicalRect($('cards').getBoundingClientRect()).top-raise);
 let center=anchorX;
 tip.style.top=limit+'px';
 if(controls&&limit-tip.offsetHeight-6<controls.bottom){
  tip.classList.add('inset');
  if(limit-tip.offsetHeight-2<controls.bottom){
   tip.classList.add('docked');
   if(controls.left>tip.offsetWidth+12){
    center=controls.left-tip.offsetWidth/2-Math.min(38,(controls.left-tip.offsetWidth)*.5);
    tip.style.top=(controls.top+controls.bottom)*.5+'px';
   }else{
    // 极窄竖屏标题与卡名合并显示，独占按钮上方一行。
    const bar=logicalRect($('command').querySelector('.message').getBoundingClientRect());
    tip.classList.add('inline');
    center=bar.left+tip.offsetWidth/2;
    tip.style.top=(bar.top+bar.bottom)*.5+'px';
   }
  }
 }
 const tw=tip.offsetWidth||160;
 const docked=tip.classList.contains('docked');
 const left=docked?6:tr.left+2,right=docked?logicalWidth()-6:tr.right-2;
 const clampedX=Math.max(left+tw/2,Math.min(right-tw/2,center));
 tip.style.left=clampedX+'px';
 const tail=Math.max(14,Math.min(tw-14,tw/2+(anchorX-clampedX)));
 tip.style.setProperty('--tail',Math.round(tail)+'px');
}
function shakeUnit(p,heal=false){
 if(!hasDom)return;
 const el=$(p?'theirs':'mine');if(!el?.classList?.add)return;
 const cls=heal?'heal-glow':'hit-shake';
 el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
 setTimeout(()=>el.classList.remove(cls),580);
}
const playPaces={
 normal:{name:'常规速',description:'常规（间隔 1.8 秒）',delay:1800,next:'fast'},
 fast:{name:'疾速',description:'疾速（间隔 1.05 秒）',delay:1050,next:'normal'}
};
function pace(){return playPaces[aiSpeed]}
function syncSpeedButton(){
 const sp=$('speedbtn');if(!sp)return;
 sp.textContent=pace().name;
 sp.title=pace().description+'，点击切为'+playPaces[pace().next].name;
 sp.setAttribute('aria-label',sp.title)
}
function holdsCards(){
 return ['answer','counter','borrow','rescue','fire','show','target','harvest'].includes(g.phase)
}
function showFoeCards(cards,label,holdMs=1400){
 if(!hasDom||!cards?.length)return;
 const box=$('foeshow');if(!box)return;
 clearTimeout(foeShowTimer);
 box.innerHTML=`<div class="foeshow-head">${esc(label)}</div><div class="foeshow-cards">${cards.map(c=>cardView(c,-1)).join('')}</div>`;
 box.className='foeshow show';
 if(!holdsCards())foeShowTimer=setTimeout(()=>{box.className='foeshow'},Math.max(holdMs,pace().delay));
}
function flyCardFx(card,fromRect,toEl,isBack=false,delay=0){
 const host=worldRoot();if(!host?.appendChild||!fromRect)return;
 const dst=getCenter(toEl);if(!dst)return;
 const p0=toWorldPt(fromRect.left+fromRect.width/2,fromRect.top+fromRect.height/2);
 const p1=toWorldPt(dst.x,dst.y);
 const wrap=document.createElement('div');
 wrap.className='fx-flycard';
 if(isBack){
  wrap.innerHTML='<div class="fx-cardback">杀</div>';
 }else{
  wrap.style.setProperty('--ch','124px');wrap.style.setProperty('--cw','calc(var(--ch)*var(--face-r))');
  wrap.innerHTML=cardView(card,-1);
 }
 const w=isBack?66:89,h=isBack?92:124;
 wrap.style.left=(p0.x-w/2)+'px';wrap.style.top=(p0.y-h/2)+'px';
 wrap.style.transform='scale(1.06)';wrap.style.opacity='0.98';
 host.appendChild(wrap);
 const dx=p1.x-p0.x,dy=p1.y-p0.y;
 const run=()=>{
  requestAnimationFrame(()=>{
   wrap.style.transform=`translate(${dx}px,${dy}px) scale(${isBack?.78:.92}) rotate(${(dx>0?4:-4)}deg)`;
   wrap.style.opacity='0.2';
  });
  setTimeout(()=>wrap.remove(),380);
 };
 if(delay)setTimeout(run,delay);else run();
}

let pane=0,logFilter=0,folded=false,roundHistory=[],currentCycle=null;
const inResolution=u=>['answer','counter','borrow','rescue','fire','show','target','harvest','axe','fan','ice','icepick','qilin','handan','jinlan','zangke','pair'].includes(u.phase);
// 结算区按逻辑事件分组。已结算的牌只在本屏短暂停留，绝不混入下一次用牌。
function updateCycle(actions,judgments){
 let cards=currentCycle?.pending?currentCycle.cards.slice():[],pending=!!cards.length;
 for(let i=0;i<=actions.length;i++){
  for(const j of judgments)if(j.at===i)j.cards=cards.slice();
  if(i===actions.length)break;
  const e=actions[i];
  if(e.end){pending=false;continue}
  if(e.lead||!pending)cards=[];
  cards.push(e.card);pending=true
 }
 currentCycle=cards.length?{cards,pending:pending&&inResolution(g)}:null
}
function recoverCycle(cards,u){
 if(!Array.isArray(cards)||!cards.length||cards.length>320||!inResolution(u))return null;
 const valid=c=>c&&typeof c.tag==='string'&&c.tag.length<=14&&(c.asSkill?
  [0,1].includes(c.p)&&['闪','杀','决斗','过河拆桥','五谷丰登'].includes(c.t):publicView(c,u));
 return cards.every(valid)?{cards,pending:true}:null
}
// 每幅图集按从左到右、从上到下排列，三种杀和所有装备各自有独立图样。
const texNames=["杀","火杀","雷杀","闪","桃","酒","无中生有","顺手牵羊","过河拆桥","决斗","万箭齐发","南蛮入侵","五谷丰登","桃园结义","无懈可击","铁索连环","火攻","借刀杀人","闪电","乐不思蜀","兵粮寸断","诸葛连弩","雌雄双股剑","青釭剑","寒冰剑","古锭刀","青龙偃月刀","丈八蛇矛","贯石斧","方天画戟","朱雀羽扇","麒麟弓","八卦阵","仁王盾","藤甲","白银狮子","赤兔","大宛","紫骍","的卢","绝影","爪黄飞电","骅骝","虚妄之冕","螭纹玉佩"];
const portraitTrim=(p=0)=>`<svg class="edge" viewBox="0 0 56 56" fill="none" aria-hidden="true"><path d="M2 52V2H52" stroke="#1a0e05" stroke-width="4.2" stroke-linecap="square"/><path d="M2 52V2H52" stroke="url(#vipGold)" stroke-width="2.2" stroke-linecap="square"/><path d="M5.5 41V5.5H41" stroke="url(#vipGold)" stroke-width="1.05" opacity=".82"/><path d="M3 20Q19 19 20 3" stroke="url(#vipGold)" stroke-width="1.45"/><path d="M6.5 13C12 13 13 12 13 6.5L22 6.5Q17.5 17 9 22Z" fill="url(#vipGold)" opacity=".9"/><circle cx="7.8" cy="7.8" r="3.4" fill="url(#vipGold)" stroke="#2e1806" stroke-width=".9"/><circle cx="7.8" cy="7.8" r="2.05" fill="url(#${p?'vipRuby':'vipSapphire'})"/><ellipse cx="7.1" cy="7.1" rx=".85" ry=".55" transform="rotate(-30 7.1 7.1)" fill="#fff" opacity=".92"/><path d="M5.5 34h4v-4M34 5.5v4h-4" stroke="url(#vipGold)" stroke-width="1.1" opacity=".76"/></svg>`;
const frameChrome=p=>['nw','ne','sw','se'].map(x=>`<i class="cr ${x}">${portraitTrim(p)}</i>`).join('')+
 `<span class="frame-orn" aria-hidden="true"><svg viewBox="0 0 180 240" preserveAspectRatio="none" fill="none"><path d="M68 2L90 5.5L112 2" stroke="url(#vipGold)" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="M68 238L90 234.5L112 238" stroke="url(#vipGold)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg></span>`;
const weiRibbonSvg=`<svg class="rib-svg" viewBox="0 0 220 32" preserveAspectRatio="none" aria-hidden="true"><path d="M2 4L7 2H212L218 8V24L212 30H7L2 28Z" fill="url(#vipWeiBg)" stroke="#120b05" stroke-width="2.6" vector-effect="non-scaling-stroke"/><path d="M2 4L7 2H212L218 8V24L212 30H7L2 28Z" fill="none" stroke="url(#vipGold)" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="M6 5.2H210.5L214.5 9.2V22.8L210.5 26.8H6Z" fill="none" stroke="#fff0be" stroke-opacity=".35" stroke-width=".85" vector-effect="non-scaling-stroke"/><path d="M188 16L197 10.5L206 16L197 21.5Z" fill="#f5d584" fill-opacity=".2" stroke="#ffe59c" stroke-opacity=".55" stroke-width=".75" vector-effect="non-scaling-stroke"/><circle cx="197" cy="16" r="1.6" fill="#ffefb8" fill-opacity=".85"/></svg>`;
const foeRibbonSvg=`<svg class="rib-svg" viewBox="0 0 36 112" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="olQunRib" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#3e4138" stop-opacity=".95"/><stop offset="46%" stop-color="#6e7364" stop-opacity=".92"/><stop offset="100%" stop-color="#2c2e28" stop-opacity=".95"/></linearGradient><linearGradient id="olQunRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5df9e"/><stop offset="55%" stop-color="#b59454"/><stop offset="100%" stop-color="#695228"/></linearGradient></defs><path d="M1.5 1.5H32.5V98L28 110H1.5Z" fill="url(#olQunRib)" stroke="#12120f" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M2.2 2.2H31.8V97.5L27.5 109H2.2Z" fill="none" stroke="url(#olQunRim)" stroke-width="1.25" vector-effect="non-scaling-stroke"/></svg>`;
const foeOlFrameSvg=`<svg class="foe-ol-svg" viewBox="0 0 196 256" preserveAspectRatio="none" fill="none" aria-hidden="true"><defs><linearGradient id="olFoeMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff0b8"/><stop offset="28%" stop-color="#caa158"/><stop offset="56%" stop-color="#7c5d2c"/><stop offset="82%" stop-color="#e3c078"/><stop offset="100%" stop-color="#6e4f23"/></linearGradient><linearGradient id="olFoeCrest" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4c4"/><stop offset="50%" stop-color="#d2a452"/><stop offset="100%" stop-color="#6b4b1e"/></linearGradient></defs><rect x="8" y="8" width="180" height="240" rx="2.5" stroke="#110c07" stroke-width="6.5"/><rect x="8" y="8" width="180" height="240" rx="2.5" stroke="url(#olFoeMetal)" stroke-width="3.2"/><rect x="11.2" y="11.2" width="173.6" height="233.6" rx="1" stroke="#fff3c8" stroke-opacity=".35" stroke-width=".9"/><path d="M4 34C2 20 8 10 20 5C14 10 13 15 17 16C22 10 31 6 42 5C34 9 30 13 33 15C24 14 18 18 15 26C11 32 9 39 10 47C6 44 4.8 39 4 34Z" fill="url(#olFoeCrest)" stroke="#170f07" stroke-width="1.6" stroke-linejoin="round"/><path d="M188 8H154C164 11 170 15 174 22C177 27 180 33 184 42V8Z" fill="url(#olFoeMetal)" stroke="#170f07" stroke-width="1.3"/><path d="M161 11C170 12 178 18 183 28M169 14C175 16 179 20 182 26" stroke="#fff4cc" stroke-opacity=".7" stroke-width="1.1" stroke-linecap="round"/><path d="M8 248H42C32 245 25 240 20 232C16 226 13 219 11 212V248Z" fill="url(#olFoeMetal)" stroke="#170f07" stroke-width="1.3"/><path d="M188 248H154C164 245 171 240 176 232C180 226 183 219 185 212V248Z" fill="url(#olFoeMetal)" stroke="#170f07" stroke-width="1.3"/><path d="M80 7.5L98 11L116 7.5M80 248.5L98 245L116 248.5" stroke="#ffe7a0" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const focusSwordsSvg=`<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.5 5.5L15 15M18.5 5.5L9 15" stroke="#fffef4" stroke-width="2.3" stroke-linecap="round"/><path d="M5.5 5.5L8.2 5.2L15.4 12.4L12.4 15.4L5.2 8.2Z" fill="#fffdf0"/><path d="M18.5 5.5L15.8 5.2L8.6 12.4L11.6 15.4L18.8 8.2Z" fill="#fffdf0"/><path d="M13.5 16.5L16.5 13.5M10.5 16.5L7.5 13.5M15.8 15.8L18.5 18.5M8.2 15.8L5.5 18.5" stroke="#ffe394" stroke-width="2.1" stroke-linecap="round"/></svg>`;
const weaponRange={诸葛连弩:'一',雌雄双股剑:'二',青釭剑:'二',寒冰剑:'二',古锭刀:'二',青龙偃月刀:'三',丈八蛇矛:'三',贯石斧:'三',方天画戟:'四',朱雀羽扇:'四',麒麟弓:'五'};
const deckEmblem=`<svg class="deck-ico" viewBox="0 0 32 40" fill="none" aria-hidden="true"><rect x="7" y="5" width="20" height="29" rx="2.5" fill="#2d1f14" stroke="#b99352" stroke-width="1.2" transform="rotate(6 17 19)"/><rect x="5" y="4" width="20" height="29" rx="2.5" fill="#46311d" stroke="#d9b46d" stroke-width="1.3" transform="rotate(-4 15 18)"/><rect x="3" y="3" width="20" height="29" rx="2.5" fill="#2a1c11" stroke="#f5d589" stroke-width="1.4"/><rect x="5.5" y="5.5" width="15" height="24" rx="1.2" stroke="#d4aa5e" stroke-width=".9" stroke-dasharray="2 1.2"/><path d="M13 11.5L17.2 17.5L13 23.5L8.8 17.5Z" fill="#f2cb72" fill-opacity=".28" stroke="#ffe5a0" stroke-width="1.1"/><circle cx="13" cy="17.5" r="2" fill="#ffe7a6"/></svg>`;
const shirtIcon=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.3 4.2L3.8 6.6L2.2 10.6L5.5 12.1L6.9 9.7V19.6H17.1V9.7L18.5 12.1L21.8 10.6L20.2 6.6L15.7 4.2C14.8 5.7 13.6 6.4 12 6.4C10.4 6.4 9.2 5.7 8.3 4.2Z" fill="#f5e3a6" stroke="#2c1c0b" stroke-width="1.35" stroke-linejoin="round"/><path d="M8.9 4.7C9.8 6.1 10.8 6.8 12 6.8C13.2 6.8 14.2 6.1 15.1 4.7" fill="none" stroke="#fff9dc" stroke-width="1" opacity=".82"/><path d="M7.6 17.6H16.4" stroke="#b89145" stroke-width=".95" opacity=".68"/></svg>`;
const fan=`<svg aria-hidden="true" viewBox="0 0 42 40"><g stroke="#703e0d" stroke-width="1.35" stroke-linejoin="round"><path d="M15 32L27 6 41 11 31 36Z" fill="#c68f3c"/><path d="M10 32L17 4 35 7 27 35Z" fill="#f3d996"/><path d="M3 32L6 3 25 4 22 34Z" fill="#ffeca8"/><path d="M6 29L9 6 22 7 19 30Z" fill="#edbe58"/><path d="M9 21L13 15 17 19 20 15" fill="none" stroke="#854c12" stroke-width="1.3"/><path d="M7 9l13 1" stroke="#fff9d6" stroke-width="1" opacity=".75"/></g></svg>`;
const pin=`<span class="piece pawnimg" aria-hidden="true"></span>`;
const mapVersion=u=>u.reference?'reference':u.compact?'compact':'classic';
function initialSpec(){
 try{
  const q=new URLSearchParams(window.location.hash.slice(1)),name=q.get('map');
  let start=Terrain.maps.findIndex(x=>x.name===name);
  if(start<0&&/^(?:[1-9]|1[0-6])$/.test(name||''))start=Number(name)-1;
  const v=q.get('seed'),seed=/^\d{1,10}$/.test(v||'')&&Number(v)<=4294967295?Number(v):undefined;
  if(start<0&&!q.has('demo')&&!q.has('layout')&&!q.has('hp')&&seed===undefined)return null;
  const soldierHp=/^[1-9]\d?$/.test(q.get('hp')||'')?Number(q.get('hp')):4;
  return {start:start<0?0:start,seed,soldierHp,demo:q.get('demo')==='1',compact:!!Terrain.compact&&q.get('layout')!=='classic',reference:!!Terrain.reference&&!['compact','classic'].includes(q.get('layout')),explicitLayout:q.has('layout')}
 }catch{return null}
}
function setLocalHash(){
 try{
  const qs=new URLSearchParams({map:Terrain.maps[g.start].name,demo:g.demo?'1':'0',seed:String(g.initial),layout:mapVersion(g)});
  if(D.maxHp(g,1)!==4)qs.set('hp',D.maxHp(g,1));
  window.history.replaceState({peixiuGame:true},'','#'+qs.toString())
 }catch{}
}
function makeGame(cfg){
 if(cfg.start===-1)cfg={...cfg,start:Math.floor(Math.random()*Terrain.maps.length)};
 return D.create({compact:!!Terrain.compact,reference:!!Terrain.reference,...cfg})
}
function readSession(raw){
 try{
  const v=JSON.parse(raw);
  return v?.version===4&&validSave(v.g)?v:null
 }catch{return null}
}
// 读档预览不改动浏览器存储。主记录无效时，才尝试最近的有效备份。
function readSlot(){
 try{
  const raw=localStorage.getItem(scriptKey);
  const main=readSession(raw);
  if(main||raw==null)return {raw,cache:main,verified:main?raw:null};
  const previous=localStorage.getItem(previousKey),backup=readSession(previous);
  return {raw,cache:backup,verified:backup?previous:null,damaged:true}
 }catch{return {unavailable:true}}
}
function prepareSlot(slot){
 verifiedRaw=slot.verified||null;protectOriginal=false;
 if(!slot.damaged)return;
 try{localStorage.setItem(rejectedKey,slot.raw)}catch{protectOriginal=true}
}
function restore(q=initialSpec(),slot=readSlot()){
 const matches=u=>!q||u.start===q.start&&u.demo===q.demo&&D.maxHp(u,1)===(q.soldierHp??4)&&
   (!q.explicitLayout||mapVersion(u)===mapVersion(q))&&(q.seed===undefined||q.seed===u.initial);
 prepareSlot(slot);
 try{
  const cache=slot.cache;
  if(slot.damaged){
   if(cache&&matches(cache.g)){
    toast('存档异常，已恢复上次有效进度。'+(protectOriginal?'存储空间不足，暂停保存。':'原存档已保留。'))
   }else toast(protectOriginal?'存档无法恢复，已暂停自动保存并保留原存档。':'存档无法恢复，已另存原始记录并开启新局。')
  }
  if(cache&&matches(cache.g)){
   const u=cache.g;
   currentCycle=recoverCycle(cache.cycle,u);g=u;sound=!!cache.sound;folded=!!cache.folded;hint=!!cache.hint;if(cache.sortMode==='type'||cache.sortMode==='suit')sortMode=cache.sortMode;aiSpeed=Object.hasOwn(playPaces,cache.aiSpeed)?cache.aiSpeed:'normal';roundHistory=(Array.isArray(cache.roundHistory)?cache.roundHistory:[]).filter(c=>publicView(c,u)).slice(-12);
   resetUI();plan=cache.plan!==false;if(hasDom&&typeof cache.walkAsk==='boolean')walkAsk=cache.walkAsk;convert=!!cache.convert&&g.buff?.key==='凉州'&&D.able(g);
   const ids=cache.selected;
   const maxSel=g.phase==='skillpick'&&g.pending?.mode==='cards'?g.pending.max:({pair:2,axe:2,exchange:160,discard:outstanding(),zangke:1}[g.phase]??1);
   if(Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.length<=maxSel&&
      ids.every(id=>ownCards().some(c=>c.id===id&&!D.reason(g,c,convert))))selected=ids
  }else if(q)g=makeGame(q)
 }catch{
  if(slot.cache)return false;
  g=makeGame(q||{});resetUI();roundHistory=[];currentCycle=null
 }
 setLocalHash();return true
}
function renderSide(p,targetOnly=false){
 const el=$(p?'theirs':'mine'),hp=Math.max(0,g.hp[p]),mh=D.maxHp(g,p);
 const pc=previewCard(),t=convert?'杀':pc?.t;
 const focus=g.phase==='play'&&t&&!D.reason(g,pc,convert)&&(['五谷丰登','桃园结义','铁索连环'].includes(t)||isAttack(t)===!!p)
   ||g.phase==='pair'&&g.pairFrom!=='answer'&&!!p||g.phase==='counter'&&g.pending.target===p;
 const foeFocusHtml=p?`<em class="lockon foe-focus" aria-label="目标"><span class="focus-diamond">${focusSwordsSvg}</span><b>目标</b></em>`:'<em class="lockon">目标</em>';
 el.classList.toggle('targeted',!!focus);
 function updateTarget(){
  const box=el.querySelector('.portrait'),badge=box.querySelector('.lockon');
  if(focus&&!badge)box.insertAdjacentHTML('beforeend',foeFocusHtml);
  else if(!focus&&badge)badge.remove()
 }
 if(targetOnly&&hasDom&&el.firstElementChild)return updateTarget();
 const heroKg=document.documentElement.classList.contains('custom-me')?'魏':SkinCatalog.get(document.documentElement.dataset.heroSkin).faction;
 const kg=p?'群':heroKg;
 const label=p?'群 · 士兵':`${kg} · 裴秀`,nm=p?'士兵':'裴秀';
 el.classList.toggle('current',g.turn===p&&g.phase!=='end');
 el.classList.toggle('drunk',!p&&!!g.drunk&&!g.turn);
 el.classList.toggle('chained',!!g.chain[p]);
 const foeStatus=p&&g.phase==='ai'?'正在思考':'';
 const tone=hpTone(hp,mh);
 const foeHandTxt=p?(g.turn===1&&g.phase!=='end'?`${g.hand[1].length}/${D.handLimit(g,1)}`:`${g.hand[1].length}`):`${g.hand[0].length}`;
 const gear=p?Object.values(g.equip[p]).map(D.fmt).join('，'):'';
 const portrait=`<button class="portrait" data-c="person" data-i="${p}" aria-label="${label}，体力 ${hp} / ${mh}，手牌 ${g.hand[p].length} 张${gear?'，装备 '+gear:''}" title="${label} · 查看详情">${frameChrome(p)}<span class="ol-frame" aria-hidden="true">${p?foeOlFrameSvg:''}</span>${!p?'<span class="ol-right-cap" aria-hidden="true"></span>':''}
 <span class="leftpanel"><span class="ribbon">${p?foeRibbonSvg:''}<i>${kg}</i><strong>${nm}</strong></span><span class="hp${mh>4?' many':''}${mh>6?' counted '+tone:''}" aria-label="体力 ${hp} / ${mh}">${mh>6?life(false,tone)+`<b><span class="hp-times">×</span><span>${hp}</span><span class="hp-divider">/</span><span>${mh}</span></b>`:Array.from({length:mh},(_,i)=>life(i+1>hp,tone)).join('')}</span></span>
 <span class="artbox"><span class="rolebadge" aria-hidden="true">${p?'敌方':'主公'}</span><span class="badge${p&&g.turn===1&&g.phase!=='end'?' turn-lim':''}">${backs} ${foeHandTxt}</span><span class="facefoot">${p?'对手':'体力'}<b>${hp}/${mh}</b></span>${g.chain[p]?'<span class="chainsash" aria-hidden="true"></span>':''}${p?foeEquipsView():''}</span>${judgeSideView(p)}</button>${foeStatus?`<div class="foestatus"><span>${foeStatus}</span></div>`:(p?'<span class="foe-seat-no" aria-hidden="true">二</span>':'')}${!p?playerCrest()+`<button type="button" class="skin-shirt" data-c="heroskin" aria-label="更换裴秀皮肤" aria-haspopup="dialog" title="更换裴秀皮肤">${shirtIcon}</button>`:''}`;
 // Keep the live canvas and the opponent's equipment nodes attached when only the target changes.
 if(!hasDom){
  el.innerHTML=focus?portrait.replace('</button>',foeFocusHtml+'</button>'):portrait
 }else{
  if(el._portrait!==portrait||!el.firstElementChild){
   el.innerHTML=portrait;el._portrait=portrait
  }
  updateTarget()
 }
 if(!p&&typeof window!=='undefined'&&window.LiveSkin?.sync)window.LiveSkin.sync();
 if(!p){
  const b=g.buff,curMap=D.map(g).name;
  const buffActive=D.able(g)||(g.phase==='skillpick'&&g.pending?.t===b?.key);
  $('skills').innerHTML=`<div class="skillname" id="handinfo"></div><div class="skillset">
  <button data-c="mao" title="茂著：${peixiuOfficial.mao}"><i>${skIcon.lock}</i><span>茂著</span></button>
  <button data-c="jin" title="尽览：${peixiuOfficial.jin}"><i>${skIcon.map}</i><span>尽览</span></button>
  ${b?`<button data-c="buff" class="${buffActive?'exchange':''} ${convert||(g.phase==='skillpick'&&g.pending?.t===b.key)?'on':''}" title="${talents[b.key][0]}"><i>${skIcon.seal}</i><span>${b.name}</span></button>`:`<button data-c="maps" class="reserve" title="当前地图 ${curMap} · 已解锁 ${g.pool.length} 项技能 · 点击查看十六州"><i>${skIcon.seal}</i><span>${curMap}</span></button>`}
  <button data-c="exchange" title="采风：${peixiuOfficial.cai}" ${g.swapped||!['play','exchange'].includes(g.phase)||(!g.hand[0].length&&!Object.keys(g.equip[0]).length)?'disabled':''} class="exchange ${g.phase==='exchange'?'on':''}"><i>${skIcon.swap}</i><span>${g.swapped?'已采风':'采风'}</span></button></div>`
 }
}
function reward(c){
 const what=c.type==='draw'?fan:c.type==='heal'?life(false):`<b class="shifticon">${shiftWord[c.dir]||arrow[c.dir]}</b>`;
 return `${what}<i>${c.n}</i>`
}
function cityText(c){return c.type==='draw'?'摸 '+c.n+' 张':c.type==='heal'?'回复 '+c.n+' 点体力':'向'+dir[c.dir]+'位移 '+c.n+' 格'}
function handRoutePlan(m){
 if(g.turn||g.phase!=='play'||!Terrain.solveWithHand)return null;
 const base={U:0,L:0,D:0,R:0},sha={U:0,L:0,D:0,R:0},wine={U:0,L:0,D:0,R:0},peach={U:0,L:0,D:0,R:0};
 const infSha=D.limit(g,0)===Infinity;
 const infWine=D.has(g,'武都');
 for(const c of g.hand[0]){
  if(D.reason(g,c,false))continue;
  if(D.isSha(c.t)){if(infSha)base[c.s]++;else sha[c.s]++}
  else if(c.t==='酒'){if(infWine)base[c.s]++;else wine[c.s]++}
  else if(c.t==='桃')peach[c.s]++;
  else base[c.s]++
 }
 const shaLeft=infSha?0:(Math.max(0,1-g.slash)+(g.follow?1:0)+(g.freeNext===0||g.freeNext===true?1:0));
 const wineLeft=infWine?0:(g.wine?0:1);
 const peachLeft=Math.max(0,D.maxHp(g,0)-g.hp[0]);
 const groups=[];
 if(shaLeft>0)groups.push({suits:sha,left:shaLeft});
 if(wineLeft>0)groups.push({suits:wine,left:wineLeft});
 if(peachLeft>0)groups.push({suits:peach,left:peachLeft});
 return Terrain.solveWithHand(m,g.pos,g.mask,{base,groups},7)
}
function renderStatusPills(){
 const box=$('statuspills');if(!box)return;
 const pills=[];
 const add=(txt,cls='gold',tip='')=>pills.push(`<span class="sp-pill ${cls}"${tip?` title="${esc(tip)}"`:''}>${txt}</span>`);
 if(g.drunk&&!g.turn)add('酒 · 杀伤+1','crimson','本回合下一张杀伤害 +1');
 if(g.follow&&!g.turn)add('青龙 · 可追杀','jade','青龙偃月刀：可立刻继续使用一张杀');
 if(g.freeNext===0||g.freeNext===true)add('东莱 · 下张无距无次','gold','裴秀下一张牌无距离与次数限制');
 if(g.freeNext===1)add('东莱(敌) · 无距无次','foe','士兵下一张牌无距离与次数限制');
 if(g.qinzhou)add('秦州 · 下张敌牌无效','jade','士兵使用的下一张进攻牌将对裴秀无效');
 if(g.eastSea===0)add('东海 · 下轮多摸1','jade','裴秀下个摸牌阶段额外摸 1 张牌');
 if(g.eastSea===1)add('东海(敌) · 下轮多摸1','foe','士兵下个摸牌阶段额外摸 1 张牌');
 if(g.xuzhou)add('徐州 · 敌回合外摸牌','foe','士兵回合外使用牌后将摸 1 张牌');
 if(g.foeInf)add('巴西 · 敌无限出牌','foe','士兵本回合手牌无次数限制');
 if(g.foeReach)add(`许昌 · 敌范围${g.foeReach}`,'foe',`士兵攻击范围临时提升至 ${g.foeReach}`);
 const b=g.buff;
 if(b&&!b.used){
  const k=b.key;
  const onceTurn=['邯郸','平原','巨鹿','兖州','朱提','成都','滇池','玄菟','祁县'];
  if(k==='闻喜'){
   const suits=[...'ULDR'].map(s=>`<em class="sp-s ${'UL'.includes(s)?'red':''} ${g.used.includes(s)?'spent':'ready'}">${suit[s]}</em>`).join('');
   add(`闻喜 ${suits}`,'gold',talents[k][0]);
  }else if(k==='京兆'){
   const st=g.foeUsedSha?'防伤害锦囊':g.foeUsedDmg?'防【杀】':'待锁定';
   add(`京兆 · ${st}`,'jade',talents[k][0]);
  }else if(onceTurn.includes(k)){
   const spent=!!g.usedTurn?.[k];
   add(`${b.name} · ${spent?'已触发':'就绪'}`,spent?'muted':'jade',talents[k][0]);
  }else if(D.skillTiming(k)==='passive'){
   add(`${b.name} · 生效中`,'gold',talents[k][0]);
  }
 }
 box.innerHTML=pills.join('');
}
function routeVector(m,mv,path){
 return mv&&path.length>1?`<svg class="routevec" viewBox="0 0 ${100*m.w} ${100*m.h}" preserveAspectRatio="none" aria-hidden="true"><path d="${path.map((n,i)=>(i?'L':'M')+(n%m.w*100+50)+' '+(Math.floor(n/m.w)*100+50)).join(' ')}" fill="none" stroke="#c92e18" stroke-width="3.4" opacity=".92" vector-effect="non-scaling-stroke"/><circle cx="${mv.pos%m.w*100+50}" cy="${Math.floor(mv.pos/m.w)*100+50}" r="38" fill="none" stroke="#c92e18" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`:''
}
function renderMap(){
 const m=D.map(g),mv=predicted(),path=mv?[g.pos,...mv.path]:g.trail;
 const done=D.count(g),route=hint?Terrain.solve(m,g.pos,g.mask):'';
 const hplan=hint?handRoutePlan(m):null;
 const handHintHtml=hplan?(()=>{
  if(hplan.full&&hplan.route){
   return `<button data-c="hint" class="handhint full" title="结合当前可出牌推演 · 点击收起"><b>本手可全绘 · ${hplan.route.length} 步</b>${[...hplan.route].map(s=>`<span>${sts(s)}${dir[s]}</span>`).join('')}<em>刷新采风!</em></button>`
  }
  if(hplan.cities>0&&hplan.route){
   const bonus=[];if(hplan.draw)bonus.push('摸+'+hplan.draw);if(hplan.heal)bonus.push('回+'+hplan.heal);
   return `<button data-c="hint" class="handhint" title="结合当前可出牌推演 · 点击收起"><b>手牌最优 · +${hplan.cities} 城</b>${[...hplan.route].map(s=>`<span>${sts(s)}${dir[s]}</span>`).join('')}${bonus.length?`<em>${bonus.join(' ')}</em>`:''}</button>`
  }
  return `<button data-c="hint" class="handhint none" title="结合当前可出牌推演 · 点击收起"><b>当前手牌直走无新城</b><em>${!g.swapped?'可先发动【采风】换花色':'参考下方理想最短路线'}</em></button>`
 })():'';
 const cols=m.tiles.map(p=>p%m.w);
 const balance=g.compact&&!g.reference?(m.w-1-Math.min(...cols)-Math.max(...cols))*50/m.w:0;
 const tiles=Array.from({length:m.w*m.h},(_,pos)=>{
  if(!m.tiles.includes(pos))return `<div aria-hidden="true" class="tile rock" data-pos="${pos+1}">${g.compact?'':hill}</div>`;
  const i=m.cities.findIndex(c=>c.pos===pos),c=m.cities[i],used=c&&!!(g.mask&(1<<i));
  const cl=`tile ${mv&&mv.path.includes(pos)?'will':!mv&&path.includes(pos)?'last':''}${mv?.path.length&&mv.pos===pos?' landing':''}`;
  if(pos===g.pos){const activeSuit=g.phase==='jinlan'?g.pending.s:previewCard()?.s;return `<div class="${cl} here" data-pos="${pos+1}" title="第 ${pos+1} 格 · 当前位置${c?' · '+c.name:''}" role="img" aria-label="当前位置，第 ${pos+1} 格${c?'，'+c.name:''}">${pin}${[...'ULDR'].map(d=>`<span class="pinpoint ${d} ${mv&&activeSuit===d?'mark':''}">${sts(d)}</span>`).join('')}</div>`}
  if(!c&&g.reference)return `<button type="button" class="${cl}" data-pos="${pos+1}" data-c="study-at" data-i="${pos}" aria-label="从第 ${pos+1} 格推演" title="从第 ${pos+1} 格推演，不影响当前对局"></button>`;
  if(!c)return `<div class="${cl}" data-pos="${pos+1}" title="第 ${pos+1} 格"></div>`;
  return `<button type="button" data-c="city" data-i="${i}" data-pos="${pos+1}" class="${cl} town ${c.type} ${used?'done':''}" aria-label="${c.name}，第 ${pos+1} 格，${used?'已绘制':cityText(c)}" title="第 ${pos+1} 格 · ${c.name} · ${used?'已绘制':cityText(c)}&#10;城技能：${talents[c.name]?.[0]||''}"><span class="reward">${used?'✓':reward(c)}</span><span class="cityname">${c.name}</span></button>`
 }).join('');
 const seg=routeVector(m,mv,path);
 $('tabletop').classList.toggle('folded',folded);
 $('fold').textContent=folded?'展开地图':'收起地图';
 $('minimap').innerHTML=folded?`<b>${m.name}　${done} / ${m.cities.length} 城</b><label class="check"><input type="checkbox" id="foldwalk" ${plan?'checked':''} ${mayWalk()?'':'disabled'}>出牌走图</label>`:'';
 const atlas=$('atlas');
 (atlas.querySelector('.map-paper')||atlas).innerHTML=`<div class="scroll${g.compact?' compact':''}${g.reference?' reference':''}">
 <div class="maphead"><button class="chop" title="查看十六州图录" data-c="maps">${m.name}</button><b>已绘 ${done}/${m.cities.length}</b>${g.reference?`<button data-c="study" class="study-button" title="自由点格，独立试算路线">第 ${g.pos+1} 格 · 推演</button>`:'<button data-c="new" class="study-button">旧图 · 换新版</button>'}</div>
 <div class="field"><div class="grid" style="--cols:${m.w};--rows:${m.h};--balance:${balance}%">${tiles}${seg}</div></div>
 <div class="mapfooter"><div class="dial">${[...'ULDR'].map(d=>`<span class="dir ${d} ${mv&&(g.phase==='jinlan'?g.pending.s:previewCard()?.s)===d?'mark':''}">${sts(d)}${dir[d]}</span>`).join('')}<i>✧</i></div>
 <label class="check"><input id="walk" type="checkbox" ${plan?'checked':''} ${mayWalk()?'':'disabled'}>走图</label><button data-c="walkmode" class="walkmodebtn" ${soldierTurn()?'disabled':''} aria-pressed="${walkAsk}" title="切换出牌后询问是否走图或自动走图">${walkAsk?'询问走图':'自动走图'}</button><button data-c="hint" aria-expanded="${hint}">${hint?'收起提示':'路线提示'}</button></div>
 ${hint?handHintHtml+`<button data-c="hint" class="hintpanel" title="收起路线提示">${route===null?'当前起点无法走完剩余城市':route?`<b>最短 ${route.length} 步</b>${[...route].map(s=>`<span>${sts(s)}${dir[s]}</span>`).join('')}`:'本州已绘完'}<i aria-hidden="true">×</i></button>`:''}</div>`;
 renderJourney(m,mv);
 renderDiscards();
 renderBeamPreview();
}
function renderJourney(m,mv){
 // 走图预览只读，采用实际路径末格，包含城市造成的二次位移。
 const preview=$('journey');
 if(preview){
  const suitKey=g.phase==='jinlan'?g.pending.s:previewCard()?.s;
  preview.innerHTML=mv&&suitKey?`<div class="journey-title">${sts(suitKey)} 向${dir[suitKey]}出发 · ${mv.path.length?'共 '+mv.path.length+' 格':'已到边界'}</div><strong>第 ${g.pos+1} 格 <em>→</em> 第 ${mv.pos+1} 格</strong>${mv.taken.length?`<span>${mv.taken.map(i=>m.cities[i].name+' '+cityText(m.cities[i])).join('　')}</span>`:'<span>不经过未绘城市</span>'}`:'';
 }
}
// Previewing or selecting one card cannot change the hand or available route. Leave
// the solver, history and transient movement effects alone until a real render.
function previewHand(selectionChanged=false){
 const atlas=$('atlas'),grid=atlas.querySelector('.grid');
 if(!grid||g.phase!=='play'){
  if(selectionChanged)return render();
  renderMap();renderSide(1);renderCommand();renderFeed();return
 }
 if(selectionChanged){
  // Preserve Enter-to-confirm after a pointer click, even when the card node survives.
  document.activeElement?.closest?.('#cards button')?.blur();
  for(const btn of $('cards').querySelectorAll('button[data-c="card"]')){
   const on=selected.includes(Number(btn.dataset.i));
   btn.classList.toggle('sel',on);
   if(btn.getAttribute('aria-pressed')!==String(on))btn.setAttribute('aria-pressed',String(on))
  }
  renderSide(0,true)
 }
 const m=D.map(g),mv=predicted(),path=mv?[g.pos,...mv.path]:g.trail;
 const active=mv&&previewCard()?.s;
 for(const tile of grid.querySelectorAll('.tile:not(.rock)')){
  const pos=Number(tile.dataset.pos)-1;
  tile.classList.toggle('will',!!mv&&mv.path.includes(pos));
  tile.classList.toggle('last',!mv&&path.includes(pos));
  tile.classList.toggle('landing',!!mv?.path.length&&mv.pos===pos)
 }
 for(const mark of atlas.querySelectorAll('.pinpoint,.dial .dir')){
  mark.classList.toggle('mark',!!active&&mark.classList.contains(active))
 }
 grid.querySelector('.routevec')?.remove();
 if(mv?.path.length)grid.insertAdjacentHTML('beforeend',routeVector(m,mv,path));
 renderJourney(m,mv);
 renderSide(1,true);renderCommand();renderBrief();
 renderBeamPreview();syncFeedPosition();
 if(selectionChanged)renderCardTip()
}
function discardSource(c){
 const known=roundHistory.findLast(r=>r.id===c.id||r.virtual&&r.subcards.includes(c.id));
 const tag=typeof known?.tag==='string'?known.tag:'';
 return {p:known?.p,tag,isJudge:tag.endsWith('·判定')}
}
function judgeNote(c){
 const {tag,isJudge}=discardSource(c);
 return isJudge?'<b class="bin-judge">〔'+esc(tag)+'〕</b>':''
}
// 出牌顺序和实体弃牌顺序并不相同。用牌堆里的原牌作图，记录仅用来补充来源。
// 结算中暂留左区。即使读档时尚未挂载动画，已响应的牌也不会同时出现在两侧。
function renderDiscards(){
 const held=currentCycle?.pending?currentCycle.cards:
  hasDom&&typeof CardFlow!=='undefined'&&CardFlow?CardFlow.onTable():[];
 const busy=new Set(held.flatMap(c=>c.virtual?c.subcards:[c.id]));
 const bin=busy.size?g.bin.filter(c=>!busy.has(c.id)):g.bin;
 const played=$('played'),latest=bin.slice(-4);
 const labels=latest.map(discardSource);
 const key=JSON.stringify([latest.map(c=>c.id),labels]);
 const artwork=latest.map(c=>typeof CardArt==='undefined'?null:CardArt.get(c)?.url);
 played.dataset.recent=latest.length?' · 最近 '+latest.length+' 张':'';
 if(played._history===key&&artwork.every((url,i)=>url===played._artwork[i]))return;
 played._artwork=artwork;
 played._history=key;
 played.innerHTML=latest.map((c,i)=>{
  const {p,tag,isJudge}=labels[i];
  return `<figure class="shownCard${i<latest.length-1?' dim':''}" data-id="${c.id}" data-face="${esc(D.fmt(c))}" data-judge="${isJudge}"><figcaption class="${p?'foetag':''}">${esc(isJudge?'判定':tag.split('·')[0])}</figcaption>${cardView(c,-1)}</figure>`
 }).join('')
}
// 缩写仅用于两侧的装备栏，详情、出牌记录和卡面均保留原名。
const equipAbbr={青龙偃月刀:'青龙刀',雌雄双股剑:'雌雄剑'};
function foeEquipsView(){
 const foeSlot=(k,i,nm,cls='',tag='')=>{
  const c=g.equip[1][k];
  const rng=c?(k==='武器'?(weaponRange[c.t]||''):tag):'';
  const rngHtml=rng?`<span class="feq-rng">${rng}</span>`:'';
  return `<span class="feq ${c?'filled':''} ${cls}" ${c?`data-equip-id="${c.id}" title="${D.fmt(c)}"`:'aria-hidden="true"'}><i>${eqIcon[i]}</i>${rngHtml}<b>${c?equipAbbr[c.t]||c.t:nm}</b><em>${c?c.r+sts(c.s):''}</em></span>`
 };
 const row4=g.equip[1].宝物?`<span class="feqpair">${foeSlot('进攻马',3,'−1马','','−1')}${foeSlot('宝物',4,'宝物','treasure')}</span>`:foeSlot('进攻马',3,'−1马','','−1');
 return `<span class="foe-equips">${foeSlot('武器',0,'武器')}${foeSlot('防具',1,'防具')}${foeSlot('防御马',2,'+1马','','+1')}${row4}</span>`
}
function judgeSideView(p){
 const jmeta={乐不思蜀:['乐','le'],兵粮寸断:['兵','bing'],闪电:['电','bolt']};
 const jitems=g.judge[p].map(c=>{
  const [ch,cls]=jmeta[c.t]||[c.t[0],'le'];
  if(p){
   return `<span class="jtok foe-orb ${cls}" title="${D.fmt(c)} · ${info[c.t]}"><i>${ch}</i><em>${c.r}${sts(c.s)}</em></span>`
  }
  return `<span class="jtok ${cls}" title="${D.fmt(c)} · ${info[c.t]}"><i>${ch}</i><b>${c.t}</b><em>${c.r}${sts(c.s)}</em></span>`
 });
 if(g.chain[p]){
  jitems.push(p
   ?'<span class="jtok foe-orb linked" title="已横置连环，传导属性伤害"><i>连</i></span>'
   :'<span class="jtok linked" title="已横置连环，传导属性伤害"><i>连</i><b>连环</b></span>');
 }
 return jitems.length?`<span class="judge-side ${p?'foe':'me'}">${jitems.join('')}</span>`:''
}
function gearView(p,details=false){
 const zone=D.board(g,p);
 if(details){
  return `<h3>装备与判定区</h3><p>距离 ${D.distance(g,p)}　攻击范围 ${D.reach(g,p)}　${g.chain[p]?'已连环':'未连环'}</p>`+
  (zone.map(c=>`<p><b>${c.kind}　${D.fmt(c)}</b>　${info[c.t]}</p>`).join('')||'<p>暂无区域牌</p>')
 }
 return (p?foeEquipsView():'')+judgeSideView(p)
}
// 三张输入图共 43 个牌名，第三张末尾的两件宝物取旧版图集。
function plateArt(t){
 const k=texNames.indexOf(t);
 return `<span class="cardart" aria-hidden="true" data-face="${t}" style="background-image:var(--ink${Math.floor(k/16)});background-position:${k%4*100/3}% ${Math.floor(k%16/4)*100/3}%"></span>`
}
function cardView(c,idx){
 if(c.virtual)return '<div class="card inkred virtual" role="img" aria-label="丈八蛇矛转化杀，无花色" title="丈八蛇矛 · 两张手牌当杀，无花色">'+plateArt('杀')+'<span class="kind">丈八蛇矛</span></div>';
 const read=idx===-1,t=c.t,red='UL'.includes(c.s),on=!read&&selected.includes(c.id),why=read?'':D.reason(g,c,convert);
 const urgent=!read&&!why&&['answer','rescue','counter','borrow','fire'].includes(g.phase);
 const type=Junzheng.kinds[t],kind=type==='防御马'?'+1马':type==='进攻马'?'−1马':type;
 const kCls=type==='基本'?'basic':type==='锦囊'?'trick':type==='延时'?'delay':type==='宝物'?'equip treasure':['武器','防具','防御马','进攻马'].includes(type)?'equip':'';
 const dropCls=!read&&(['exchange','discard','axe'].includes(g.phase)||(g.phase==='zangke'&&g.pending?.step==='own')||(g.phase==='skillpick'&&g.pending?.mode==='cards'))?'dropmark':'';
 const freshCls=!read&&freshIds.has(c.id)?'fresh':'';
 const dragCls=!read&&typeof dragState!=='undefined'&&dragState?.active&&dragState.id===c.id?'dragging':'';
 const skin=typeof CardArt!=='undefined'&&CardArt.get(c);
 const badge=kind;
 const art=skin?'<img class="imported" alt="" src="'+skin.url+'">':
  plateArt(t);
 const label=t;
 const usage=read?'':g.phase==='ai'?'士兵正在行动':(why?why+'（单击查看，无法上拖出牌）':(canQuickPlay(c)?'单击选中，双击或上拖出牌':'单击选择或取消选择'))+(soldierTurn()?'':' · 左右拖动可调序，触屏请先按住');
 const base=`data-skin="${skin?.type||'builtin'}" class="card ${on?'sel':''} ${why?'off':''} ${urgent?'urgent':''} ${D.isSha(t)?'inkred':''} ${kCls} ${dropCls} ${freshCls} ${dragCls} ${t==='雷杀'?'storm':t==='火杀'?'flame':''}" title="${D.fmt(c)} · ${dir[c.s]}行 · ${c.pack}&#10;${info[t]}${usage?'&#10;'+usage:''}" aria-label="${D.fmt(c)}，向${dir[c.s]}，${why||info[t]}"`;
 return (read?`<div ${base}>`:`<button data-c="card" data-i="${c.id}" ${base} aria-pressed="${on}"${g.phase==='ai'?' disabled':''}>`)+
  art+`<span class="corner ${red?'red':''}${String(c.r)==='10'?' ten':''}">${c.r}${sts(c.s)}</span><span class="name n${t.length}">${label}</span><span class="kind${badge.length>2?' long':''}">${badge}</span><span class="heading">${dir[c.s]}<i>${arrow[c.s]}</i></span>`+(read?'</div>':'</button>')
}
function syncFeedPosition(){
 const events=$('events');
 $('rail').dataset.reading=String(pane===0&&events.scrollHeight-events.clientHeight-events.scrollTop>20);
}
function renderFeed(){
 const events=$('events'),scrolled=events.scrollTop;
 $('rail').dataset.tab=pane;
 $('seatstrip').innerHTML=`<span class="seatpill me">主·裴秀 <i class="${hpTone(g.hp[0],D.maxHp(g,0))}">${Math.max(0,g.hp[0])}血/${g.hand[0].length}牌</i></span><span class="seatpill foe">敌·士兵 <i class="${hpTone(g.hp[1],D.maxHp(g,1))}">${Math.max(0,g.hp[1])}血/${g.hand[1].length}牌</i></span>`;
 const filter=$('logfilter');
 if(filter._view!==pane+'-'+logFilter){
  filter._view=pane+'-'+logFilter;
  filter.innerHTML=pane===0?['全部','裴秀','士兵'].map((lb,idx)=>`<button data-c="logwho" data-i="${idx}" aria-pressed="${idx===logFilter}" class="${logFilter===idx?'on':''}">${lb}</button>`).join('')+'<button data-c="latest" title="回到最新战报">最新↓</button>':'';
  $('rail').querySelectorAll?.('.tabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===pane)));
 }
 const binTab=$('rail')?.querySelector?.('.tabs button:last-child');
 if(binTab)binTab.textContent='弃牌('+g.bin.length+')';
 if(pane!==0)events._journal=null;
 if(pane===0){
  let round=-1;
  const rows=g.journal.slice(-90).filter(j=>logFilter===0||(logFilter===1?j.t!=='foe':j.t==='foe'||j.msg.includes('士兵')));
  const html=rows.map(j=>{let heading=j.r>0&&round!==j.r?`<div class="roundline">第 ${j.r} 轮</div>`:'';round=j.r;return heading+`<p class="${j.t}">${esc(j.msg).replace(/(裴秀|士兵)/g,'<span class="who">$1</span>').replace(/([♦♥♣♠](?:10|[2-9AJQK]) [\u3400-\u9fff]+)/g,'<span class="face">$1</span>').replace(/([♦♥])/g,'<em class="ruby">$1</em>')}</p>`}).join('');
  const journalChanged=events._journal!==g.journal||events._filter!==logFilter;
  const atEnd=events.scrollHeight-events.clientHeight-scrolled<20;
  if(events._html!==html||journalChanged){
   events.innerHTML=html;events._html=html;
   events._journal=g.journal;events._filter=logFilter;
   events.scrollTop=journalChanged||atEnd?events.scrollHeight:scrolled;
  }
 }else if(pane===1){
  const cur=D.map(g);
  const mapList=`<h3>当前地图 · ${cur.name}</h3><p><b>${cur.name}（州技）</b>　${talents[cur.name]?.[0]||''}</p>`+cur.cities.map((c,idx)=>`<p><b>${c.name}</b>（${cityText(c)}${g.mask&(1<<idx)?' · 已绘':''}）　${talents[c.name]?.[0]||''}</p>`).join('');
  events.innerHTML=`<h3>茂著</h3><p>${fmtSkill(peixiuOfficial.mao)}</p><h3>尽览</h3><p>${fmtSkill(peixiuOfficial.jin)}</p><h3>采风</h3><p>${fmtSkill(peixiuOfficial.cai)}</p>${mapList}<h3>本回合已解锁 ${g.pool.length} 项</h3>`+g.pool.map(x=>`<p><b>${x.name}</b>　${talents[x.key][0]}</p>`).join('');events.scrollTop=scrolled;
 }else{
  events.innerHTML=`<h3>已弃 ${g.bin.length} 张（最新在前）</h3>`+g.bin.slice().reverse().map(c=>`<p><span class="face">${sts(c.s)}${c.r} ${c.t}</span> <small style="opacity:.65">${c.kind}</small>${judgeNote(c)}</p>`).join('');events.scrollTop=scrolled
 }
 syncFeedPosition();
 renderBrief()
}
function renderBrief(){
 const d=previewCard(),b=g.buff,dWhy=d?D.reason(g,d,convert):'';
 $('brief').innerHTML=`<div class="roundline">${d?(first()?(dWhy?'已选牌 · 不可出':'已选牌'):'预览牌'):b?'临时技能':'花色方位 · 手牌'}</div>`+(d?`<p><b>${D.fmt(d)}</b>　向${dir[d.s]}</p>${dWhy?`<p class="brief-lock">${esc(dWhy)}</p>`:''}<p>${info[d.t]}</p>`:b?`<p><b>${b.name}</b>　${talents[b.key][0]}</p>`:`<div class="suitkey">${[...'ULDR'].map(s=>`<span>${sts(s)} ${dir[s]}${arrow[s]} <b>${g.hand[0].filter(c=>c.s===s).length}</b></span>`).join('')}</div>`)+`<button data-c="journal">完整战报</button>`
}
function typeRank(c){
 const k=Junzheng.kinds[c.t];
 if(k==='基本')return ['杀','火杀','雷杀','闪','桃','酒'].indexOf(c.t);
 if(k==='锦囊')return 100+texNames.indexOf(c.t);
 if(k==='延时')return 200+texNames.indexOf(c.t);
 return 300+['武器','防具','防御马','进攻马','宝物'].indexOf(k)*30+texNames.indexOf(c.t);
}
function sortHand(mode){
 if(mode==='type'||mode==='suit')sortMode=mode;
 if(sortMode==='type'){
  g.hand[0].sort((a,b)=>typeRank(a)-typeRank(b)||'ULDR'.indexOf(a.s)-'ULDR'.indexOf(b.s)||Junzheng.ranks.indexOf(a.r)-Junzheng.ranks.indexOf(b.r)||a.id-b.id);
 }else{
  g.hand[0].sort((a,b)=>'ULDR'.indexOf(a.s)-'ULDR'.indexOf(b.s)||Junzheng.ranks.indexOf(a.r)-Junzheng.ranks.indexOf(b.r)||a.id-b.id);
 }
}
function playerCrest(){
 const n=g.hand[0].length,lim=D.handLimit(g,0);
 return `<div class="player-crest">
  <span class="identity" aria-hidden="true"><span>主</span><span>公</span></span>
  <span class="handpill ${n>lim?'over':''}" title="当前手牌 / 手牌上限" aria-label="手牌 ${n} 张，上限 ${lim} 张">${n}/${lim}</span>
 </div>`
}
function renderHand(){
 $('cards').dataset.pickMode=convert&&g.phase==='play'?'convert':g.phase;
 const slotHtml=(k,i,nm,cls='')=>{
  const c=g.equip[0][k],label=c?D.fmt(c)+' · '+info[c.t]:nm+'栏空';
  const pick=!!c&&(g.phase==='exchange'||(g.phase==='axe'&&!D.reason(g,c))||(g.phase==='zangke'&&g.pending?.step==='own')||(g.phase==='skillpick'&&g.pending?.mode==='cards'&&g.pending.allowEquip&&!D.reason(g,c)));
  const marked=pick&&selected.includes(c.id);
  return `<button class="slot ${c?'filled':''} ${cls} ${pick?'selectable':''} ${marked?'selected':''}" data-c="${pick?'cost':'person'}" data-i="${pick?c.id:0}" ${c?`data-equip-id="${c.id}"`:''} ${pick?'aria-pressed="'+!!marked+'"':''} title="${label}" aria-label="${label}"><i>${marked?'✓':eqIcon[i]}</i><b>${c?equipAbbr[c.t]||c.t:nm}</b><span>${c?c.r+sts(c.s):'—'}</span></button>`
 };
 const row4=g.equip[0].宝物?`<div class="slotpair">${slotHtml('进攻马',3,'−1 马')}${slotHtml('宝物',4,'宝物','treasure')}</div>`:slotHtml('进攻马',3,'−1 马');
 $('handstat').innerHTML=slotHtml('武器',0,'武器')+slotHtml('防具',1,'防具')+slotHtml('防御马',2,'+1 马')+row4;
 const handinfo=$('skills').querySelector('#handinfo');
 if(handinfo)handinfo.textContent='杀 '+(g.turn?'—':g.slash+'/'+(D.limit(g)===Infinity?'∞':D.limit(g)));
 $('supply').innerHTML=`<button data-c="bin" title="查看余牌、弃牌和军争牌表" class="stack"><i>${deckEmblem}</i><span><b>第 ${g.round} 轮</b><small>剩余牌 ${g.pile.length}</small></span></button>`;
 const old=$('tray').scrollLeft;$('cards').innerHTML=g.hand[0].map(cardView).join('')||'<span>暂无手牌</span>';layoutCards();$('tray').scrollLeft=old;
 if(typeof dragState!=='undefined'&&dragState?.active){
  const cur=$('cards')?.querySelector(`[data-i="${dragState.id}"]`);
  if(cur)dragState.el=cur;
 }
 renderFeed();renderBeamPreview();renderCardTip();
}
// 按牌名展示一张示例牌。只读图鉴不查询手牌、摸牌顺序和对手信息。
// 图鉴与截图的代表花色及点数一致，实战仍按各自的实体编号发牌。
const sampleIds=[88,124,111,80,100,155,39,83,49,79,27,13,31,26,75,144,122,74,1,37,117,78,2,11,104,108,8,23,87,101,147,34,3,106,135,134,35,25,103,61,9,51,159];
function galleryDeck(){
 return texNames.map((name,idx)=>Junzheng.cards[sampleIds[idx]]||
  (Junzheng.extras?.[name]&&{...Junzheng.extras[name],id:Junzheng.cards.length+idx})).filter(Boolean)
}
function cardGallery(index){
 const deck=galleryDeck();
 const list=deck.map((c,n)=>`<button class="gallery-item" data-c="enlarge" data-i="${n}" aria-label="放大查看${c.t}">${cardView(c,-1)}</button>`).join('');
 modal(`卡面图鉴 · ${deck.length} 种`,`<div class="gallery-tools">${btn('skins','导入卡面')}${btn('catalog','查看完整牌表')}<small>点牌放大</small></div><div class="skin-gallery">${list}</div>`);
 if(hasDom&&Number.isInteger(index)){
  const back=sheet.querySelector('.gallery-item[data-i="'+index+'"]');
  back?.focus({preventScroll:true});back?.scrollIntoView({block:'nearest'})
 }
}
function viewIllustration(index){
 const deck=galleryDeck(),n=deck.length;
 if(!Number.isInteger(index)||!deck[index])return;
 const c=deck[index],k=Junzheng.kinds[c.t];
 const arrowBtn=(d,label)=>btn('enlarge',label,'',false,'data-i="'+((index+n+d)%n)+'"');
 const meta=`${c.pack} · ${k} · ${sts(c.s)}${c.r} · 向${dir[c.s]}`;
 modal(`卡面图鉴 · ${index+1} / ${n}`,`<section class="art-reader">
  ${cardView(c,-1)}
  <div class="reader-meta"><h3>${c.t}</h3><div>${meta}</div><p>${esc(info[c.t])}</p></div>
  <div class="reader-nav">${arrowBtn(-1,'上一张')}${btn('gallery','返回图鉴','teal',false,'data-i="'+index+'"')}${arrowBtn(1,'下一张')}</div>
 </section>`)
}
function extraCalls(cmd,i){
 if(cmd==='catalog'||cmd==='bin'){showCatalog(i);return true}
 if(cmd==='study'||cmd==='study-at'||cmd==='study-reset'||cmd==='study-cell'||cmd==='study-map'){studyAction(cmd,i);return true}
 if(cmd==='latest'){const feed=$('events');feed.scrollTop=feed.scrollHeight;syncFeedPosition();return true}
 if(cmd==='logwho'){logFilter=i;renderFeed();return true}
 if(cmd==='skins'){
  modal('本地卡面',CardArt.html());CardArt.refresh();return true
 }
 if(cmd==='gallery'){cardGallery(i);return true}
 if(cmd==='enlarge'){viewIllustration(i);return true}
 if(cmd==='art'){modal('本地立绘',CustomArt.html());CustomArt.refresh();return true}
 if(cmd==='heroskin'){
  const rawSkin=document.documentElement.dataset.heroSkin;
  const cur=SkinCatalog.get(rawSkin).id;
  const custom=document.documentElement.classList.contains('custom-me');
  const tabs=SkinCatalog.list.map(({id,name,tier,description})=>{
   const tag=id==='default'?'':'<em class="gal-lim-tag '+(id==='xingyu'?'leg-gold':'dc-tag')+'">'+tier+'</em>';
   return `<button type="button" class="gal-tab${!custom&&cur===id?' equipped':''}" role="tab" data-gal-tab="${id}" aria-selected="${cur===id}"><span class="gal-tab-thumb ${id}"></span><span><b>${name}</b><small>${id==='default'?description:id==='xingyu'?'动静切换':'四式动态'}</small></span>${tag}<em class="gal-eq-tag">已穿戴</em></button>`;
  }).join('');
  const galHtml=`<div class="skin-cabinet">
   <div class="gal-topbar">
    <div class="gal-tabs" role="tablist" aria-label="裴秀典藏皮肤">
     ${tabs}
    </div>
    <button type="button" class="btn teal gal-custom-btn" data-c="art">自定义本地立绘</button>
   </div>
   <div class="gal-body">
    <div class="gal-stage-pad">
     <div class="gal-stage-wrap">
      <div class="gal-stage-frame">
       <canvas class="gal-main-canvas" width="1344" height="756"></canvas>
       <div class="gal-voice-sub" aria-live="polite"></div>
       <div class="gal-stage-hud">
        <span class="gal-state-pill"><i></i><span class="gal-state-txt">传说动态 · 原地柔动赏析</span></span>
        <div class="gal-motion-switch" role="group" aria-label="传说皮动静切换" data-gal-motion-wrap>
         <button type="button" class="gal-motion-btn" data-gal-motion="dynamic" aria-pressed="true">动态</button>
         <button type="button" class="gal-motion-btn" data-gal-motion="static" aria-pressed="false">静态</button>
        </div>
        <button type="button" class="gal-hud-btn" data-gal-xray aria-pressed="false" title="高亮展示各独立图层边界">图层透视</button>
       </div>
       <div class="gal-limited-seal legendary" aria-label="皮肤品级">传说</div>
      </div>
      <canvas class="gal-breakout-canvas" width="1720" height="968" aria-hidden="true"></canvas>
     </div>
    </div>
    <aside class="gal-panel">
     <h3 class="gal-skin-title">行舆开秘 * 裴秀<small>晋 · 传说皮肤（支持动态 / 静态一键切换）</small></h3>
     <div class="gal-bio-box"><span class="gal-bio-tag">皮肤简介</span><p class="gal-bio-text"></p></div>
     <div class="gal-sec-head gal-fx-head" hidden>限定动态演出</div>
     <div class="gal-fx-grid" hidden>
      <button type="button" class="gal-fx-btn" data-gal-fx="entrance"><span>登场</span><span class="gal-play-ico">▶</span></button>
      <button type="button" class="gal-fx-btn" data-gal-fx="idle"><span>待机</span><span class="gal-play-ico">◉</span></button>
      <button type="button" class="gal-fx-btn" data-gal-fx="attack"><span>普攻</span><span class="gal-play-ico">▶</span></button>
      <button type="button" class="gal-fx-btn" data-gal-fx="skill"><span>技能</span><span class="gal-play-ico">▶</span></button>

     </div>
     <div class="gal-sec-head">武将台词赏析</div>
     <div class="gal-voice-grid">
      <button type="button" class="gal-voice-btn" data-gal-line="0"><span>茂著</span><span>❝</span></button>
      <button type="button" class="gal-voice-btn" data-gal-line="1"><span>尽览</span><span>❝</span></button>
      <button type="button" class="gal-voice-btn" data-gal-line="2"><span>采风</span><span>❝</span></button>
      <button type="button" class="gal-voice-btn" data-gal-line="3"><span>阵亡</span><span>❝</span></button>
     </div>
     <div class="gal-rig-note"></div>
     <div class="gal-actions">
      <button type="button" class="btn primary gal-equip-btn" data-gal-equip>穿戴此皮肤</button>
      ${btn('close','返回对局')}
     </div>
    </aside>
   </div>
  </div>`;
  modal('裴秀 · 典藏皮肤鉴赏阁',galHtml);
  const cab=sheet.querySelector('.skin-cabinet');
  if(cab&&typeof window!=='undefined'&&window.LiveSkin?.mountGallery){
   window.LiveSkin.mountGallery(cab,cur);
  }
  return true
 }
 if(cmd==='pickskin'){
  const skinIds=SkinCatalog.list.map(s=>s.id);
  const id=skinIds[i]||'default';
  if(window.Court?.setHeroSkin)window.Court.setHeroSkin(id,true);
  else document.documentElement.dataset.heroSkin=id;
  sheet.querySelectorAll('.wardrobe-card').forEach((el,idx)=>el.setAttribute('aria-pressed',String((skinIds[idx]||'default')===id)));
  if(typeof sfx==='function')sfx('pick');
  toast('已切换皮肤：'+SkinCatalog.get(id).name);
  return true
 }
 if(cmd==='feed'){pane=i;$('events').scrollTop=0;renderFeed();return true}
 if(cmd==='fold'){folded=!folded;renderMap();if(hasDom&&typeof CardFlow!=='undefined')CardFlow?.reposition();save();return true}
 if(cmd==='person'){
  const heroKg=document.documentElement.classList.contains('custom-me')?'魏':SkinCatalog.get(document.documentElement.dataset.heroSkin).faction;
  const smart=g.aiMode!=='standard';
  const text=i?`群势力 · 敌方男性士兵由电脑控制（当前策略：<b>${smart?'进阶老练':'演练标准'}</b> · 出牌节奏：<b>${pace().name}</b>）。<br>${smart?'进阶老练：优先拆顺关键装备、避开藤甲/仁王盾无效杀、试探秦州并主动用铁索解链。':'演练标准：按基础优先级出牌，适合轻松练走图。'}`:`${heroKg}势力 · 4 体力上限 · 称号「${peixiuOfficial.title}」<br>（标准身份 / 1V1 走图版）`;
  const skillHtml=i?'':`<h3>武将技能</h3><p class="skillbox"><b>茂著</b>　${fmtSkill(peixiuOfficial.mao)}</p><p class="skillbox"><b>尽览</b>　${fmtSkill(peixiuOfficial.jin)}</p><p class="skillbox"><b>采风</b>　${fmtSkill(peixiuOfficial.cai)}</p><details class="voicelist"><summary>武将台词</summary>${peixiuOfficial.lines.map(([k,v])=>`<p><b>${k}</b>　${esc(v)}</p>`).join('')}</details>`;
  const foeOps=i?btn('aimode',smart?'切为标准 AI':'切为老练 AI','teal',soldierTurn())+btn('aispeed','切为'+playPaces[pace().next].name):btn('toggleselfwuxie',g.skipSelfWuxie?'开启自无懈询问':'关闭自无懈询问','teal',soldierTurn())+btn('art','更换立绘')+btn('skins','更换卡面');
  modal(i?'群 · 士兵（电脑）':`${heroKg} · 裴秀（${peixiuOfficial.title}）`,`<div class="bio"><div class="art-preview ${i?'bot':'me'}"></div><div><p>${text}</p><p>体力 ${g.hp[i]} / ${D.maxHp(g,i)}　手牌 ${g.hand[i].length} 张</p></div></div>${skillHtml}${gearView(i,true)}<div class="buttons">${foeOps}${btn('close','返回对局','primary')}</div>`);return true
 }
 return false
}

function layoutCards(){
 const strip=$('cards'),tray=$('tray'),card=strip.querySelector('.card'),n=g.hand[0].length;
 // CSS 负责牌高。只调相邻两张的横向距离，不使用选中动画或横屏旋转后的外接矩形。
 let space=0,dense=false;
 if(card&&n>1){
  const pad=getComputedStyle(tray),w=parseFloat(getComputedStyle(card).width);
  const available=tray.clientWidth-parseFloat(pad.paddingLeft)-parseFloat(pad.paddingRight)-1;
  // 最后一张留全宽。手机窄横屏允许缩小重叠间距，仍保留可点按区域，牌更多时横滑。
  const minStep=parseFloat(pad.getPropertyValue('--hand-min-step'))||40;
  const step=Math.max(minStep,w*.38,Math.floor(100*(available-w)/(n-1))/100);
  space=Math.min(2,step-w);
  dense=step<w*.805;
 }
 strip.classList.toggle('lapped',space<0);
 strip.classList.toggle('dense',dense);
 strip.style.setProperty('--overlap',space+'px')
}
