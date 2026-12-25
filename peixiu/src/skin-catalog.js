// 三处选择器共用展示顺序。存档只保存 id，顺序变化不影响穿戴。
const SkinCatalog=(()=>{
 const list=[
  {id:'default',name:'地载十六州',tier:'原皮',description:'原皮 · 静态立绘',faction:'魏'},
  {id:'xingyu',name:'行舆开秘',tier:'传说',description:'传说 · 动静切换',faction:'晋'},
  {id:'buzhang',name:'步丈山河',tier:'限定',description:'限定 · 四式',faction:'魏',
   prefix:'bz',cuts:{entrance:[0,101],idle:[101,382],attack:[382,451],skill:[451,517]}}
 ];
 const find=id=>list.find(s=>s.id===id);
 const get=id=>find(id)||list[0];
 const packs=list.filter(s=>s.cuts).map(s=>s.prefix+'Rig');
 return {list,find,get,packs};
})();
