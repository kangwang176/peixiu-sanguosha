/* 行记原创练习图。地图每行从西到东，行序从北到南。 */
const Terrain=(()=>{
  const maps=[
    ["并州",[".....##",".#.#.#.",".......",".......","...#..#"],25,[["雁门",4,"P",1],["晋阳",15,"P",2],["介休",20,"H",1],["上党",28,"U",2]]],
    ["荆州",["..#...#",".......","#...##.","#......","##....."],10,[["襄阳",20,"D",2],["江陵",22,"H",1],["武陵",24,"P",2],["长沙",32,"P",1]]],
    ["徐州",[".....##","##.....",".......",".#...#.","...#..."],10,[["琅琊",4,"H",1],["彭城",13,"P",2],["下邳",18,"L",2],["淮阴",30,"P",2],["广陵",32,"P",1]]],
    ["豫州",["#......",".......",".#..#..",".#..#..","....#.."],16,[["许昌",8,"U",2],["陈郡",10,"P",2],["沛县",20,"P",1],["谯县",30,"P",1],["汝南",34,"H",1]]],
    ["冀州",["##.#...","......#","....#..",".......","...#..."],25,[["常山",6,"P",1],["信都",8,"D",1],["安平",10,"P",2],["邺城",19,"H",1],["清河",23,"P",2]]],
    ["青州",[".......","..#..#.","..#....","##.....","...#.##"],10,[["平原",2,"P",2],["乐安",7,"P",1],["东莱",20,"L",1],["临淄",24,"P",1],["北海",26,"H",1]]],
    ["兖州",["#.....#","......#","......#","..#....","..#...."],15,[["濮阳",1,"P",2],["济阴",10,"D",2],["泰山",24,"P",1],["陈留",26,"H",1],["山阳",29,"P",1]]],
    ["司州",[".......","...#...","##.....",".....##","...#..."],23,[["河东",2,"P",1],["河内",5,"P",2],["弘农",20,"U",1],["洛阳",32,"H",1],["荥阳",34,"P",2]]],
    ["宁州",["##..#..","......#",".......","#......",".....#."],16,[["永昌",11,"D",2],["云南",14,"P",2],["建宁",20,"H",1],["牂牁",25,"P",1],["兴古",30,"P",1]]],
    ["凉州",["#......","#......","......#","..#....",".##...."],15,[["敦煌",1,"H",1],["酒泉",12,"P",2],["张掖",18,"P",1],["武威",31,"P",1],["西平",33,"R",1]]],
    ["幽州",["......#",".......","#......","......#","..##..."],17,[["上谷",1,"P",1],["渔阳",7,"R",2],["辽西",15,"P",2],["辽东",23,"R",2],["蓟城",32,"P",1],["涿郡",34,"H",1]]],
    ["雍州",["#......","....#..",".#.....",".......",".....##"],19,[["安定",2,"P",1],["北地",5,"P",1],["新平",7,"P",1],["冯翊",17,"H",1],["扶风",21,"P",2],["长安",31,"U",2]]],
    ["梁州",["###....","....#.#","......#",".......",".....#."],16,[["阴平",7,"L",2],["武都",12,"H",1],["汉中",18,"P",2],["魏兴",24,"D",2],["梓潼",26,"P",1],["巴西",29,"P",1]]],
    ["益州",["..##...",".......","......#",".......","##....."],10,[["汶山",5,"H",1],["广汉",8,"P",2],["成都",13,"P",1],["江阳",14,"P",1],["犍为",27,"L",1],["汉嘉",31,"P",1]]],
    ["秦州",["#.....#",".......","...#...",".#.....","#..#..#"],23,[["略阳",2,"P",1],["南安",7,"P",1],["天水",10,"P",2],["陇西",27,"L",1],["狄道",33,"H",1]]],
    ["扬州",["#......","......#",".......",".#..#..","....#.."],16,[["九江",1,"P",2],["庐江",7,"P",1],["建业",10,"P",1],["丹阳",12,"H",1],["吴郡",18,"P",1],["会稽",28,"R",2]]]
  ].map(([name,rows,start,marks])=>({
    name,w:7,h:5,start,
    tiles:[...rows.join('')].flatMap((t,p)=>t==='.'?[p]:[]),
    cities:marks.map(([name,pos,k,n])=>({name,pos,n,...(k==='P'?{type:'draw'}:k==='H'?{type:'heal'}:{type:'shift',dir:k})}))
  }));
  const delta={U:[0,-1],L:[-1,0],D:[0,1],R:[1,0]};

  function step(map,pos,mask,dir,removed=mask){
    const path=[],taken=[],queue=[[dir,map.w+map.h]];
    for(let q=0;q<queue.length;q++){
      const [direction,limit]=queue[q], vector=delta[direction];
      if(!vector) continue;
      const [dx,dy]=vector;
      const from=path.length;
      for(let k=0;k<limit;k++){
        const x=pos%map.w+dx,y=Math.floor(pos/map.w)+dy;
        if(x<0||x>=map.w||y<0||y>=map.h) break;
        const next=y*map.w+x;
        if(!map.tiles.includes(next)) break;
        path.push(pos=next);
      }
      // 每段先走到终点。按沿途顺序登记，追加的自动位移也可触发城市。
      for(let j=from;j<path.length;j++){
        const i=map.cities.findIndex(city=>city.pos===path[j]);
        if(i<0)continue;
        const city=map.cities[i];
        // 新地图沿直线走到底，再执行第一处位移。位移途中经过的城市仍可领取奖励。
        if(map.reference&&city.type==='shift'&&!(removed&(1<<i))&&queue.length===1){
          queue.push([city.dir,city.n]);
        }
        if(mask & (1<<i))continue;
        mask|=1<<i;
        taken.push(i);
        if(!map.reference&&city.type==='shift') queue.push([city.dir,city.n]);
      }
    }
    return {pos,mask,path,taken};
  }

  // 广度优先搜索。一次出牌和它引发的所有位移算一步。
  function solve(map,pos=map.start,mask=0,preview=false){
    if(map.reference)return shortest(map,pos,mask,preview);
    const target=(1<<map.cities.length)-1;
    if(mask===target) return '';
    const area=map.w*map.h;
    const queue=[{pos,mask,route:''}],seen=new Set([mask*area+pos]);
    for(let i=0;i<queue.length;i++){
      const cur=queue[i];
      for(const d of 'ULDR'){
        const n=step(map,cur.pos,cur.mask,d);
        const key=n.mask*area+n.pos;
        if(seen.has(key)) continue;
        if(n.mask===target) return cur.route+d;
        seen.add(key);
        queue.push({pos:n.pos,mask:n.mask,route:cur.route+d});
      }
    }
    return null;
  }
  // 先按步数分层，再按方片消耗排同层。相同代价按西、北、东、南的探索顺序取首解。
  // 推演只移除用户点掉的内容，未点掉的箭头在试算的后续步仍可用。对局每座城只触发一次。
  function shortest(map,pos,mask,preview){
    const size=map.w*map.h,goal=(1<<map.cities.length)-1;
    const visited=new Set();
    let band=[{pos,mask,diamonds:0,route:''}];
    while(band.length){
      const next=[];
      for(const state of band.sort((a,b)=>a.diamonds-b.diamonds)){
        if(state.mask===goal)return state.route;
        const key=state.mask*size+state.pos;
        if(visited.has(key))continue;
        visited.add(key);
        for(const d of 'LURD'){
          const a=step(map,state.pos,state.mask,d,preview?mask:state.mask);
          if(!a.path.length||visited.has(a.mask*size+a.pos))continue;
          next.push({pos:a.pos,mask:a.mask,diamonds:state.diamonds+Number(d==='U'),route:state.route+d});
        }
      }
      band=next;
    }
    return null;
  }
  return {maps,step,solve};
})();
