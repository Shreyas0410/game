// Draws the battle in any style, live. Each look is a set of dials, so two looks can be blended like paint.
const VH = 750, TOP = 150, IMG = 900, WORLD = 3975, FAR_W = 2475, GROUND = 786, SCALE = 150 / 140, CELL = [231, 357];
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// name, range and what it does. The first eleven are set separately for characters and world.
const DIALS = {
  ink: ['Outlines', 0, 1], width: ['Line weight', 0, 4], inner: ['Inner lines', 0, 1], black: ['Line colour', 0, 1], cel: ['Hard shading', 0, 1], shadow: ['Shadow depth', 0, 1],
  hatch: ['Pen hatching', 0, 1], brush: ['Brushwork', 0, 6], paper: ['Paper grain', 0, 1], color: ['Colour', 0, 2], light: ['Brightness', .5, 1.6],
  pixel: ['Pixel size', 1, 7], warm: ['Warmth', -1, 1], bloom: ['Glow', 0, 1], dark: ['Darkness', 0, 1],
};
const KEYS = Object.keys(DIALS), LAYER_KEYS = KEYS.slice(0, 11), GLOBAL_KEYS = KEYS.slice(11);
const look = (name, note, cast, world, all) => ({ name, note, cast: { ink: 0, width: 2, inner: 0, black: 1, cel: 0, shadow: .5, hatch: 0, brush: 0, paper: 0, color: 1.1, light: 1, ...cast }, world: { ink: 0, width: 2, inner: 0, black: 1, cel: 0, shadow: .5, hatch: 0, brush: 0, paper: 0, color: 1.05, light: 1, ...world }, all: { pixel: 1, warm: 0, bloom: .4, dark: .35, ...all } });
const LOOKS = {
  novel: look('Graphic novel', 'Ink outlines and pen hatching, with colour washed over.', { ink: 1, width: 2.4, inner: .85, hatch: .85, brush: 2.2, paper: .5, color: 1.35, light: 1.22 }, { ink: 1, width: 1.6, inner: .9, hatch: .9, brush: 3, paper: .6, color: 1.2, light: 1.12 }, { bloom: .3, warm: .1 }),
  comic: look('Gothic comic', 'Heavy black shadow and hard light.', { ink: 1, width: 3, inner: 1, cel: 1, shadow: .8, color: 1.25, light: 1.3 }, { ink: 1, width: 2, inner: 1, cel: 1, shadow: .74, color: 1.15, light: 1.2 }, { bloom: .5, dark: .4 }),
  anime: look('Animated series', 'Clean lines and flat shading over a painted world.', { ink: .9, width: 1.7, inner: .55, black: .45, cel: 1, shadow: .42, color: 1.45, light: 1.15 }, { ink: .12, width: 1, inner: .2, black: .4, brush: 4.5, color: 1.25, light: 1.05 }, { bloom: .7, dark: .25 }),
  story: look('Dark storybook', 'Painted shapes, a fine ink line and rough paper.', { ink: .85, width: 1.8, inner: .7, black: .7, brush: 2.4, paper: .9, color: 1.05, light: 1.2 }, { ink: .6, width: 1.2, inner: .6, black: .7, brush: 4, paper: 1, color: .95, light: 1.1 }, { warm: .3, bloom: .3 }),
  oil: look('Oil painting', 'No outlines. Visible brushwork and rich light.', { brush: 3.2, color: 1.3, light: 1.12, paper: .25 }, { brush: 6, color: 1.25, light: 1.08, paper: .35 }, { bloom: .5 }),
  pixel: look('Pixel art', 'Chunky pixels and few colours.', { ink: 1, width: 3, inner: .5, cel: .25, shadow: .5, color: 1.35, light: 1.2 }, { inner: .25, color: 1.15, light: 1.05 }, { pixel: 4, bloom: .25 }),
  render: look('Rendered 3D', 'The models as they are, like Army of Darkness Defense.', {}, {}, { bloom: .45 }),
  wash: look('Ink wash', 'Almost no colour. Grey washes, with fire as the only warm thing.', { ink: 1, width: 2.2, inner: .7, hatch: .25, brush: 3, paper: .8, color: .35, light: 1.2 }, { ink: .5, width: 1.4, inner: .6, hatch: .2, brush: 5, paper: .9, color: .25, light: 1.08 }, { bloom: .35, dark: .4 }),
};
for (const k in LOOKS) LOOKS[k].key = k;
const copy = l => ({ cast: { ...l.cast }, world: { ...l.world }, all: { ...l.all } });
const blend = (a, b, t) => { const o = copy(a); for (const g of ['cast', 'world', 'all']) for (const k in o[g]) o[g][k] = lerp(a[g][k], b[g][k], t); return o; };

