// 三处选择器共用展示顺序。存档只保存 id，顺序变化不影响穿戴。
const SkinCatalog=(()=>{
 const list=[
  {id:'default',name:'地载十六州',tier:'原皮',description:'原皮 · 静态立绘',faction:'魏'},
  {id:'xingyu',name:'行舆开秘',tier:'传说',description:'传说 · 动静切换',faction:'晋'},
  {id:'dingchuan',name:'一笔定川',tier:'限定',description:'限定 · 四式',faction:'晋',
   prefix:'dc',cuts:{entrance:[0,135],idle:[135,255],attack:[255,345],skill:[345,495]}},
  {id:'canglong',name:'笔引苍龙',tier:'限定',description:'限定 · 四式',faction:'晋',
   prefix:'cc',cuts:{entrance:[0,90],idle:[90,180],attack:[180,252],skill:[252,360]}}
 ];
 const find=id=>list.find(s=>s.id===id);
 const get=id=>find(id)||list[0];
 const media=list.filter(s=>s.prefix).flatMap(s=>[
  [s.prefix+'Movie',s.id+'.mp4'],[s.prefix+'Frame',s.id+'-portrait.webm'],[s.prefix+'Home',s.id+'-cover.mp4']
 ]);
 return {list,find,get,media};
})();
