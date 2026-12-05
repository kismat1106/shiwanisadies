// The centre line turns back through camera depth. The cross section twists
// independently so that both faces of the pallu become visible at the turn.
const surface = `
  attribute vec2 uv;
  uniform float phase, wideDrape;
  uniform vec2 pull;
  varying vec2 weave;
  varying vec3 position, tangent, bitangent, shadowCoord;
  vec3 cloth(vec2 p) {
    float t = p.x;
    float hem = .011 * sin(t * 199.) * smoothstep(.90, 1., p.y);
    float w = p.y - .5 + hem;
    float lag = sin(t * 4.6 + phase) * .045;
    float sweep = 6.2 * t - 1.9 + lag;
    float wave = sin(sweep * .85);
    vec3 spine = vec3(1.65 * (t - .5) + .20 * sin(sweep),
                      .28 * sin(sweep + .4) + .49 * (t - .5),
                      .18 * wave * wave + .27 * cos(sweep - .42));
    float roll = -.33 + 1.82 * sin(sweep - .20) + pull.x * (.26 + .62*t);
    float width = .55 + .095 * cos(4.3 * t - 1.);
    float reed = sin(t * 24. + 1.8 * w + lag) * .027;
    spine += w * width * vec3(-.18 + .31 * cos(sweep),
                               -cos(roll), sin(roll));
    spine.z += reed * (.5 + w*w) + w*w*.10 + pull.y * sin(t*3.14)*.21;
    spine.y += pull.y * .13 * sin(sweep) + .034 * sin(12.*t + 4.*w + lag);
    // The exhibition sculpture opens into a broader drape than the cursor swatch.
    float slack = sin(3.14159*t);
    float gather = sin(14.*w + 5.*t + .4*sin(t*9.) + pull.x*.3);
    float ridge = gather * (.052 + .044*slack) + .016*sin(30.*w - 8.*t);
    spine.z += ridge * (.56 + wideDrape) + wideDrape*.16*sin(9.*t + w*3.);
    spine.y += wideDrape*(w*.42*(-cos(roll))-.24*slack*slack+.115*sin(t*8.9));
    spine.x += wideDrape*(.08*sin(8.*t)+w*.23*sin(roll));
    spine.y += .035*gather*slack*w;
    return spine;
  }
  vec3 lamp(vec3 p) {
    vec3 light = normalize(vec3(-.51, .67, .72));
    vec3 right = normalize(cross(vec3(0.,1.,0.), light));
    vec3 up = cross(light,right);
    return vec3(dot(p,right)*.79, dot(p,up)*.88, -dot(p,light)*.78);
  }
`;

const vertex = surface + `
  uniform float aspect;
  uniform bool lightPass;
  void main() {
    position = cloth(uv);
    weave = uv;
    shadowCoord = lamp(position) * .5 + .5;
    if (lightPass) {
      gl_Position = vec4(lamp(position), 1.);
    } else {
      tangent = normalize(cloth(uv + vec2(.0007,0.)) - position);
      bitangent = normalize(cloth(uv + vec2(0.,.0007)) - position);
      float yaw = .16 * pull.x;
      vec2 rot = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * position.xz;
      vec2 projected = vec2(rot.x, position.y * aspect);
      gl_Position = vec4(projected * min(.98, 1.66/aspect), -rot.y*.45, 1.-rot.y*.20);
    }
  }`;