const HEAD = '#version 300 es\nprecision highp float;\n';
const QUAD = HEAD + `layout(location=0) in vec2 a; uniform vec4 uDst,uSrc; uniform vec2 uView; out vec2 uv; void main(){ uv=uSrc.xy+a*uSrc.zw; vec2 p=(uDst.xy+a*uDst.zw)/uView*2.-1.; gl_Position=vec4(p.x,-p.y,0.,1.); }`;
const FULL = HEAD + `layout(location=0) in vec2 a; out vec2 uv; void main(){ uv=a; gl_Position=vec4(a*2.-1.,0.,1.); }`;
const PUT = HEAD + `uniform sampler2D uA,uB,uC; uniform int uMode; uniform float uId,uFade,uFlash,uFlick,uH; uniform vec3 uTint; in vec2 uv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; layout(location=3) out vec4 o3;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec3 lit,alb,d; float mask=0.,fade=1.; if(uMode==0){ lit=texture(uA,uv).rgb; alb=texture(uB,uv).rgb; d=texture(uC,uv).rgb; float w=smoothstep(.05,.4,lit.r-lit.b); lit*=1.+uFlick*w; }
  else if(uMode==1){ vec2 k=vec2(1.,uH); lit=texture(uA,uv*k).rgb; alb=texture(uA,(uv+vec2(0.,1.))*k).rgb; d=texture(uA,(uv+vec2(0.,2.))*k).rgb; lit*=uTint; mask=1.; fade=1.-uFade; lit=mix(lit,vec3(1.,.96,.88),uFlash); alb=mix(alb,vec3(1.),uFlash); d.b=mix(d.b,.9,uFlash); }
  else { vec4 c=texture(uA,uv); if(c.a<.01) discard; lit=c.rgb/c.a; alb=lit; d=vec3(c.a,0.,.80); mask=.5; }
  float a=smoothstep(.08,.85,d.r)*fade; if(a<.004) discard; o0=vec4(lit,a); o1=vec4(alb,a); o2=vec4(d.g,d.b,mask,a); o3=vec4(uId,0.,0.,a>.5?1.:0.); }`;
// Kuwahara filter: every pixel takes the calmest patch beside it, which is what a loaded brush does.
const BRUSH = HEAD + `uniform sampler2D u0,u2; uniform vec2 uPx; uniform float uRc,uRw; in vec2 uv; out vec4 o;
void main(){ float m=step(.75,texture(u2,uv).b), R=mix(uRw,uRc,m); if(R<.35){ o=texture(u0,uv); return; } vec3 best=vec3(0.); float bw=0.; float st=max(1.,R/3.);
  for(int q=0;q<8;q++){ float an=float(q)*.7854+.3; vec2 dir=vec2(cos(an),sin(an)), nr=vec2(-dir.y,dir.x); vec3 s=vec3(0.),s2=vec3(0.); float n=0.; for(int i=0;i<4;i++) for(int j=-1;j<=1;j++){ float fi=float(i)/3.; vec2 p=(dir*fi*R*1.5+nr*float(j)*(.25+fi*.75)*R*.62)*uPx; float mm=step(.75,texture(u2,uv+p).b); float w=mix(.08,1.,1.-abs(mm-m)); vec3 c=texture(u0,uv+p).rgb; s+=c*w; s2+=c*c*w; n+=w; } s/=n; s2=abs(s2/n-s*s); float w=1./(1e-4+pow((s2.r+s2.g+s2.b)*60.,2.5)+.02); best+=s*w; bw+=w; } o=vec4(best/bw,1.); }`;
