// 只读原始牌表。按花色、点数、扩展包分栏，保留所有同名副本。
function showCatalog(i=0){
 const cards=Junzheng.cards,dirs='ULDR',names=['方块','红桃','梅花','黑桃'];
 const page=Number.isInteger(i)&&dirs[i]?i:0,s=dirs[page];
 const packs=['标准','EX','军争'];
 const type=c=>c.kind==='基本'?'基本':(['锦囊','延时'].includes(c.kind)?'锦囊':'装备');
 const totals=(keys,get)=>keys.map(k=>`<span>${k} <b>${cards.filter(c=>get(c)===k).length}</b></span>`).join('');
 const tabs=names.map((name,n)=>btn('catalog',
  `${sts(dirs[n])}${name}<small>${cards.filter(c=>c.s===dirs[n]).length}</small>`,
  n===page?'teal':'',false,`data-i="${n}" aria-pressed="${n===page}"`)).join('');
 const bySuit=cards.filter(c=>c.s===s);
 const kind=c=>({基本:'基本牌',锦囊:'普通锦囊',延时:'延时锦囊'})[c.kind]||c.kind;
 const card=c=>`<button type="button" data-lookup="${c.id}" aria-pressed="false" aria-label="${names[page]}${c.r} ${c.t} ${c.pack} ${kind(c)}">${c.t}</button>`;
 const rows=Junzheng.ranks.map(r=>{
  const group=bySuit.filter(c=>c.r===r);
  const [base,ex,army]=packs.map(p=>group.filter(c=>c.pack===p));
  const span=ex.length?' rowspan="2"':'';
  return `<tr><th scope="row"${span}>${sts(s)}${r}</th>
    ${base.map(c=>`<td>${card(c)}</td>`).join('')}
    <td class="cat-army"${span}>${army.map(card).join('')}</td></tr>`+
   (ex.length?`<tr><td class="cat-extra"><b>EX</b></td><td class="cat-extra">${ex.map(card).join('')}</td></tr>`:'');
 }).join('');
 const exList=Object.values(Junzheng.extras||{}).map((e,idx)=>({...e,id:cards.length+idx}));
 const exRow=exList.length?`<div class="cat-relics" role="group" aria-label="山河图宝物，温县或泰山获得"><span>山河宝物</span>${exList.map(c=>`<button type="button" data-extra="${c.t}" aria-pressed="false">${sts(c.s)}${c.r} ${c.t}</button>`).join('')}</div>`:'';
 modal(`军争牌表 · ${cards.length} 张`,`<div class="catalog">
   <div class="cat-totals">
    <div>${totals(['基本','锦囊','装备'],type)}</div>
    <div>${totals(packs,c=>c.pack)}</div>
   </div>
   <div class="cat-suits" role="group" aria-label="选择花色">${tabs}</div>
   <div class="cat-page">
    <table aria-label="${names[page]}原始牌表，共 ${bySuit.length} 张">
     <colgroup><col class="cat-rank"><col span="2"><col class="cat-expansion"></colgroup>
     <thead><tr><th scope="col">点数</th><th scope="col" colspan="2">标准包</th><th scope="col">军争篇</th></tr></thead>
     <tbody>${rows}</tbody>
    </table>
   </div>${exRow}
   <div class="cat-line"><div class="cat-preview" aria-hidden="true"></div><button data-c="counts">余牌与弃牌</button><div class="cat-info" role="status">点击牌名查看牌效。表中列出开局前的全部牌。</div></div>
  </div>`);
 const root=sheet.querySelector('.catalog');
 if(!root)return;
 root.querySelector('.cat-suits [aria-pressed="true"]').focus({preventScroll:true});
 root.addEventListener('click',event=>{
  const choice=event.target.closest('button[data-extra],button[data-lookup]');
  if(!choice)return;
  root.querySelector(':is([data-extra],[data-lookup])[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  choice.setAttribute('aria-pressed','true');
  const exBtn=choice.hasAttribute('data-extra')?choice:null;
  if(exBtn){
   const c=exList.find(x=>x.t===exBtn.dataset.extra);if(!c)return;
   const note=root.querySelector('.cat-info');
   root.querySelector('.cat-preview').innerHTML=cardView(c,-1);
   note.innerHTML=`<b>山河图宝物　${sts(c.s)}${c.r} ${c.t}</b> · 温县或泰山获得　`;
   note.append(info[c.t]||'');
   note.scrollTop=0;
   return
  }
  const target=event.target.closest('button[data-lookup]');
  if(!target)return;
  const c=bySuit.find(x=>x.id===Number(target.dataset.lookup));
  const note=root.querySelector('.cat-info');
  root.querySelector('.cat-preview').innerHTML=cardView(c,-1);
  note.innerHTML=`<b>编号 ${String(c.id+1).padStart(3,'0')}　${sts(c.s)}${c.r} ${c.t}</b> · ${kind(c)}　`;
  note.append(info[c.t]||'');
  note.scrollTop=0;
 });
}
