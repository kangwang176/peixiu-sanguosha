// Transform vertices in local coordinates. Keep UVs in bind-pose space so that
// the hand grips its brush while the elbow and shoulder act independently.
function renderer(images){
 let canvas=createCanvas(2,2),gl
 try{gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false})}catch{}
 const textures=new Map(),grids=new Map()
 let vbo,ibo,program
 let surface,output,bytes,planeWidth=0,planeHeight=0
 const vertices=new Float32Array(5400*6)
 function init(){
  function shader(type,code){
   const h=gl.createShader(type)
   gl.shaderSource(h,code);gl.compileShader(h)
   if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h))
   gl.attachShader(program,h);gl.deleteShader(h)
  }
  program=gl.createProgram()
  shader(gl.VERTEX_SHADER,'#version 300 es\n'+
   'layout(location=0)in vec2 p;layout(location=1)in vec2 uv;layout(location=2)in vec2 params;out vec2 s;out vec2 g;'+
   'void main(){s=uv;g=params;gl_Position=vec4(p.x/800.-1.,1.-p.y/450.,0.,1.);}')
  shader(gl.FRAGMENT_SHADER,'#version 300 es\n'+
   'precision mediump float;uniform sampler2D img;in vec2 s;in vec2 g;out vec4 pixel;'+
   'void main(){vec4 v=texture(img,s);pixel=vec4(v.rgb*g.x,v.a)*g.y;}')
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.STREAM_DRAW)
  for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,2,gl.FLOAT,false,24,8*i)
  }
  ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,5400*12,gl.DYNAMIC_DRAW)
 }
 function closeGL(){
  if(!gl)return
  for(const obj of textures.values())if(obj.handle)gl.deleteTexture(obj.handle)
  if(vbo)gl.deleteBuffer(vbo)
  if(ibo)gl.deleteBuffer(ibo)
  if(program)gl.deleteProgram(program)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  gl=null;textures.clear()
 }
 if(gl)try{init()}catch{closeGL()}
 function begin(quality){
  if(gl?.isContextLost())closeGL()
  const target=gl?(quality>.82?1:quality>.5?.75:quality>.28?.5:.375):(quality>.5?.55:.375)
  if(planeWidth!==Math.round(1600*target)||!gl&&!surface){
   planeWidth=Math.round(1600*target);planeHeight=Math.round(900*target)
   canvas.width=planeWidth;canvas.height=planeHeight
   if(gl)gl.viewport(0,0,planeWidth,planeHeight)
   else{
    if(!surface){
     canvas=createCanvas(planeWidth,planeHeight)
     surface=canvas.getContext('2d')
    }
    output=surface.createImageData(planeWidth,planeHeight)
    bytes=output.data
   }
  }
  if(gl)gl.clear(gl.COLOR_BUFFER_BIT)
  else bytes.fill(0)
 }
 function texture(name){
  let table=textures.get(name)
  if(!table){
   const img=images[name+'.webp']
   const w=img.width,h=img.height
   table={w,h}
   if(gl){
    const id=table.handle=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,id)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,name==='scale'?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    // ImageBitmap may be created with different alpha unpack flags. Browser
    // defaults premultiply alpha when creating a bitmap.
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    gl.generateMipmap(gl.TEXTURE_2D)
   }else{
    const scratch=createCanvas(w,h),c=scratch.getContext('2d',{willReadFrequently:true})
    c.drawImage(img,0,0)
    table.data=c.getImageData(0,0,w,h).data
    scratch.width=scratch.height=1
   }
   textures.set(name,table)
  }
  return table
 }
 function indices(cols,rows){
  const key=(cols<<10)|rows
  if(!grids.has(key)){
   let n=0
   const list=new Uint16Array(cols*rows*6)
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+cols+1
    list[n++]=a;list[n++]=a+1;list[n++]=b
    list[n++]=b;list[n++]=a+1;list[n++]=b+1
   }
   grids.set(key,list)
  }
  return grids.get(key)
 }
 function patch(name,cols,rows,fn){
  const tex=texture(name),order=indices(cols,rows)
  let offset=0
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const a=i/cols,b=j/rows
    const [x,y,u=a,v=b,g=1,f=1]=fn(a,b,i,j)
    vertices[offset++]=x;vertices[offset++]=y
    vertices[offset++]=u;vertices[offset++]=v
    vertices[offset++]=g;vertices[offset++]=f
  }
  if(gl){
   gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices,0,offset)
   gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,order)
   gl.bindTexture(gl.TEXTURE_2D,tex.handle)
   gl.drawElements(gl.TRIANGLES,order.length,gl.UNSIGNED_SHORT,0)
  }else{
   const sx=planeWidth/1600,sy=planeHeight/900
   for(let k=0;k<offset;k+=6){vertices[k]*=sx;vertices[k+1]*=sy;vertices[k+2]*=tex.w;vertices[k+3]*=tex.h}
   for(let k=0;k<order.length;k+=3)triangle(tex,6*order[k],6*order[k+1],6*order[k+2],name==='scale')
  }
 }
 // Software path for browsers with WebGL disabled. Sample one row at a
 // time with incremental UVs. No source image swapping or video required.
 function triangle(tex,a,b,c,tile){
  const v=vertices,W=planeWidth,H=planeHeight
  const x=v[a],y=v[a+1],r=v[b],s=v[b+1],e=v[c],f=v[c+1]
  const x0=Math.max(0,Math.floor(Math.min(x,r,e))),x1=Math.min(W,Math.ceil(Math.max(x,r,e)))
  const y0=Math.max(0,Math.floor(Math.min(y,s,f))),y1=Math.min(H,Math.ceil(Math.max(y,s,f)))
  if(x0>=x1||y0>=y1)return
  const d=(r-x)*(f-y)-(s-y)*(e-x)
  if(Math.abs(d)<1e-6)return
  const dx1=(f-y)/d,dx2=(y-s)/d,dy1=(x-e)/d,dy2=(r-x)/d
  const src=tex.data,w=tex.w,h=tex.h,o=bytes
  for(let j=y0;j<y1;j++){
   let u=(x0+.5-x)*dx1+(j+.5-y)*dy1,l=(x0+.5-x)*dx2+(j+.5-y)*dy2
   for(let i=x0;i<x1;i++,u+=dx1,l+=dx2){
    if(u<0||l<0||u+l>1)continue
    const t=1-u-l
    let tx=v[a+2]*t+v[b+2]*u+v[c+2]*l,ty=v[a+3]*t+v[b+3]*u+v[c+3]*l
    if(tile)ty-=h*Math.floor(ty/h)
    const xk=Math.min(w-1,Math.max(0,tx|0)),yk=Math.min(h-1,Math.max(0,ty|0))
    const at=(xk+yk*w)*4
    if(!src[at+3])continue
    const live=src[at+3]*(v[a+5]*t+v[b+5]*u+v[c+5]*l)
    const k=(i+j*W)*4,under=o[k+3]*(1-live/255),weight=under+live
    if(weight<.5)continue
    const factor=live*(v[a+4]*t+v[b+4]*u+v[c+4]*l)/weight
    for(let z=0;z<3;z++)o[k+z]=src[at+z]*factor+o[k+z]*under/weight
    o[k+3]=weight
   }
  }
 }
 function show(c){
  if(!gl)surface.putImageData(output,0,0)
  c.drawImage(canvas,0,0,1600,900)
 }
 function dispose(){
  closeGL();textures.clear();grids.clear()
  canvas.width=canvas.height=1
  output=bytes=surface=null
 }
 return {begin,patch,show,dispose,get backend(){return gl?'webgl2':'software'}}
}
const render=renderer(assets)
