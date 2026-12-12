// HYG v4.0: ecliptic J2000 unit vector, visual magnitude, B−V colour index.
const vertex=`#version 300 es
layout(location=0) in vec3 direction;
layout(location=1) in vec2 photometry;
uniform mat3 camera;
uniform vec3 projection;
uniform vec2 pan;
out vec3 tint;
out float brightness;
void main(){
 vec3 p=camera*direction;
 gl_Position=vec4(p.xy*projection.xy-pan*p.z,0.,-p.z);
 float m=photometry.x;
 float bv=photometry.y;
 tint=mix(vec3(.58,.73,1.),vec3(.99,.97,1.),smoothstep(-.4,.51,bv));
 tint=mix(tint,vec3(1.,.61,.33),smoothstep(.5,1.9,bv));
 brightness=pow(1.62,5.6-m);
 gl_PointSize=ceil(projection.z*min(28.,4.5+3.5*sqrt(brightness)));
}`
const fragment=`#version 300 es
precision highp float;
in vec3 tint;
in float brightness;
out vec4 color;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 float r=dot(d,d);
 float core=exp(-r*22.)*min(2.4,.095+brightness*.88);
 float halo=exp(-r*4.)*min(.24,brightness*.022);
 color=vec4(tint*(core+halo)*(1.-smoothstep(.65,1.,r)),1.);
}`
export async function makeSky(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
 if(!gl)throw Error('Для звёздного неба необходим WebGL 2')
 const response=await fetch('./assets/hyg.bin')
 if(!response.ok)throw Error('Не удалось загрузить каталог HYG')
 const data=new Float32Array(await response.arrayBuffer())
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
 const pan=gl.getUniformLocation(program,'pan')
 const matrix=gl.getUniformLocation(program,'camera'),projection=gl.getUniformLocation(program,'projection')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0)
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
 gl.clearColor(.014,.019,.045,1)
 let last=''
 return (camera,w,h,x,y)=>{
  const d=Math.min(devicePixelRatio,2)
  const key=[...camera,w,h,d,x,y].join()
  if(key===last)return
  last=key
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniformMatrix3fv(matrix,false,camera)
  // Pan in CSS pixels. Apply the clip-space offset before perspective division.
  gl.uniform2f(pan,2*x/w,-2*y/h)
  const focal=Math.max(w,h)*.86
  gl.uniform3f(projection,2*focal/w,2*focal/h,d*Math.min(1,Math.max(w,h)/1500+.29))
  gl.drawArrays(gl.POINTS,0,data.length/5)
 }
}
