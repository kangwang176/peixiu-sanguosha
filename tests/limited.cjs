'use strict';
// Independent 30 fps reference cues, shared by the offline browser checks.
const skins={default:'地载十六州',xingyu:'行舆开秘',buzhang:'步丈山河'};
const faction=id=>id==='default'||id==='buzhang'?'魏':'晋';
const timelines={
 buzhang:{prefix:'bz',entrance:[0,101],idle:[101,382],attack:[382,451],skill:[451,517]}
};
function timeline(skin){
 const {prefix,...cuts}=timelines[skin];
 const homeFrames=cuts.idle[1]-cuts.idle[0];
 return {name:skins[skin],prefix,cuts,homeFrames,duration:Math.max(...Object.values(cuts).map(([,end])=>end))/30};
}
module.exports={skins,limited:Object.keys(timelines),timeline,faction};
