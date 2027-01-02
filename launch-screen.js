// The screen the loading screens are drawn on: an old monitor, made with a shader.
// A shader is a small program the graphics card runs once per pixel. Everything is drawn flat on a hidden canvas first ("paper"),
// then this looks at that drawing and adds what a real screen would: glow, scan lines, slightly curved glass, and the glitch.
// No WebGL? The same drawing is shown without the curve and the tearing.

window.launchScreen = canvas => {
  const W = 1280, H = 720;
  const paper = document.createElement('canvas'), g = paper.getContext('2d');
  const k = Math.min(2, Math.max(1, canvas.clientWidth * devicePixelRatio / W));   // sharp on big screens
  paper.width = W * k; paper.height = H * k;
  canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);

  const CORNERS = '#version 300 es\nin vec2 p; out vec2 v; void main() { v = vec2(p.x, -p.y) * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
  const PIXEL = `#version 300 es
precision highp float;
in vec2 v; out vec4 color;
uniform sampler2D paper;
uniform vec2 size, glow;                          // glow: where the blue light sits
uniform float heat, hit, seed, cut, time, k;      // hit: how hard it glitches, 0 to 1

float rnd(float n) { return fract(sin(n * 91.7 + seed * 13.1) * 4375.5); }
vec3 ink(vec2 p) { return p == clamp(p, 0., 1.) ? texture(paper, p).rgb : vec3(0.); }      // nothing is drawn past the edge

void main() {
  vec2 at = v * size;                             // this pixel, in the 1280x720 drawing
  // the cut to the film, along its own slanted white line: left half goes down, right half goes up
  float slant = 780. - .394 * at.y;
  if (cut > 0. && (at.x < slant ? at.y < size.y * cut : at.y > size.y * (1. - cut))) { color = vec4(0.); return; }

  vec2 m = v - .5, p = v + m * dot(m, m) * .045 * (1. - step(.0001, cut));   // curved glass

  // the glitch: strips of the picture read their color from the wrong place
  float band = floor(p.y * 48.), torn = step(.42, rnd(band)) * hit;
  p.x += torn * (rnd(band + 50.) - .5) * .075 * hit;
  p.y += torn * (rnd(band + 90.) - .5) * .022;
  vec3 c = ink(p);
  float left = 0., right = 0.;
  if (hit > 0.) {
    c *= 1. - step(.86, rnd(band + 20.)) * hit;   // some strips go missing
    left = ink(p + vec2(.011, .012) * hit).b; right = ink(p - vec2(.02, .004) * hit).b;
    // some strips also show a piece of the picture that belongs somewhere else, so the sides of the screen break too
    c += ink(vec2(fract(p.x + .2 + .6 * rnd(band + 130.)), p.y)) * step(.66, rnd(band + 110.)) * .5 * hit;
  }

  // glow: light from the bright pixels around this one. smaller copies of the picture (mipmaps) make a wide blur cheap
  vec3 near = vec3(0.), far = vec3(0.);
  float lod = log2(k);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854 + .39;
    vec2 d = vec2(cos(a), sin(a)) / size;
    near += textureLod(paper, p + d * 4., 1.6 + lod).rgb;
    far += textureLod(paper, p + d * 17., 4. + lod).rgb;
  }
  vec3 light = c * .94 + near / 8. * vec3(.36, .45, .6) + far / 8. * vec3(.42, .56, .84);

  // while it glitches the light goes cold silver, with a sea-blue copy on one side and a slate one on the other
  float lum = dot(light, vec3(.3, .5, .2));
  light = mix(light, lum * vec3(.84, .93, .98) + left * vec3(.08, .27, .33) + right * vec3(.2, .2, .38), min(1., hit * 1.3));

  // scan lines: dark gaps between the rows, strongest through the letters
  float row = .5 + .5 * cos(at.y * 6.28318 / 3.);
  light *= 1. - .46 * row;

  // the dark blue glass behind it, with a little moving grain so it never looks like a still
  // (in a glitch, strips of the glass slide sideways too)
  float slab = floor(p.y * 13. + rnd(3.)), slide = hit * (step(.5, rnd(slab + 200.)) * (rnd(slab + 210.) - .5) * 900. + torn * (rnd(band + 50.) - .5) * 300.);
  float d = length((at + vec2(slide, 0.) - glow) / vec2(820., 760.));
  vec3 back = vec3(.0235, .047, .094) + vec3(.243, .384, .612) * heat * (1. - smoothstep(0., 1., d)) * .85;
  back *= 1. - .1 * row;
  back += (fract(sin(dot(floor(at / 1.5), vec2(12.99, 78.23)) + time * 7.) * 43758.5) - .5) * .014;

  // the glitch on the empty glass, edge to edge: uneven strips, static, and short dashes of lost signal. about as much darker as lighter, so it never flashes
  if (hit > 0.) {
    vec3 steel = vec3(.27, .36, .47);
    float fuzz = fract(sin(dot(floor(at / vec2(5., 2.)), vec2(12.99, 78.23)) + seed * 3.7) * 43758.5);
    back *= 1. + (rnd(band + 33.) - .5) * 1.1 * hit;
    back += steel * (fuzz - .5) * mix(.1, .42, step(.72, rnd(slab + 220.))) * hit;
    vec2 cell = floor(vec2(p.x * mix(7., 46., rnd(band + 70.)) + rnd(band + 60.) * 9., p.y * 96.));
    back += steel * step(.965, rnd(cell.x * 3.1 + cell.y * 7.7)) * mix(.2, .8, rnd(cell.y + 300.)) * hit;
    back += steel * step(.955, rnd(floor(p.y * 240.) + 400.)) * .4 * hit;
    back = max(back, 0.);
  }

  vec3 all = back + light * (1. - back * .5);
  all *= 1. - mix(.62, .34, hit) * smoothstep(420., 800., length(at - size * .5));
  color = vec4(all, 1.);
}`;

  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  let set = null;
  if (gl) {
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, PIXEL]].forEach(([type, code]) => {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;      // launch.js then uses the plain buttons
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   // one big triangle covers the screen
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const where = {};
    set = (n, ...x) => gl['uniform' + x.length + 'f'](where[n] = where[n] || gl.getUniformLocation(prog, n), ...x);
    set('size', W, H); set('k', k);
  }
  const flat = gl ? null : canvas.getContext('2d');

  function plain({ heat, gx, gy, cut }) {
    flat.setTransform(k, 0, 0, k, 0, 0);
    flat.globalCompositeOperation = 'source-over';
    flat.fillStyle = '#060c18'; flat.fillRect(0, 0, W, H);
    const b = flat.createRadialGradient(gx, gy, 0, gx, gy, 800);
    b.addColorStop(0, `rgba(62,98,156,${heat * .85})`); b.addColorStop(1, 'rgba(62,98,156,0)');
    flat.fillStyle = b; flat.fillRect(0, 0, W, H);
    flat.globalCompositeOperation = 'screen'; flat.drawImage(paper, 0, 0, W, H);
    flat.globalCompositeOperation = 'source-over';
    flat.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < H; y += 3) flat.fillRect(0, y, W, 1.2);
    if (!cut) return;
    const at = y => 780 - .394 * y, y = H * cut;
    flat.globalCompositeOperation = 'destination-out'; flat.fillStyle = '#000';
    flat.beginPath(); flat.moveTo(0, 0); flat.lineTo(at(0), 0); flat.lineTo(at(y), y); flat.lineTo(0, y); flat.fill();
    flat.beginPath(); flat.moveTo(W, H); flat.lineTo(at(H), H); flat.lineTo(at(H - y), H - y); flat.lineTo(W, H - y); flat.fill();
  }

  return {
    g, W, H,
    // a clean sheet, in 1280x720 units
    clear() {
      g.setTransform(k, 0, 0, k, 0, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.clearRect(0, 0, W, H);
    },
    // put the drawing on the glass
    show({ heat = .34, gx = 580, gy = 360, hit = 0, seed = 0, cut = 0 } = {}) {
      if (!gl) { plain({ heat, gx, gy, cut }); return; }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
      gl.generateMipmap(gl.TEXTURE_2D);
      set('heat', heat); set('glow', gx, gy); set('hit', hit); set('seed', seed); set('cut', cut); set('time', performance.now() / 1000 % 60);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};