const BLUR = HEAD + `uniform sampler2D u0; uniform vec2 uDir; uniform float uCut; in vec2 uv; out vec4 o; void main(){ vec3 c=vec3(0.); float n=0.; for(int i=-6;i<=6;i++){ float w=exp(-float(i*i)/14.); vec3 s=texture(u0,uv+uDir*float(i)).rgb; if(uCut>0.) s*=smoothstep(uCut,1.05,max(s.r,s.g)); c+=s*w; n+=w; } o=vec4(c/n,1.); }`;
const STYLE = HEAD + `uniform sampler2D u0,u1,u2,u3,uBrush,uBloom; uniform vec2 uRes; uniform float uT,uCam,uC[11],uW[11],uPixel,uWarm,uGlow,uDark,uK; in vec2 uv; out vec4 o;
#define P(i) mix(uW[i],uC[i],m)
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
void main(){ vec2 px=1./uRes, q=uv; float ps=max(1.,floor(uPixel*uK+.5)); if(uPixel>1.2){ q=(floor(uv*uRes/ps)+.5)*ps*px; } float step1=uPixel>1.2?ps:uK;
  vec4 g2=texture(u2,q); float m=smoothstep(.3,.7,g2.b), fx=step(.3,g2.b)*step(g2.b,.7); vec3 lit=texture(uBrush,q).rgb, raw=texture(u0,q).rgb, alb=texture(u1,q).rgb; lit=mix(lit,raw,fx); float L=g2.g*8.-4.+mix(1.7,.55,m); vec2 wp=vec2(uv.x*uRes.x/uK+uCam*(1.-m*.0),uv.y*uRes.y/uK);
  float cel=P(4), sh=P(5); float e=.10, dk=mix(.62,.15,sh); float t=dk+(.80-dk)*smoothstep(-1.35-e+sh*.9,-1.35+e+sh*.9,L)*.62+(.95-.62*.8)*smoothstep(.35-e+sh*.5,.35+e+sh*.5,L)+.42*smoothstep(1.9-e,1.9+e,L); vec3 hue=lit/(lum(lit)+.04); vec3 flat_=alb*mix(vec3(1.),clamp(hue,.35,1.8),.62)*t*1.12; flat_=mix(flat_,raw,smoothstep(.80,.98,lum(raw))); vec3 c=mix(lit,flat_,cel*(1.-fx)); c=mix(c,c*smoothstep(-2.8,.6,L),sh*.35*(1.-cel));
  float g=lum(c); c=max(vec3(0.),g+(c-g)*P(9)); float heat=smoothstep(.16,.5,raw.r-raw.b)*smoothstep(.45,.9,raw.r); if(P(9)<.9) c=mix(c,raw*1.05,heat*(1.-P(9))); c*=P(10);
  // hatching follows the light: one set of pen strokes, then a second across it in the dark
  float H=P(6); if(H>.01){ float tn=clamp(lum(c)*1.45+.06,0.,1.); float wob=n(wp*.02)*9.; float a1=abs(fract((wp.x*.72+wp.y*.72+wob)/6.2)-.5)*2., a2=abs(fract((wp.x*.8-wp.y*.6+wob)/6.8)-.5)*2.; float k=smoothstep(tn*1.45,tn*1.45+.38,a1); k=max(k,smoothstep(tn*2.6,tn*2.6+.38,a2)*step(tn,.44)); c=mix(c,c*.12,k*H*.82*(1.-fx)); }
  // outlines: the edge of each body, heavier than the marks inside it
  float id=texture(u3,q).r, W=P(1)*step1*(uPixel>1.2?.45:1.), edge=0.; for(int i=0;i<12;i++){ float an=float(i)*.5236; vec2 d=vec2(cos(an),sin(an))*px; edge=max(edge,step(.002,abs(texture(u3,q+d*max(W,step1*.9)).r-id))); if(W>1.5) edge=max(edge,step(.002,abs(texture(u3,q+d*W*.5).r-id))); }
  float isf=step(.3,g2.b); float mc=m; if(edge>.5&&m<.5) mc=1.; float ink=mix(uW[0],uC[0],mc)*edge*(1.-isf*(1.-m)); float inn=g2.r*P(2); vec3 ic=mix(c*.22,vec3(.030,.024,.028),mix(uW[3],uC[3],mc)); c=mix(c,ic,clamp(max(ink,inn),0.,1.)*(1.-fx));
  float pg=.5*n(wp*.55)+.3*n(wp*.17)+.2*n(wp*.03); c*=1.+(pg-.5)*.42*P(8);
  c+=texture(uBloom,uv).rgb*uGlow*vec3(1.,.74,.48)*.95;
  if(uPixel>1.2){ vec2 b=floor(uv*uRes/ps); float by=mod(b.x+mod(b.y,2.)*2.+floor(mod(b.y,4.)*.5),4.)/4.-.375; float y=lum(c); float yq=floor(y*16.+by*.4+.5)/16.; c=c/(y+.001)*max(yq,.018); c=floor(c*18.+.5)/18.; }
  vec2 v=uv-.5; c*=1.-dot(v,v)*(.5+uDark*1.5); c=mix(c,c*c*(3.-2.*c),uDark*.75); c*=1.-uDark*.16; c*=vec3(1.+uWarm*.14,1.+uWarm*.02,1.-uWarm*.16); o=vec4(clamp(c,0.,1.),1.); }`;

