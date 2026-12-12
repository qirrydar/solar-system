import {bodies} from './catalog.mjs'

const periods=[25.38,58.6462,-243.018,.99726968,1.02595676,.41354,.44401,-.71833,.67125,27.322,-6.3872,.378,15.79,.163,.951]
const tilt=[7.25,.03,2.64,23.44,25.19,3.13,26.73,82.23,28.32,6.68,60,4,0,0,0]
const vertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec2 uv;
uniform mat3 camera, model;
uniform vec3 center, scale;
out vec2 tex;
out vec3 world, normalView;
void main(){
 world=model*point;
 normalView=camera*world;
 gl_Position=vec4(center+normalView*scale,1.);
 tex=uv;
}`
const fragment=`#version 300 es
precision highp float;
in vec2 tex;
in vec3 world,normalView;
uniform sampler2D surface,clouds;
uniform vec3 light;
uniform int body;
out vec4 color;
void main(){
 vec4 sampleColor=texture(surface,tex);
 vec3 base=sampleColor.rgb;
 if(body==0){
  color=vec4(base*vec3(1.95,1.36,.62)*(.88+.12*normalView.z),1.);
  return;
 }
 if(body==15){
  float t=dot(world,light);
  float shadow=t<0. ? smoothstep(.96,1.03,length(world-t*light)) : 1.;
  color=vec4(base*vec3(2.1,2.,1.95)*mix(.25,1.,shadow),sampleColor.a);
  return;
 }
 vec3 n=normalize(world);
 float day=dot(n,light);
 float diffuse=.13+1.16*pow(max(day,0.),.55);
 float rim=pow(1.-clamp(normalize(normalView).z,0.,1.),3.);
 vec3 air=vec3(.055);
 if(body==3){
  base=base*vec3(.88,1.14,1.5)+vec3(0.,.04,.105);
  base=mix(base,vec3(1.),texture(clouds,tex).r*.86);
  air=vec3(.2,.52,1.);
 }
 if(body>=10)base*=vec3(1.35,1.12,1.);
 color=vec4(base*diffuse+air*rim*(.28+smoothstep(-.25,.5,day)),1.);
}`

function geometry(gl,ring,segments){
 const vertices=[],indices=[],rows=ring?1:segments/2
 for(let j=0;j<=rows;j++)for(let k=0;k<=segments;k++){
  const u=k/segments,v=j/rows,lon=(u-.5)*2*Math.PI,lat=(.5-v)*Math.PI
  const r=ring?1.12+v*1.24:Math.cos(lat)
  vertices.push(r*Math.cos(lon),r*Math.sin(lon),ring?0:Math.sin(lat),ring?v:u,ring?.5:v)
  const a=j*(segments+1)+k,b=a+segments+1
  if(j<rows&&k<segments)indices.push(a,b,a+1,b,b+1,a+1)
 }
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0)
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
 return ()=>{gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)}
}

export async function makeMeshes(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true})
 if(!gl)throw Error('Для объёмной сцены нужен WebGL 2. Включите аппаратное ускорение в браузере.')
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=Object.fromEntries(['camera','model','center','scale','light','body','surface','clouds'].map(k=>[k,gl.getUniformLocation(program,k)]))
 const sphere=geometry(gl,false,256),small=geometry(gl,false,48),ring=geometry(gl,true,256)
 const textures={}
 const maps=bodies.map(b=>'2k_'+b[1]+'.jpg')
 maps.push('2k_saturn_ring_alpha.png','clouds.jpg')
 await Promise.all([...new Set(maps)].map(async key=>{
  const img=new Image()
  img.src='assets/'+key
  await img.decode()
  const t=textures[key]=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
 }))
 gl.uniform1i(loc.clouds,1);gl.activeTexture(gl.TEXTURE1)
 gl.bindTexture(gl.TEXTURE_2D,textures['clouds.jpg'])
 gl.activeTexture(gl.TEXTURE0);gl.uniform1i(loc.surface,0)
 gl.enable(gl.DEPTH_TEST)
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 function render(items,camera,w,h,days){
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniformMatrix3fv(loc.camera,false,camera)
  const far=Math.max(1,...items.map(o=>Math.abs(o.z)+3*o.r))
  function draw({i,x,y,z,r,light},rings=false){
   const angle=days/periods[i]*Math.PI*2+(i===3?-2.52:.55)
   const c=Math.cos(angle),s=Math.sin(angle),a=tilt[i]*Math.PI/180
   const b=Math.cos(a),d=Math.sin(a)
   gl.uniformMatrix3fv(loc.model,false,[c,b*s,d*s,-s,b*c,d*c,0,-d,b])
   gl.uniform3f(loc.center,2*x/w-1,1-2*y/h,-z/far)
   gl.uniform3f(loc.scale,2*r/w,2*r/h,-r/far)
   gl.uniform3fv(loc.light,light)
   const id=rings?15:i
   gl.uniform1i(loc.body,id)
   gl.bindTexture(gl.TEXTURE_2D,textures[maps[id]])
   if(rings)ring()
   else if(r<42)small()
   else sphere()
  }
  for(const item of items)draw(item)
  gl.enable(gl.BLEND)
  for(const item of items)if(item.i===6)draw(item,true)
  gl.disable(gl.BLEND)
 }
 // Only the atlas uses stills. Render its thumbnails from the same geometry.
 canvas.width=canvas.height=420
 const thumbs=bodies.map(([name],i)=>{
  render([{i,x:210,y:210,z:0,r:i===6?88:208,light:[-.65,-.67,.36]}],[1,0,0,0,0,-1,0,1,0],420,420,0)
  return '<img alt="'+name+'" src="'+canvas.toDataURL('image/webp',.94)+'">'
 })
 return {render,thumbs}
}