const fragment = `
  precision highp float;
  uniform sampler2D textile, relief, shadows;
  uniform bool lightPass;
  varying vec2 weave;
  varying vec3 position, tangent, bitangent, shadowCoord;

  float visibility() {
    float sum = 0.;
    for (int j=-1;j<=1;j++) {
      for (int i=-1;i<=1;i++) {
        vec2 packedDepth = texture2D(shadows,shadowCoord.xy + vec2(float(i),float(j))/512.).rg;
        float depth = packedDepth.r + packedDepth.g/255.;
        sum += step(shadowCoord.z - .0045,depth);
      }
    }
    return .40 + .60*sum/9.;
  }
  void main() {
    if (lightPass) {
      float z = gl_FragCoord.z * 255.;
      gl_FragColor = vec4(floor(z)/255.,fract(z),0.,1.);
      return;
    }
    vec3 color = texture2D(textile,weave).rgb;
    vec3 map = texture2D(relief,weave).rgb;
    vec3 t = normalize(tangent);
    vec3 n = normalize(cross(bitangent,t));
    vec3 b = normalize(cross(t,n));
    if (!gl_FrontFacing) n = -n;
    n = normalize(n + .78*((map.r*2.-1.)*t + (map.g*2.-1.)*b));
    vec3 v = normalize(vec3(0.,0.,4.)-position);
    if (dot(n,v)<0.) n=-n;
    vec3 l = normalize(vec3(-.51,.67,.72)), h = normalize(l+v);
    float nl = max(.001,dot(n,l)), nv = max(.001,dot(n,v)), nh = max(.001,dot(n,h));
    float rough = clamp(map.b,.26,.82), a2 = pow(rough,4.);
    float d = a2 / (3.14159 * pow(nh*nh*(a2-1.)+1.,2.));
    float k = (rough+1.)*(rough+1.)*.125;
    float smith = 1. / (4.*(nv*(1.-k)+k)*(nl*(1.-k)+k));
    float metal = smoothstep(.10,.48,color.g) * .88;
    vec3 albedo = pow(color,vec3(2.2));
    vec3 f0 = mix(vec3(.042),albedo,metal);
    vec3 fresnel = f0 + (1.-f0)*pow(1.-max(0.,dot(v,h)),5.);
    vec3 direct = (albedo*(1.-.65*metal) + d*smith*fresnel) * nl * 1.6;
    float sheen = pow(1.-nv,3.) * (.11 + .10*abs(dot(b,h)));
    vec3 radiance = .32*albedo + visibility() * direct + sheen*color;
    gl_FragColor = vec4(pow(max(radiance,vec3(0.)),vec3(1./2.2)),1.);
  }`;

function makeGrid(columns, rows) {
  const coords = [];
  const faces = [];
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      coords.push(x / columns, y / rows);
      if (x < columns && y < rows) {
        const a = y * (columns + 1) + x;
        const b = a + columns + 1;
        faces.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  return { coords: new Float32Array(coords), faces: new Uint16Array(faces) };
}

export async function loadFabric(canvas) {
  const images = await Promise.all(['embroidered-silk.webp', 'silk-relief.webp'].map(async name => {
    const image = new Image();
    image.src = new URL('../assets/artwork/' + name, import.meta.url);
    await image.decode();
    return image;
  }));
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL unavailable');
  const program = gl.createProgram();
  const shaders = [], buffers = [];
  const textures = [gl.createTexture(), gl.createTexture(), gl.createTexture()];
  const shadowTarget = gl.createFramebuffer();
  const shadowDepth = gl.createRenderbuffer();
  function dispose() {
    buffers.forEach(buffer => gl.deleteBuffer(buffer));
    shaders.forEach(shader => gl.deleteShader(shader));
    textures.forEach(texture => gl.deleteTexture(texture));
    gl.deleteFramebuffer(shadowTarget);
    gl.deleteRenderbuffer(shadowDepth);
    gl.deleteProgram(program);
  }
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const { coords, faces } = makeGrid(200, 36);
    for (const [target, data] of [[gl.ARRAY_BUFFER, coords], [gl.ELEMENT_ARRAY_BUFFER, faces]]) {
      const buffer = gl.createBuffer();
      buffers.push(buffer);
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, data, gl.STATIC_DRAW);
    }
    const uv = gl.getAttribLocation(program, 'uv');
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
    textures.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (i < 2) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, images[i]);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i === 2 ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, i === 2 ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(program, ['textile','relief','shadows'][i]), i);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures[2], 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, shadowDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 512, 512);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, shadowDepth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error('Fabric shadow buffer unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST);
    const location = name => gl.getUniformLocation(program, name);
    gl.uniform1f(location('wideDrape'), canvas.classList.contains('collection-sculpture') ? 1 : 0);
    const phase = location('phase'), pull = location('pull'), aspect = location('aspect'), lightPass = location('lightPass');
    return {
      dispose,
      render(time, x, y) {
        const scale = Math.min(window.devicePixelRatio || 1, 1.5);
        const width = Math.max(1, Math.round(canvas.clientWidth * scale));
        const height = Math.max(1, Math.round(canvas.clientHeight * scale));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        gl.viewport(0, 0, width, height);
        gl.uniform1f(aspect, width / height);
        gl.uniform1f(phase, time);
        gl.uniform2f(pull, x, y);
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.uniform1i(lightPass, 1);
        gl.viewport(0, 0, 512, 512);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, textures[2]);
        gl.uniform1i(lightPass, 0);
        gl.viewport(0, 0, width, height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      }
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
