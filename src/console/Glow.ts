import * as THREE from 'three';
import type { ConsoleModel } from './ConsoleModel';

/**
 * Screen-space acrylic thickness.
 *
 * Fluorescent acrylic glows where light travels the longest way through the plastic: walls seen
 * edge-on, bosses, button rims. Fresnel can't know that; thickness can. Each frame:
 *  1. linear depth of the nearest opaque internal (PCB, battery, screen…) → opaqueRT
 *  2. every acrylic surface adds ±depth (front faces −, back faces +), clamped at that opaque
 *     depth, with additive blending → rt holds the total plastic crossed per pixel.
 * The shell materials read it (glow in hero, deeper absorption in emerald).
 * Depths are stored relative to the console centre so half floats stay precise.
 */
const vert = /* glsl */ `
uniform float uRef;
varying float vDepth;
#include <clipping_planes_pars_vertex>
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mvPosition.z - uRef;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const depthFrag = /* glsl */ `
varying float vDepth;
void main() { gl_FragColor = vec4(vDepth, 0.0, 0.0, 1.0); }`;
const thickFrag = /* glsl */ `
uniform sampler2D uOpaque;
uniform vec2 uRes;
varying float vDepth;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  float o = texture2D(uOpaque, gl_FragCoord.xy / uRes).r;
  float d = min(vDepth, o);
  gl_FragColor = vec4(gl_FrontFacing ? -d : d, 0.0, 0.0, 1.0);
}`;

/** Uniforms shared with the acrylic materials (see RenderModes.acrylic). */
export const glowUniforms = {
  uThick: { value: null as THREE.Texture | null },
  uDrawRes: { value: new THREE.Vector2(1, 1) },
  uThickOn: { value: 0 },
};

export class ThicknessPass {
  rt: THREE.WebGLRenderTarget;
  opaqueRT: THREE.WebGLRenderTarget;
  supported: boolean;
  scale: number;
  private acrylics: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial }[] = [];
  private opaques: THREE.Mesh[] = [];
  private depthMat: THREE.ShaderMaterial;
  private uRef = { value: 0 };
  private uRes = { value: new THREE.Vector2(1, 1) };
  private clear = new THREE.Color();

  constructor(public renderer: THREE.WebGLRenderer, model: ConsoleModel, planes: { back: THREE.Plane[]; front: THREE.Plane[] }, mobile: boolean) {
    const ext = renderer.extensions;
    this.supported = renderer.capabilities.isWebGL2 && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
    this.scale = mobile ? 0.4 : 0.5;
    const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(1, 1, { ...opts, depthBuffer: false });
    this.opaqueRT = new THREE.WebGLRenderTarget(1, 1, { ...opts, depthBuffer: true });
    this.depthMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: depthFrag, uniforms: { uRef: this.uRef } });
    const thick = (clip: THREE.Plane[] | null) => new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: thickFrag, side: THREE.DoubleSide, clipping: true, clippingPlanes: clip,
      uniforms: { uRef: this.uRef, uOpaque: { value: this.opaqueRT.texture }, uRes: this.uRes },
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor,
    });
    const shared = thick(null), backMat = thick(planes.back), frontMat = thick(planes.front);
    for (const { mesh, role } of model.meshes) {
      if (role === 'shell' || role === 'button' || role === 'lens') {
        this.acrylics.push({ mesh, mat: mesh === model.shellBackMesh ? backMat : mesh === model.shellFrontMesh ? frontMat : shared });
      } else if (role !== 'label' || mesh.name === 'battery_label') this.opaques.push(mesh);
    }
    glowUniforms.uThick.value = this.rt.texture;
    glowUniforms.uThickOn.value = this.supported ? 1 : 0;
  }

  setSize(drawW: number, drawH: number) {
    const w = Math.max(1, Math.round(drawW * this.scale)), h = Math.max(1, Math.round(drawH * this.scale));
    this.rt.setSize(w, h);
    this.opaqueRT.setSize(w, h);
    this.uRes.value.set(w, h);
    glowUniforms.uDrawRes.value.set(drawW, drawH);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, center: THREE.Vector3) {
    if (!this.supported) return;
    const r = this.renderer;
    this.uRef.value = camera.position.distanceTo(center);
    const bg = scene.background, env = scene.environment, alpha = r.getClearAlpha(), scissor = r.getScissorTest();
    r.getClearColor(this.clear);
    const hidden: THREE.Object3D[] = [];
    scene.background = null;
    scene.environment = null;
    r.setScissorTest(false);
    // only our meshes draw: hide every top-level child except the console pivot's subtree,
    // then within it draw through material swaps
    const mats = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const visibleOnly = (list: THREE.Mesh[]) => {
      scene.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as any).isLine || (o as any).isPoints || (o as any).isSprite) { if (o.visible && !list.includes(o as THREE.Mesh)) { o.visible = false; hidden.push(o); } } });
    };
    // 1. nearest opaque depth
    visibleOnly(this.opaques);
    for (const m of this.opaques) { mats.set(m, m.material); m.material = this.depthMat; }
    r.setRenderTarget(this.opaqueRT);
    r.setClearColor(new THREE.Color(1000, 0, 0), 1);
    r.clear(true, true, false);
    r.render(scene, camera);
    for (const m of this.opaques) m.material = mats.get(m)!;
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
    // 2. accumulated acrylic thickness
    const list = this.acrylics.map((a) => a.mesh);
    visibleOnly(list);
    for (const a of this.acrylics) { mats.set(a.mesh, a.mesh.material); a.mesh.material = a.mat; }
    r.setRenderTarget(this.rt);
    r.setClearColor(0x000000, 0);
    r.clear(true, false, false);
    r.render(scene, camera);
    for (const a of this.acrylics) a.mesh.material = mats.get(a.mesh)!;
    for (const o of hidden) o.visible = true;
    r.setRenderTarget(null);
    r.setClearColor(this.clear, alpha);
    r.setScissorTest(scissor);
    scene.background = bg;
    scene.environment = env;
  }
}

// ---------- bloom (hero only): HDR scene → bright pass → mip chain → composite ----------
const quadVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const prefilterFrag = /* glsl */ `
uniform sampler2D tSrc; uniform float uThreshold; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb;
  float b = max(c.r, max(c.g, c.b));
  float soft = clamp(b - uThreshold + 0.5, 0.0, 1.0);
  soft = soft * soft * 0.5;
  float w = max(soft, b - uThreshold) / max(b, 1e-4);
  gl_FragColor = vec4(c * w, 1.0);
}`;
const downFrag = /* glsl */ `
uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.5;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb * 0.125;
  c += texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb * 0.125;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb * 0.125;
  c += texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb * 0.125;
  gl_FragColor = vec4(c, 1.0);
}`;
const upFrag = /* glsl */ `
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uRadius; varying vec2 vUv;
void main() {
  vec2 o = uTexel * uRadius;
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += (texture2D(tSrc, vUv + vec2(o.x, 0.0)).rgb + texture2D(tSrc, vUv - vec2(o.x, 0.0)).rgb + texture2D(tSrc, vUv + vec2(0.0, o.y)).rgb + texture2D(tSrc, vUv - vec2(0.0, o.y)).rgb) * 2.0;
  c += texture2D(tSrc, vUv + o).rgb + texture2D(tSrc, vUv - o).rgb + texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb + texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb;
  gl_FragColor = vec4(c / 16.0, 1.0);
}`;
const compositeFrag = /* glsl */ `
uniform sampler2D tScene; uniform sampler2D tBloom; uniform float uIntensity; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uIntensity;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Bloom {
  sceneRT: THREE.WebGLRenderTarget;
  mips: THREE.WebGLRenderTarget[] = [];
  private quad: THREE.Mesh;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private prefilter: THREE.ShaderMaterial;
  private down: THREE.ShaderMaterial;
  private up: THREE.ShaderMaterial;
  private composite: THREE.ShaderMaterial;
  constructor(public renderer: THREE.WebGLRenderer, public cfg: { threshold: number; intensity: number; radius: number }, mobile: boolean) {
    const ht = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false };
    this.sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4, depthBuffer: true });
    for (let i = 0; i < (mobile ? 4 : 5); i++) this.mips.push(new THREE.WebGLRenderTarget(1, 1, ht));
    const mk = (frag: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
      new THREE.ShaderMaterial({ vertexShader: quadVert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
    this.prefilter = mk(prefilterFrag, { tSrc: { value: null }, uThreshold: { value: cfg.threshold } });
    this.down = mk(downFrag, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.up = mk(upFrag, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: cfg.radius } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.composite = mk(compositeFrag, { tScene: { value: this.sceneRT.texture }, tBloom: { value: null }, uIntensity: { value: cfg.intensity } }, { toneMapped: true });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.prefilter);
    this.quad.frustumCulled = false;
  }
  /** Drop MSAA on slow GPUs (the target is reallocated on next use; the texture object stays the same). */
  setSamples(n: number) {
    if (this.sceneRT.samples === n) return;
    this.sceneRT.samples = n;
    this.sceneRT.dispose();
  }
  setSize(drawW: number, drawH: number) {
    this.sceneRT.setSize(drawW, drawH);
    let w = drawW, h = drawH;
    for (const m of this.mips) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); m.setSize(w, h); }
  }
  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.cam);
  }
  /** Render the scene with bloom; `scissor` (CSS px width from the left) limits the final composite during a wipe. */
  render(scene: THREE.Scene, camera: THREE.Camera, scissorW: number | null, cssH: number) {
    const r = this.renderer;
    const prevScissor = r.getScissorTest();
    r.setScissorTest(false);
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(scene, camera);
    this.prefilter.uniforms.tSrc.value = this.sceneRT.texture;
    this.pass(this.prefilter, this.mips[0]);
    for (let i = 1; i < this.mips.length; i++) {
      this.down.uniforms.tSrc.value = this.mips[i - 1].texture;
      this.down.uniforms.uTexel.value.set(1 / this.mips[i - 1].width, 1 / this.mips[i - 1].height);
      this.pass(this.down, this.mips[i]);
    }
    for (let i = this.mips.length - 1; i > 0; i--) {
      this.up.uniforms.tSrc.value = this.mips[i].texture;
      this.up.uniforms.uTexel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      r.autoClear = false;
      this.pass(this.up, this.mips[i - 1]);
      r.autoClear = true;
    }
    this.composite.uniforms.tBloom.value = this.mips[0].texture;
    r.setRenderTarget(null);
    if (scissorW !== null) { r.setScissor(0, 0, Math.max(1, scissorW), cssH); r.setScissorTest(true); }
    r.autoClear = false;
    this.pass(this.composite, null);
    r.autoClear = true;
    r.setScissorTest(prevScissor && scissorW !== null);
  }
}
