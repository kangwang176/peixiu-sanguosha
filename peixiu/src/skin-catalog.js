// 三处选择器共用展示顺序。存档只保存 id，顺序变化不影响穿戴。
const SkinCatalog=(()=>{
 // 保留原始骨骼时间轴和音频文件名。画面、音效、出框镜头共用同一段素材。
 const dcClips={attack:'skill',skill:'attack'};
 const sourceAction=(id,action)=>id==='dingchuan'?(dcClips[action]||action):action;
 const dcFrames={entrance:[0,135],idle:[135,255],attack:[255,345],skill:[345,495]};
 const dcCuts=Object.fromEntries(Object.keys(dcFrames).map(action=>[action,dcFrames[sourceAction('dingchuan',action)]]));
 const list=[
  {id:'default',name:'地载十六州',tier:'原皮',description:'原皮 · 静态立绘',faction:'魏'},
  {id:'xingyu',name:'行舆开秘',tier:'传说',description:'传说 · 动静切换',faction:'晋'},
  {id:'dingchuan',name:'一笔定川',tier:'限定',description:'限定 · 四式',faction:'晋',
   prefix:'dc',cuts:dcCuts},
  {id:'canglong',name:'笔引苍龙',tier:'限定',description:'限定 · 四式',faction:'晋',
   prefix:'cc',effects:{attack:'龙吼',skill:'水滴'},cuts:{entrance:[0,90],idle:[90,180],attack:[180,252],skill:[252,360]}},
  {id:'buzhang',name:'步丈山河',tier:'限定',description:'限定 · 四式',faction:'魏',
   prefix:'bz',cuts:{entrance:[0,101],idle:[101,382],attack:[382,451],skill:[451,517]}}
 ];
 const find=id=>list.find(s=>s.id===id);
 const get=id=>find(id)||list[0];
 const packs=list.filter(s=>s.cuts).map(s=>s.prefix+'Rig');
 return {list,find,get,packs,sourceAction};
})();
