const Glide=(()=>{
 const cam=[[0,.80,278],[6,.82,290],[12,.865,319],[18,.91,357],[24,.96,380],[38,1.03,416],[60,1.16,449],[72,1.19,450],[84,1.14,437],[100,1,405]];
 function curve(k,t){
 let j=1;while(j<k.length-1&&t>k[j][0])j++;
 const l=k[j-2]||k[j-1],a=k[j-1],b=k[j],r=k[j+1]||b;
 const h=b[0]-a[0],u=Math.min(1,Math.max(0,(t-a[0])/h));
 const slope=(a,b,i)=>(b[i]-a[i])/(b[0]-a[0]||1);
 function m(x,y){return x*y>0?2*x*y/(x+y):0}
 return a.map((v,i)=>{
 const d=slope(a,b,i),u0=m(slope(l,a,i),d),u1=m(d,slope(b,r,i));
 return v+(b[i]-v)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*u0-u*u1);
 }).slice(1)
 }
 return {curve,camera:t=>curve(cam,t)}
})();
