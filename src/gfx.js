// Renderer and the brush. The picture is drawn in light first, then painted: every pixel takes the calmest of the four
// patches around it (a Kuwahara filter), which leaves flat strokes with sharp edges. Drink bends the canvas.
import * as T from '../vendor/three.module.min.js';
import { clamp, damp } from './util.js';
export { T };

const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (f, u) => new T.ShaderMaterial({ vertexShader: FULL, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.Camera(); quad.frustumCulled = false; qs.add(quad);

export class Gfx {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: true }); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(50, 1, .08, 160); this.scene.add(this.cam); const face = this.face = new T.PointLight('#ffe8cc', 3.2, 8, 1.2); face.position.set(.3, -.3, -.2); this.cam.add(face); this.q = 1; this.level = 2; this.drunk = 0; this.d = 0; this.hurt = 0; this.dim = 1; this.gray = 0; this.flash = 0;
    const half = { type: T.HalfFloatType, depthBuffer: false }; this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }); this.b0 = new T.WebGLRenderTarget(4, 4, half); this.b1 = new T.WebGLRenderTarget(4, 4, half); this.b2 = new T.WebGLRenderTarget(4, 4, half); this.lo = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const V = v => ({ value: v }), v2 = () => V(new T.Vector2(1, 0));
    this.down = pass(`uniform sampler2D t;uniform vec2 px;uniform float cut;varying vec2 vUv;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=min(texture2D(t,vUv+px*vec2(i<2?-1.:1.,i==0||i==2?-1.:1.)).rgb,vec3(9.));float l=max(s.r,max(s.g,s.b));c+=s*(cut>0.?smoothstep(cut,cut*2.5,l):1.);}gl_FragColor=vec4(c*.25,1.);}`, { t: V(null), px: v2(), cut: V(0) });
    this.blur = pass(`uniform sampler2D t;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.2;for(int i=1;i<5;i++){float w=.2*exp(-float(i*i)*.13);c+=(texture2D(t,vUv+px*float(i)*1.4).rgb+texture2D(t,vUv-px*float(i)*1.4).rgb)*w;}gl_FragColor=vec4(c*.72,1.);}`, { t: V(null), px: v2() });
    this.comp = pass(`uniform sampler2D t,b;uniform float dim,gray,hurt;varying vec2 vUv;
vec3 film(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*.6;float l=dot(c,vec3(.3,.55,.15));vec2 q=vUv-.5;float r=dot(q,q);
c=mix(vec3(l),c,.8);c*=mix(vec3(.96,.99,1.02),vec3(1.03,1.,.92),smoothstep(.0,.5,l));c+=vec3(.012,.0075,.004)*(1.-smoothstep(0.,.12,l)); /* brown varnish in the shadows */
c*=1.-1.15*r;c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.,.94,.84)*.8,gray);c=mix(c,vec3(l*.8+.05,.01,.0),clamp(hurt*r*2.6,0.,.8));c=film(c*.92*dim);
gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`, { t: V(this.rt.texture), b: V(this.b2.texture), dim: V(1), gray: V(0), hurt: V(0) });
    this.paint = pass(`uniform sampler2D t;uniform vec2 px;uniform float R,time,dr,asp,see,flash;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 brush(vec2 u){
#if STEPS>0
vec3 best=vec3(0.);float low=1e9;float a=n(u*vec2(asp,1.)*26.)*2.4;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 sum=vec3(0.);float ws=0.;
for(int k=0;k<4;k++){vec2 d=vec2(k==0||k==3?1.:-1.,k<2?1.:-1.);vec3 s=vec3(0.),q=vec3(0.);float c=0.;
for(int i=0;i<STEPS;i++)for(int j=0;j<STEPS;j++){vec2 o=m*(vec2(float(i),float(j)*.72)*d)*px*R;vec3 e=texture2D(t,u+o).rgb;s+=e;q+=e*e;c+=1.;}
s/=c;q=abs(q/c-s*s);float v=q.r+q.g+q.b;float w=1./(1.+pow(v*900.,2.6));sum+=s*w;ws+=w;}
return sum/ws;
#else
return texture2D(t,u).rgb;
#endif
}
void main(){vec2 u=vUv,c=u-.5;float w=dr*dr;
u+=vec2(sin(u.y*5.+time*.9)*.0035+sin(time*.63)*.004,sin(u.x*4.2+time*.75)*.0045)*w*1.6;u+=c*sin(time*.5)*.012*w;u=clamp(u,.002,.998);
vec3 s=brush(u);
if(see>.001){vec2 o=vec2(cos(time*.7),sin(time*.93)*.5)*see;s=mix(s,texture2D(t,clamp(u+o,.002,.998)).rgb,.42);s=mix(s,texture2D(t,clamp(u-o*.6,.002,.998)).rgb,.2);}
vec2 g=gl_FragCoord.xy;float bump=n(vec2(u.x*asp,u.y)*vec2(240.,46.))*.6+n(vec2(u.x*asp,u.y)*vec2(60.,330.))*.4;float weave=sin(g.x*1.57)*sin(g.y*1.57);
float l=dot(s,vec3(.3,.55,.15));s*=1.+(bump-.5)*.075*(.4+l)+weave*.006;s+=(h(g+fract(time))-.5)*.012;s=mix(s,vec3(1.,.95,.82),flash);gl_FragColor=vec4(s,1.);}`,
      { t: V(this.lo.texture), px: v2(), R: V(1), time: V(0), dr: V(0), asp: V(1), see: V(0), flash: V(0) }); this.paint.defines = { STEPS: 4 };
    this.size(); addEventListener('resize', () => this.size());
  }
  quality(n) { this.level = n; this.q = [.6, .8, 1][n]; this.paint.defines.STEPS = [3, 3, 4][n]; this.paint.needsUpdate = true; this.r.shadowMap.enabled = true; this.size(); }
  size() {
    const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), d = Math.min(devicePixelRatio || 1, this.level === 2 ? 1.5 : 1); this.r.setPixelRatio(d * this.q); this.r.setSize(w, h, false); const W = Math.round(w * d * this.q), H = Math.round(h * d * this.q); this.W = W; this.H = H;
    this.rt.setSize(W, H); this.lo.setSize(W, H); const a = W >> 2 || 1, b = H >> 2 || 1; this.b0.setSize(a, b); this.b1.setSize(a, b); this.b2.setSize(a, b); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const U = this.paint.uniforms; U.px.value.set(1 / W, 1 / H); U.R.value = clamp(H / 720, .8, 2) * (this.level === 2 ? 1.15 : 1.4); U.asp.value = w / h;
  }
  watch(dt) { if (dt > .12 || this.fixed) return; this.avg = (this.avg ?? .016) * .97 + dt * .03; this.wait = (this.wait || 0) + dt; if (this.wait > 3 && this.avg > .024 && this.q > .5) { this.wait = 0; this.q -= .12; if (this.q < .7) { this.paint.defines.STEPS = 3; this.paint.needsUpdate = true; } this.size(); } }
  blit(m, to) { quad.material = m; this.r.setRenderTarget(to); this.r.render(qs, qc); }
  render(dt, time) {
    const r = this.r; this.d = damp(this.d, this.drunk, 2, dt); this.hurt = damp(this.hurt, 0, 3, dt); this.flash = damp(this.flash, 0, 9, dt);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam);
    const D = this.down.uniforms, B = this.blur.uniforms, C = this.comp.uniforms, P = this.paint.uniforms; D.t.value = this.rt.texture; D.px.value.set(1 / this.W, 1 / this.H); D.cut.value = .75; this.blit(this.down, this.b0);
    B.t.value = this.b0.texture; B.px.value.set(4 / this.W, 0); this.blit(this.blur, this.b1); B.t.value = this.b1.texture; B.px.value.set(0, 4 / this.H); this.blit(this.blur, this.b0); B.t.value = this.b0.texture; B.px.value.set(9 / this.W, 0); this.blit(this.blur, this.b1); B.t.value = this.b1.texture; B.px.value.set(0, 9 / this.H); this.blit(this.blur, this.b2);
    C.dim.value = this.dim; C.gray.value = this.gray; C.hurt.value = this.hurt; this.blit(this.comp, this.lo);
    P.time.value = time; P.dr.value = this.d; P.see.value = Math.max(0, this.d - .35) * .028; P.flash.value = this.flash; this.blit(this.paint, null);
  }
}

export const col = c => new T.Color(c);
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(w, h, draw, rep = true) { const t = new T.CanvasTexture(canvas(w, h, draw)); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