class Engine {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw Error('This playground needs WebGL 2, which this browser does not offer.');
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.p = { put: this.prog(QUAD, PUT), brush: this.prog(FULL, BRUSH), blur: this.prog(FULL, BLUR), style: this.prog(FULL, STYLE) }; this.tex = {}; this.fxc = document.createElement('canvas'); this.fx = this.fxc.getContext('2d'); this.fxt = gl.createTexture(); this.quality = 1;
  }
  prog(v, f) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const c = {}; return { p, u: n => c[n] ??= gl.getUniformLocation(p, n) }; }
  texture(src, w, h) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; }
  async load(base, onstep) {
    const j = await (await fetch(base + 'cast.json')).json(); this.cast = j; const names = [...Object.keys(j), ...['near', 'far'].flatMap(a => ['lit', 'alb', 'data'].map(b => a + '_' + b))]; let n = 0; this.img = {};
    await Promise.all(names.map(async k => { const r = await fetch(base + k + '.webp'); if (!r.ok) throw Error(k + ' is missing'); const im = new Image(); im.src = URL.createObjectURL(await r.blob()); await im.decode(); // by blob, so the picture may be read back anywhere the page is hosted
      this.tex[k] = this.texture(im); if (j[k]) this.img[k] = im; onstep(++n / names.length); }));
  }
  target(n, w, h) { const gl = this.gl, f = gl.createFramebuffer(), t = []; gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (let i = 0; i < n; i++) { t.push(this.texture(null, w, h)); if (n === 4 && i === 3) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); } gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t[i], 0); } gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { f, t, w, h }; }
  size(aspect, cssH) {
    const gl = this.gl, H = Math.round(clamp(cssH * Math.min(devicePixelRatio || 1, 2), 420, 1000) * this.quality), W = Math.round(H * aspect); this.vw = VH * aspect; if (this.W === W && this.H === H) return; this.W = W; this.H = H; this.cv.width = W; this.cv.height = H;
    for (const t of [this.g, this.b, this.s1, this.s2]) if (t) { t.t.forEach(x => gl.deleteTexture(x)); gl.deleteFramebuffer(t.f); } this.g = this.target(4, W, H); this.b = this.target(1, W, H); this.s1 = this.target(1, W >> 2, H >> 2); this.s2 = this.target(1, W >> 2, H >> 2); this.fxc.width = Math.round(this.vw * .7); this.fxc.height = VH * .7;
  }
  bind(list) { const gl = this.gl; list.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); }
  begin(cam, t) {
    const gl = this.gl, { p, u } = this.p.put; this.cam = cam; this.t = t; gl.bindFramebuffer(gl.FRAMEBUFFER, this.g.f); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.useProgram(p); gl.uniform2f(u('uView'), this.vw, VH); ['uA', 'uB', 'uC'].forEach((n, i) => gl.uniform1i(u(n), i)); gl.uniform1i(u('uMode'), 0); gl.uniform1f(u('uId'), 0); gl.uniform1f(u('uFade'), 0); gl.uniform1f(u('uFlash'), 0); gl.uniform3f(u('uTint'), 1, 1, 1);
    const fc = cam / Math.max(1, WORLD - this.vw) * Math.max(0, FAR_W - this.vw); gl.uniform1f(u('uFlick'), 0); for (const [n, w, c] of [['far', FAR_W, fc], ['near', WORLD, cam]]) { if (n === 'near') gl.uniform1f(u('uFlick'), .10 * Math.sin(t * 9) * Math.sin(t * 5.3) + .05 * Math.sin(t * 21)); this.bind(['lit', 'alb', 'data'].map(k => this.tex[n + '_' + k])); gl.uniform4f(u('uDst'), -c, n === 'near' ? -TOP : -55, w, IMG); gl.uniform4f(u('uSrc'), 0, 0, 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    this.fx.setTransform(.7, 0, 0, .7, 0, -TOP * .7); this.fx.clearRect(0, 0, this.vw, IMG); this.fx.globalAlpha = 1;
  }
  // One animation frame of one character, feet at (x, y) in world units.
  sprite(who, act, i, x, y, o = {}) {
    const S = this.cast[who], f = S.f[act][i], s = SCALE * (o.s || 1), gl = this.gl, { u } = this.p.put, X = x - this.cam + (f[4] - CELL[0]) * s, Y = y - TOP + (f[5] - CELL[1]) * s * (o.sy || 1); if (X > this.vw || X + f[2] * s < 0) return; if (this.now !== who) { this.bind([this.tex[who]]); this.now = who; gl.uniform1i(u('uMode'), 1); gl.uniform1f(u('uH'), 1 / 3); }
    gl.uniform1f(u('uId'), o.id || .5); gl.uniform1f(u('uFade'), o.fade || 0); gl.uniform1f(u('uFlash'), o.flash || 0); const k = o.tint || 1; gl.uniform3f(u('uTint'), k, k, k); gl.uniform4f(u('uDst'), X, Y, f[2] * s, f[3] * s * (o.sy || 1)); gl.uniform4f(u('uSrc'), f[0] / S.w, f[1] / S.h, f[2] / S.w, f[3] / S.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  shadow(x, y, w) { const c = this.sh ??= this.disc(), gl = this.gl, { u } = this.p.put; this.bind([c]); this.now = null; gl.uniform1i(u('uMode'), 2); gl.uniform1f(u('uId'), 0); gl.uniform4f(u('uDst'), x - this.cam - w / 2, y - TOP - 11, w, 22); gl.uniform4f(u('uSrc'), 0, 0, 1, 1); gl.colorMask(true, true, true, true); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.NONE, gl.NONE]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.drawBuffers([0, 1, 2, 3].map(i => gl.COLOR_ATTACHMENT0 + i)); }
  disc() { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const k = c.getContext('2d'), g = k.createRadialGradient(32, 16, 0, 32, 16, 30); g.addColorStop(0, 'rgba(4,4,8,.75)'); g.addColorStop(1, 'rgba(4,4,8,0)'); k.setTransform(1, 0, 0, .5, 0, 8); k.fillStyle = g; k.fillRect(0, 0, 64, 64); this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = this.texture(c); this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t; }
  effects() { const gl = this.gl, { u } = this.p.put; this.now = null; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, this.fxt); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.fxc); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.uniform1i(u('uMode'), 2); gl.uniform1f(u('uId'), .004); gl.uniform4f(u('uDst'), 0, 0, this.vw, VH); gl.uniform4f(u('uSrc'), 0, 0, 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  pass(prog, to, list, names, set) { const gl = this.gl, { p, u } = this.p[prog]; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : this.W, to ? to.h : this.H); gl.useProgram(p); this.bind(list); names.forEach((n, i) => gl.uniform1i(u(n), i)); set(u); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  finish(L) {
    const gl = this.gl, g = this.g.t, K = this.H / VH; gl.disable(gl.BLEND); this.now = null; const br = L.cast.brush > .3 || L.world.brush > .3;
    if (br) this.pass('brush', this.b, [g[0], g[2]], ['u0', 'u2'], u => { gl.uniform2f(u('uPx'), 1 / this.W, 1 / this.H); gl.uniform1f(u('uRc'), L.cast.brush * K * 1.15); gl.uniform1f(u('uRw'), L.world.brush * K * 1.3); });
    this.pass('blur', this.s1, [g[0]], ['u0'], u => { gl.uniform2f(u('uDir'), 1.6 / this.s1.w, 0); gl.uniform1f(u('uCut'), .62); }); this.pass('blur', this.s2, [this.s1.t[0]], ['u0'], u => { gl.uniform2f(u('uDir'), 0, 1.6 / this.s1.h); gl.uniform1f(u('uCut'), 0); });
    this.pass('style', null, [g[0], g[1], g[2], g[3], br ? this.b.t[0] : g[0], this.s2.t[0]], ['u0', 'u1', 'u2', 'u3', 'uBrush', 'uBloom'], u => { gl.uniform2f(u('uRes'), this.W, this.H); gl.uniform1f(u('uT'), this.t); gl.uniform1f(u('uCam'), this.cam); gl.uniform1f(u('uK'), K); gl.uniform1fv(u('uC'), LAYER_KEYS.map(k => L.cast[k])); gl.uniform1fv(u('uW'), LAYER_KEYS.map(k => L.world[k])); gl.uniform1f(u('uPixel'), L.all.pixel); gl.uniform1f(u('uWarm'), L.all.warm); gl.uniform1f(u('uGlow'), L.all.bloom); gl.uniform1f(u('uDark'), L.all.dark); });
  }
}
