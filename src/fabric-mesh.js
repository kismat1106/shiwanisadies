// The UV grid is both the pattern cut and the material coordinate system.
// Fold the surface in object space so embroidery stays stitched to the hem.
const vertex = `
  attribute vec2 uv;
  varying vec2 weave;
  varying vec3 normal;
  uniform float phase;
  uniform vec2 pull;
  uniform float aspect;

  vec3 drape(vec2 p) {
    float u = p.x, v = p.y - .5;
    float wave = u * 6.15 + .32 * sin(phase) + .55 * v;
    float fold = sin(wave);
    float twist = .22 + .90 * sin(u * 5.8 - .6) + pull.x * (u - .38);
    float fringe = .012 * cos(u * 182.) * smoothstep(.84, 1., p.y);
    float width = .45 + .10 * sin(u * 4.2);
    float y = .19 * sin(u * 5.35 - .8) + .13 * (u - .5);
    float z = .38 * fold * fold + .045 * sin(wave * 2.8 + v * 4.);
    y -= (v + fringe) * width * cos(twist);
    z += v * width * sin(twist) + pull.y * sin(u * 3.14) * .16;
    return vec3((u - .5) * 1.64 + v * .15 * cos(wave), y, z);
  }
  void main() {
    vec3 point = drape(uv);
    vec3 du = drape(uv + vec2(.001, 0.)) - point;
    vec3 dv = drape(uv + vec2(0., .001)) - point;
    normal = normalize(cross(dv, du));
    float tilt = .28 + pull.x * .15;
    mat2 rotate = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt));
    vec2 pos = rotate * point.xy;
    float camera = 1. - point.z * .32;
    gl_Position = vec4(vec2(pos.x, pos.y * aspect) * min(1., 1.40 / aspect), -.4 * point.z, camera);
    weave = uv;
  }`;

const fragment = `
  precision mediump float;
  uniform sampler2D textile;
  varying vec2 weave;
  varying vec3 normal;
  void main() {
    vec3 thread = texture2D(textile, weave).rgb;
    vec3 n = normalize(normal);
    if (n.z < 0.) n = -n;
    vec3 light = normalize(vec3(-.5, .65, .86));
    float diffuse = max(0., dot(n, light));
    float glint = pow(max(0., dot(n, normalize(light + vec3(0., 0., 1.)))), 20.);
    float metallic = smoothstep(.25, .62, thread.g);
    gl_FragColor = vec4(thread * (.60 + .55 * diffuse) +
      vec3(1., .83, .56) * glint * (.04 + .26 * metallic), 1.);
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
  const image = new Image();
  image.src = new URL('../assets/artwork/embroidered-silk.webp', import.meta.url);
  await image.decode();
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL unavailable');
  const program = gl.createProgram();
  const shaders = [], buffers = [];
  const texture = gl.createTexture();
  function dispose() {
    buffers.forEach(buffer => gl.deleteBuffer(buffer));
    shaders.forEach(shader => gl.deleteShader(shader));
    gl.deleteTexture(texture);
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
    const { coords, faces } = makeGrid(132, 24);
    for (const [target, data] of [[gl.ARRAY_BUFFER, coords], [gl.ELEMENT_ARRAY_BUFFER, faces]]) {
      const buffer = gl.createBuffer();
      buffers.push(buffer);
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, data, gl.STATIC_DRAW);
    }
    const uv = gl.getAttribLocation(program, 'uv');
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST);
    const location = name => gl.getUniformLocation(program, name);
    const phase = location('phase'), pull = location('pull'), aspect = location('aspect');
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
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      }
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
