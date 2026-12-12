import {bodies} from './catalog.mjs'

const periods=[25.38,58.6462,-243.018,.99726968,1.02595676,.41354,.44401,-.71833,.67125,27.322,-6.3872,.378,15.79,.163,.951]
const tilt=[7.25,.03,2.64,23.44,25.19,3.13,26.73,82.23,28.32,6.68,60,4,0,0,0]
const vertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec2 uv;
uniform mat3 camera, model;
uniform vec3 center, scale;
uniform highp sampler2D lola;
uniform highp int body;
uniform vec2 satellite;
out vec2 tex;
out vec3 world, normalView;
void main(){
 float radius=1.;
 if(body==9)radius+=(textureLod(lola,uv,3.).r*20.4-10.)/1737.4;
 if(body==16)radius=1.006;
 if(satellite.y>0.){
  float seed=satellite.x;
  vec3 shape=vec3(1.09,.94,.84);
  radius*=1.+satellite.y*(.052*sin(point.x*5.+seed)*cos(point.z*7.)+.035*sin(8.*point.y+seed));
  world=model*(point*mix(vec3(1.),shape,satellite.y))*radius;
 }else world=model*point*radius;
 normalView=camera*world;
 gl_Position=vec4(center+normalView*scale,1.);
 tex=uv;
}`
const fragment=`#version 300 es
precision highp float;
in vec2 tex;
in vec3 world,normalView;
uniform highp sampler2D surface,clouds,terrain,water,lola;
uniform mat3 camera,model;
uniform float wind;
uniform vec3 light;
uniform highp int body;
uniform vec2 satellite;
out vec4 color;
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
 vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 e=vec3(1.,0.,0.);
 return mix(mix(mix(hash(a),hash(a+e.xyy),f.x),mix(hash(a+e.yxy),hash(a+e.xxy),f.x),f.y),
            mix(mix(hash(a+e.yyx),hash(a+e.xyx),f.x),mix(hash(a+e.yxx),hash(a+1.),f.x),f.y),f.z);
}
void main(){
 vec4 sampleColor=texture(surface,tex);
 vec3 base=sampleColor.rgb;
 if(body==0){
  vec3 p=normalize(transpose(model)*world);
  float phase=wind*36.;
  float detail=1.-smoothstep(.006,.026,length(fwidth(p)));
  float cell=noise3(p*31.+phase);
  float grain=noise3(p*139.+cell*1.6+phase*2.);
  float fine=noise3(p*286.+phase*3.);
  float activity=base.g-.53;
  float heat=.61+.37*activity+.14*(cell-.5)+detail*(.29*(grain-.5)+.19*(fine-.5));
  float mu=clamp(normalize(normalView).z,0.,1.);
  heat+=.31*(mu-.55);
  vec3 plasma=mix(vec3(.94,.24,.028),vec3(1.,.72,.17),smoothstep(.04,.65,heat));
  plasma=mix(plasma,vec3(1.,.985,.80),smoothstep(.46,1.01,heat));
  float spots=smoothstep(.72,.86,noise3(p*14.))*(1.-smoothstep(.04,.23,base.g))*.74;
  color=vec4(plasma*(1.-spots),1.);
  return;
 }
 if(body==15){
  float t=dot(world,light);
  float shadow=t<0. ? smoothstep(.96,1.03,length(world-t*light)) : 1.;
  color=vec4(base*vec3(2.1,2.,1.95)*mix(.25,1.,shadow),sampleColor.a);
  return;
 }
 vec3 n=normalize(world);
 vec3 eye=transpose(camera)*vec3(0.,0.,1.);
 float day=dot(n,light);
 float rim=1.-clamp(dot(n,eye),0.,1.);
 vec2 weather=tex+vec2(wind,0.);
 if(body==16){
  float cover=texture(clouds,weather).r;
  vec3 shade=mix(vec3(.026,.05,.105),vec3(1.),smoothstep(-.08,.55,day));
  color=vec4(shade,cover*.93);
  return;
 }
 float lon=(tex.x-.5)*6.2831853;
 vec3 east=model*vec3(-sin(lon),cos(lon),0.);
 vec3 north=normalize(cross(n,east));
 vec3 bump=n;
 vec3 air=vec3(.035);
 vec3 spec=vec3(0.);
 float shadow=1.;
 if(body==3){
  float ocean=texture(water,tex).r;
  vec2 slope=(texture(terrain,tex).rg-vec2(128./255.))*7.;
  bump=normalize(n+(east*slope.x+north*slope.y)*(1.-ocean));
  base=mix(base*vec3(1.,1.16,1.08),base*vec3(.62,.95,1.45)+vec3(.006,.025,.065),ocean);
  vec2 shift=vec2(dot(light,east),-dot(light,north))*.0028/max(.28,day);
  shadow=1.-.48*texture(clouds,weather+shift).r;
  float shine=max(dot(n,normalize(light+eye)),0.);
  spec=vec3(1.,.89,.7)*ocean*smoothstep(.0,.25,day)*(.54*pow(shine,95.)+.11*pow(shine,16.));
  air=vec3(.16,.54,1.1);
 }else if(body==9){
  vec2 t=1./vec2(textureSize(lola,0));
  float dx=texture(lola,tex+vec2(t.x,0.)).r-texture(lola,tex-vec2(t.x,0.)).r;
  float dy=texture(lola,tex+vec2(0.,t.y)).r-texture(lola,tex-vec2(0.,t.y)).r;
  bump=normalize(n+7.*(dy*north-dx*east));
 }else if(body==1||body==4||body>=10||body==5||body==2){
  vec2 t=1./vec2(textureSize(surface,0));
  float dx=texture(surface,tex+vec2(t.x,0.)).r-texture(surface,tex-vec2(t.x,0.)).r;
  float dy=texture(surface,tex+vec2(0.,t.y)).r-texture(surface,tex-vec2(0.,t.y)).r;
  float strength=body==5||body==2?.38:1.55;
  bump=normalize(n+strength*(north*dy-east*dx));
  if(body==4)air=vec3(.42,.2,.11);
 }
 if(satellite.x>0.){
  float id=satellite.x;
  vec3 p=normalize(transpose(model)*world);
  float q=noise3(p*5.+id)+.36*noise3(p*21.);
  float grain=noise3(p*100.);
  base=vec3(dot(base,vec3(.32,.54,.14)))*mix(vec3(.89,.88,.86),vec3(1.26,1.09,.91),fract(id*.357))*(.74+.4*q);
  if(id==501.)base=mix(vec3(.61,.26,.08),vec3(1.15,.94,.54),smoothstep(.2,1.1,q))*(.82+.28*grain);
  if(id==502.)base=vec3(1.,.91,.73)*(.85+.16*grain)-vec3(.21,.32,.4)*(1.-smoothstep(.0,.032,abs(q-.6)));
  if(id==606.){base=vec3(.96,.63,.24)*(.87+.09*q);air=vec3(.61,.59,.65);bump=n;}
  if(id==602.||id==605.||id==601.||id==801.)base=base*.63+vec3(.42,.46,.49);
 }else if(body>=10)base*=vec3(1.35,1.12,1.);
 float diffuse=.085+1.12*pow(max(dot(bump,light),0.),.64)*smoothstep(-.09,.075,day);
 vec3 atmosphere=air*(pow(rim,3.)+.085*rim)*(.14+smoothstep(-.25,.48,day));
 color=vec4((base*diffuse+spec)*shadow+atmosphere,1.);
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
 const loc=Object.fromEntries(['satellite','camera','model','center','scale','light','body','surface','clouds','water','terrain','lola','wind'].map(k=>[k,gl.getUniformLocation(program,k)]))
 const tiny=geometry(gl,false,12),sphere=geometry(gl,false,256),small=geometry(gl,false,48),ring=geometry(gl,true,256)
 const textures={}
 const maps=bodies.map(b=>['moon','mars','earth_daymap'].includes(b[1])?b[1]+'.webp':'2k_'+b[1]+'.jpg')
 maps.push('2k_saturn_ring_alpha.png','clouds.jpg','normal.png','specular.png','lola.png')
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
 for(const [j,key] of ['clouds','terrain','water','lola'].entries()){
  gl.uniform1i(loc[key],j+1)
  gl.activeTexture(gl.TEXTURE1+j)
  gl.bindTexture(gl.TEXTURE_2D,textures[maps[16+j]])
 }
 gl.activeTexture(gl.TEXTURE0);gl.uniform1i(loc.surface,0)
 gl.enable(gl.DEPTH_TEST)
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 function render(items,camera,w,h,days){
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniformMatrix3fv(loc.camera,false,camera)
  const far=Math.max(1,...items.map(o=>Math.abs(o.z)+3*o.r))
  gl.uniform1f(loc.wind,(days*.013)%1)
  function draw({i,x,y,z,r,light,satellite},id=i){
   gl.uniform2f(loc.satellite,satellite?(satellite.id||2009):0,satellite&&!(satellite.r>180)?1:0)
   const angle=days/(satellite?.P||periods[i])*Math.PI*2+(i===3?-2.52:.55)
   const c=Math.cos(angle),s=Math.sin(angle),a=tilt[i]*Math.PI/180
   const b=Math.cos(a),d=Math.sin(a)
   if(i===6){
    // J2000 Saturn pole in ecliptic coordinates, also used by the rings.
    const z=[.08548,.46244,.88252],h=Math.hypot(z[0],z[1])
    const x=[-z[1]/h,z[0]/h,0],y=[-z[2]*x[1],z[2]*x[0],h]
    gl.uniformMatrix3fv(loc.model,false,[...x.map((v,k)=>v*c+y[k]*s),...y.map((v,k)=>v*c-x[k]*s),...z])
   }else gl.uniformMatrix3fv(loc.model,false,[c,b*s,d*s,-s,b*c,d*c,0,-d,b])
   gl.uniform3f(loc.center,2*x/w-1,1-2*y/h,-z/far)
   gl.uniform3f(loc.scale,2*r/w,2*r/h,-r/far)
   gl.uniform3fv(loc.light,light)

   gl.uniform1i(loc.body,id)
   gl.bindTexture(gl.TEXTURE_2D,textures[maps[id]])
   if(id===15)ring()
   else if(r<5)tiny()
   else if(r<42)small()
   else sphere()
  }
  for(const item of items)draw(item)
  gl.enable(gl.BLEND)
  for(const item of items)if(item.i===6)draw(item,15)
  gl.enable(gl.CULL_FACE)
  for(const item of items)if(item.i===3)draw(item,16)
  gl.disable(gl.CULL_FACE)
  gl.disable(gl.BLEND)
 }
 // Only the atlas uses stills. Render its thumbnails from the same geometry.
 canvas.width=canvas.height=420
 const thumbs=bodies.map(([name],i)=>{
  render([{i,x:210,y:210,z:0,r:i===6?88:208,light:[-.65,-.67,.36]}],[1,0,0,0,0,-1,0,1,0],420,420,0)
  return '<img alt="'+name+'" src="'+canvas.toDataURL('image/webp',.94)+'">'
 })
 function portrait(satellite){
  const c=document.createElement('canvas');c.width=c.height=320
  const w=canvas.width,h=canvas.height,r=Math.min(w,h,340)*.44
  render([{i:12,satellite,x:w/2,y:h/2,z:0,r,light:[-.65,-.67,.36]}],[1,0,0,0,0,-1,0,1,0],w,h,0)
  c.getContext('2d').drawImage(canvas,w/2-r*1.14,h/2-r*1.14,r*2.28,r*2.28,0,0,320,320)
  return '<img alt="'+satellite.title+'" src="'+c.toDataURL('image/webp',.9)+'">'
 }
 return {render,thumbs,portrait}
}
