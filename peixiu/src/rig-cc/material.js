// Project the whole decorated band along the turning waist. Coordinates are
// in the 121 x 76 silk5 island. The jade and its gold mount sit below the
// pale front lapel, with less space between studs on the receding side.
// Sample along the curved piping, keeping the silhouette and end seams fixed.
function beltPerspective(p,w,h){
 const src=p.slice(),mx=w/121,my=h/76
 const arc=x=>.00375*(x-38)*(x-38)
 const map=[[10,10],[30,24],[54,39],[70,50],[90,74],[108,99],[118,118]]
 for(let i=0,k=1;i<w;i++){
   const x=(i+.5)/mx
   if(x<=10||x>=118)continue
   while(x>map[k][0])k++
   const [l,a]=map[k-1],[r,b]=map[k]
   const u=a+(b-a)*(x-l)/(r-l),du=u*mx-.5,m=Math.floor(du),f=du-m
   const dv=(arc(u)-arc(x))*my
   for(let j=0;j<h;j++){
     const q=4*(j*w+i),n=Math.floor(j+dv),g=j+dv-n
     if(!p[q+3]||n<0||n+1>=h)continue
     const s=4*(n*w+m),t=s+4*w
     const A=(1-f)*(1-g)*src[s+3],B=f*(1-g)*src[s+7]
     const C=(1-f)*g*src[t+3],D=f*g*src[t+7],alpha=A+B+C+D
     if(alpha<1)continue
     for(let d=0;d<3;d++)p[q+d]=(A*src[s+d]+B*src[s+d+4]+C*src[t+d]+D*src[t+d+4])/alpha
   }
 }
}

// Shade the six silk islands once before playback.
function clothCache(bits,makeCanvas,binding){
 const source=bits['cc-actor.webp'],w=source.width,h=source.height
 const cache=makeCanvas(w,h),c=cache.getContext('2d',{willReadFrequently:true})
 c.drawImage(source,0,0)
 const mx=w/binding.size[0],my=h/binding.size[1]
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=(l,r,x)=>{const z=sat((x-l)/(r-l));return z*z*(3-2*z)}
 // Reuse the largest island's workspace only during this atlas preparation.
 const islands=Array.from({length:6},(_,i)=>{
   const [l,t,W,H,x0,y0,z]=binding['silk'+i]
   return {x:Math.round(l*mx),y:Math.round(t*my),tw:Math.round(W*mx),th:Math.round(H*my),W,H,x0,y0,z}
 })
 const count=4*Math.max(...islands.map(({tw,th})=>tw*th))
 const diffuse=new Float32Array(count),near=new Float32Array(count),tmp=new Float32Array(count)
 // Radius filters use associated alpha inside each island. Discard the
 // filtered coverage so neither border alignment nor the UV cuts can move.
 function smoothField(input,out,w,h,r){
   function pass(src,dst,cols,rows,sx,sy){
     for(let j=0;j<rows;j++)for(let d=0;d<4;d++){
       const base=j*sy+d
       let a=0
       for(let i=-r;i<=r;i++)a+=src[base+Math.max(0,i)*sx]
       for(let i=0;i<cols;i++){
         dst[base+i*sx]=a/(2*r+1)
         a+=src[base+Math.min(cols-1,i+r+1)*sx]-src[base+Math.max(0,i-r)*sx]
       }
     }
   }
   // The horizontal pass consumes all source pixels before we write back.
   pass(input,tmp,w,h,4,w*4);pass(tmp,out,h,w,w*4,4)
 }
 for(let i=0;i<islands.length;i++){
   const {x,y,tw,th,W,H,x0,y0,z}=islands[i]
   const im=c.getImageData(x,y,tw,th),p=im.data
   diffuse.set(p)
   for(let k=0;k<p.length;k+=4)for(let d=0;d<3;d++)diffuse[k+d]*=p[k+3]
   const belt=i===5,radius=belt?2:5
   smoothField(diffuse,near,tw,th,1)
   smoothField(diffuse,diffuse,tw,th,radius)
   smoothField(diffuse,diffuse,tw,th,radius)
   for(let k=0;k<p.length;k+=4){
     if(!p[k+3])continue
     const X=x0+((k/4)%tw)*W/(tw*z),Y=y0+Math.floor(k/4/tw)*H/(th*z)
     const R=p[k],G=p[k+1],B=p[k+2],L=R*.25+G*.6+B*.15
     const gold=smooth(-8,25,R-B)*smooth(54,150,L)
     const jade=belt?smooth(4,35,G-R)*smooth(80,140,L):0
     const hi=smooth(62,173,L)
     const lower=smooth(197,300,Y),cool=smooth(306,435,X)
     const crisp=belt ? .325+.19*jade : .32-.025*gold
     const broad=belt ? .15+.045*gold-.12*jade : .239+.10*hi+.054*gold
     const a=Math.max(.001,near[k+3]),b=Math.max(.001,diffuse[k+3])
     for(let j=0;j<3;j++){
       let v=p[k+j]*crisp+near[k+j]/a*(1-crisp-broad)+diffuse[k+j]/b*broad
       // Cool reflected sky in the folds, subdued red leather, warm raised
       // edges. Compress specular light more than the surrounding midtones.
       if(belt){
         const gleam=1-.107*hi-.041*gold+.10*jade
         v=v*gleam+(j===0?-2:j===1?-2:4)+2*cool
         if(j===0)v-=4*gold
       }else{
         const shade=(1-.063*cool-.023*lower-.092*smooth(188,162,Y))
         const bounce=lower*(j===0?-4:j===1?0:2)
         const pigment=j===0?61:j===1?37:81
         const tone=(v-pigment)*(.976-.226*hi-.024*gold)+pigment
         v=shade*tone+(j===0?0:j===1?0:2)+bounce
         if(j===0)v+=2*gold
       }
       p[k+j]=v
     }
   }
   if(belt)beltPerspective(p,tw,th)
   c.putImageData(im,x,y)
 }
 return cache
}
