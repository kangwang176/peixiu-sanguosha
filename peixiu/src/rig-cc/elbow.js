// The source's continuous two-joint sleeve at rest. The palm and the brush
// retain their measured rigid transform. Only ~100 x 64 local cloth units
// use the elbow weights, with a delayed lower fold and a fixed shoulder.
function bindElbow(bits,stamp,makeCanvas,tile){
 const [,slot,l,t,w,h,x0,y0,width,height]=stamp
 const z=2,sw=Math.round(width*z),sh=Math.round(height*z)
 const dest=makeCanvas(sw+28,sh+38),d=dest.getContext('2d',{willReadFrequently:true})
 tile(d,bits['pose-'+slot+'.webp'],l,t,w,h,0,0,sw,sh)
 const src=d.getImageData(0,0,sw,sh).data,im=d.createImageData(dest.width,dest.height)
 const sample=im.data
 const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
 let last=-100
 return function elbow(c,phase,dx,dy){
   const k=(1-Math.cos(phase))/2,ripple=Math.sin(phase)*k
   const arm=(11*k+ripple)*Math.PI/180,bend=-(4.6*k-1.2*ripple)*Math.PI/180
   if(last!==phase){
     // The shoulder transform is applied to the entire sleeve. Evaluate
     // only the local bend here, once per column. Blend in premultiplied RGBA.
     sample.fill(0)
     for(let i=0;i<dest.width;i++){
       const a=x0+(i-14+.5)/z,weight=smooth(339,312,a),edge=smooth(308,345,a)
       // The cap island extends to x=410 but the last opaque embroidery
       // ends at 380. Its faint overscan must not rotate over the lapel.
       const edgeAlpha=1-smooth(380,389,a)
       if(!edgeAlpha)break
       const co=Math.cos(weight*bend),si=Math.sin(weight*bend)
       for(let j=0;j<dest.height;j++){
         const b=y0+(j-19+.5)/z,fold=smooth(109,151,b)*edge
         const u=a-324+fold*1.8*ripple,v=b-107-fold*(4.4*k+2*ripple)
         const x=(324+co*u-si*v-x0)*z-.5,y=(107+si*u+co*v-y0)*z-.5
         const m=Math.floor(x),n=Math.floor(y)
         if(m<0||n<0||m+1>=sw||n+1>=sh)continue
         const f=x-m,g=y-n,p=4*(m+n*sw),q=p+4*sw
         const A=src[p+3]*(1-f)*(1-g),B=src[p+7]*f*(1-g),C=src[q+3]*(1-f)*g,D=src[q+7]*f*g
         const alpha=A+B+C+D
         if(alpha<1)continue
         const dst=4*(i+j*dest.width)
         for(let ch=0;ch<3;ch++)sample[dst+ch]=(A*src[p+ch]+B*src[p+4+ch]+C*src[q+ch]+D*src[q+4+ch])/alpha
         sample[dst+3]=alpha*edgeAlpha
       }
     }
     d.putImageData(im,0,0);last=phase
   }
   c.save()
   c.translate(359+dx,87+dy);c.rotate(arm);c.translate(-359,-87)
   c.drawImage(dest,x0-14/z,y0-19/z,dest.width/z,dest.height/z)
   c.restore()
 }
}
