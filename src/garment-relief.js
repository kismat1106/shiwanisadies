// A shallow displacement surface for each illustrated collection plate.
// The framing uses the same cover crop as the static image underneath it.
const shapes = {
  sarees: 'sin(19.*uv.x+4.*uv.y)*.35 + sin(8.*uv.x-5.*uv.y)*.5',
  'designer-sarees': 'sin(11.*uv.x+8.*uv.y+sin(uv.y*8.))*.8',
  kurthas: 'cos(24.*uv.x)*(.22+.5*uv.y)+sin(uv.y*7.)*.2',
  blouses: 'cos(length(uv-vec2(.58,.18))*17.)*.46',
  menswear: 'clamp(1.-abs(uv.x-.46-uv.y*.29)*6.,0.,1.)*.85-.35'
};

export async function initRelief(opening, category) {
  const photo = opening.querySelector('.room-image');
  try { await photo.decode(); } catch { return; }
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!motion.matches || !(category in shapes)) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'room-relief';
  canvas.setAttribute('aria-hidden','true');
  const gl = canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
  if (!gl) return;
  const vertex = `attribute vec2 uv; varying vec2 tex; varying float shade;
    uniform vec2 pull,crop; uniform float offset;
    void main(){
      tex=(uv-.5)*crop+.5;
      float height=${shapes[category]};
      vec2 edge=sin(3.14159*uv);
      float pin=edge.x*edge.y;
      vec2 shift=pull*height*pin*.065;
      shift.y+=sin(uv.x*8.+offset)*pin*.003;
      gl_Position=vec4((uv+shift)*vec2(2.,-2.)+vec2(-1.,1.),height*.1,1.);
      shade=1.+(pull.x*.045+pull.y*.018)*height*pin;
    }`;
  const fragment='precision mediump float; uniform sampler2D plate; varying vec2 tex; varying float shade; void main(){gl_FragColor=vec4(texture2D(plate,tex).rgb*shade,1.);}';
  const program=gl.createProgram();
  const shaders=[], buffers=[];
  let texture, frame=0, visible=true;
  function release() {
    cancelAnimationFrame(frame);
    buffers.forEach(b=>gl.deleteBuffer(b));
    shaders.forEach(s=>gl.deleteShader(s));
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    photo.parentElement.classList.remove('has-relief');
  }
  try {
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const points=[], indices=[];
    const across=68, down=72;
    for (let j=0;j<=down;j++) for (let i=0;i<=across;i++) {
      points.push(i/across,j/down);
      if (i<across && j<down) {
        const k=j*(across+1)+i;
        indices.push(k,k+1,k+across+1,k+1,k+across+2,k+across+1);
      }
    }
    for(const [target,data] of [[gl.ARRAY_BUFFER,new Float32Array(points)],[gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices)]]) {
      const buffer=gl.createBuffer();
      buffers.push(buffer);
      gl.bindBuffer(target,buffer);
      gl.bufferData(target,data,gl.STATIC_DRAW);
    }
    const coord=gl.getAttribLocation(program,'uv');
    gl.enableVertexAttribArray(coord);
    gl.vertexAttribPointer(coord,2,gl.FLOAT,false,0,0);
    texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,photo);
    for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE);
    for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR);
    const pull=gl.getUniformLocation(program,'pull'),crop=gl.getUniformLocation(program,'crop'),offset=gl.getUniformLocation(program,'offset');
    photo.after(canvas);
    let x=0,y=0,tx=0,ty=0;
    function draw(t) {
      frame=0;
      if(!visible || document.hidden || !motion.matches) return;
      const dpr=Math.min(1.4,devicePixelRatio);
      const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
      if(canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
      x+=(tx-x)*.12; y+=(ty-y)*.12;
      const ratio=(w/h)/(photo.naturalWidth/photo.naturalHeight);
      gl.viewport(0,0,w,h);
      gl.uniform2f(crop,Math.min(1,ratio),Math.min(1,1/ratio));
      gl.uniform2f(pull,x,y);
      gl.uniform1f(offset,x*2+y);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      photo.parentElement.classList.add('has-relief');
      if(Math.abs(tx-x)+Math.abs(ty-y)>.002) schedule();
    }
    function schedule() { if(!frame) frame=requestAnimationFrame(draw); }
    opening.addEventListener('pointermove',e=>{
      const rect=opening.getBoundingClientRect();
      tx=e.clientX/rect.width*2-1;ty=(e.clientY-rect.top)/rect.height*2-1;schedule();
    },{passive:true});
    opening.addEventListener('pointerleave',()=>{tx=ty=0;schedule();});
    if(matchMedia('(pointer:coarse)').matches) addEventListener('scroll',()=>{ty=Math.min(1,scrollY/innerHeight*2);schedule();},{passive:true});
    new ResizeObserver(schedule).observe(canvas);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(opening);
    motion.addEventListener('change',()=>{canvas.hidden=!motion.matches;photo.parentElement.classList.remove('has-relief');schedule();});
    document.addEventListener('visibilitychange',schedule);
    canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;photo.parentElement.classList.remove('has-relief');});
    addEventListener('pagehide',e=>{if(!e.persisted) release();});
    schedule();
  } catch { release(); canvas.remove(); }
}
