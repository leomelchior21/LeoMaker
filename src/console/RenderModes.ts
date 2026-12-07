import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { ConsoleModel, labelTextures, type MeshInfo, type Role } from './ConsoleModel';
import type { ModeId } from '../content/copy';
import { glowUniforms } from './Glow';
import { pcbTexture } from './PCB';

const css = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/** One place to tweak every mode. Colors also mirrored as CSS tokens in styles.css. */
export const MODE_CONFIG = {
  hero: {
    bg: '#050505', ink: '#F2F2EE', muted: '#5A5A57', dark: true,
    shell: css('--hero-shell', '#EEFF5A'), attenuation: css('--hero-attenuation', '#A8F000'), attenuationDistance: 0.42,
    rim: css('--hero-rim', '#C6FF1E'), rimStrength: 0.35, baseEmissive: 0.04,
    glow: '#B6FF1A', glowStrength: 2.4, glowK: 0.9, glowT0: 0.6,
    bloom: { threshold: 1.0, intensity: 0.55, radius: 0.85 },
    toneMapping: THREE.NeutralToneMapping, exposure: 1.18, envIntensity: 1.25,
  },
  design: { bg: '#1D4B8C', ink: '#FFFFFF', line: 1.15, hull: 1.5, trace: 0.8, dark: true },
  technology: {
    bg: '#F3F1EC', ink: '#121412', accent: '#04573B', dark: false,
    shell: '#EEFDF5', attenuation: '#08A86A', attenuationDistance: 1.6, rim: '#19C083', rimStrength: 0.12, baseEmissive: 0.0, edge: '#04573B', edgeStrength: 0.45, absorbStrength: 0.75, absorbK: 0.5,
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.05, envIntensity: 1.25,
  },
  pedagogy: { bg: '#F1ECDF', ink: '#1F2A44', line: 1.3, sketch: 0.85, hull: 1.7, dark: false },
} as const;

// ---------- studio environment (product photography, not a room) ----------
export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const panel = (w: number, h: number, intensity: number, pos: [number, number, number], rotZ = 0) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(intensity), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    m.rotateZ(rotZ);
    scene.add(m);
  };
  panel(16, 16, 1.6, [0, 14, 0]); // wide overhead softbox
  panel(1.4, 22, 10, [-11, 0, 3]); // long bright vertical strip, left
  panel(0.7, 18, 4, [11, 1, 1]); // thinner strip, right
  panel(7, 7, 2.6, [-7, 7, 9]); // high front-left softbox
  panel(0.35, 24, 3.0, [5, 3, 11], 0.65); // diagonal streak across the screen glass
  panel(26, 26, 0.18, [0, -12, 0]); // faint floor bounce
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.025, 0.1, 100);
  pmrem.dispose();
  return rt.texture;
}

// ---------- materials ----------
function acrylic(o: { color: string; att: string; dist: number; thickness: number; rim: string; rimStrength: number; base: number; edge?: string; edgeStrength?: number; glow?: [string, number, number, number?]; absorb?: [string, number, number] }) {
  const m = new THREE.MeshPhysicalMaterial({
    color: o.color, transmission: 1, roughness: 0.015, metalness: 0, ior: 1.49, thickness: o.thickness,
    attenuationColor: new THREE.Color(o.att), attenuationDistance: o.dist, clearcoat: 0.3, clearcoatRoughness: 0.04,
    dispersion: 0.3, side: THREE.DoubleSide, emissive: new THREE.Color(o.rim), emissiveIntensity: o.base, envMapIntensity: 1,
  });
  const u = {
    rimColor: { value: new THREE.Color(o.rim) }, rimStrength: { value: o.rimStrength }, rimPower: { value: 2.2 },
    edgeColor: { value: new THREE.Color(o.edge || '#000000') }, edgeStrength: { value: o.edgeStrength || 0 },
    // thickness-driven light: [colour, strength, falloff per unit of plastic crossed]
    glowColor: { value: new THREE.Color(o.glow?.[0] || '#000000') }, glowStrength: { value: o.glow?.[1] || 0 }, glowK: { value: o.glow?.[2] || 1 }, glowT0: { value: o.glow?.[3] ?? 0 },
    absorbColor: { value: new THREE.Color(o.absorb?.[0] || '#000000') }, absorbStrength: { value: o.absorb?.[1] || 0 }, absorbK: { value: o.absorb?.[2] || 1 },
    ...glowUniforms,
  };
  /** Fresnel edge glow (fluorescent acrylic gathers light at its edges) + optional edge tint (glass deepens at grazing angles). */
  const inject = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = `uniform vec3 rimColor;
uniform float rimStrength;
uniform float rimPower;
uniform vec3 edgeColor;
uniform float edgeStrength;
uniform vec3 glowColor; uniform float glowStrength; uniform float glowK; uniform float glowT0;
uniform vec3 absorbColor; uniform float absorbStrength; uniform float absorbK;
uniform sampler2D uThick; uniform vec2 uDrawRes; uniform float uThickOn;
` +
      sh.fragmentShader
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float lmFres = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
      totalEmissiveRadiance += rimColor * rimStrength * pow(lmFres, rimPower);
      // plastic crossed along this pixel (screen-space thickness pass); fall back to Fresnel
      float lmTh = lmFres * 1.5;
      if (uThickOn > 0.5) {
        // soft 5-tap read: the buffer is half resolution, a single tap shows stair-steps on walls
        vec2 uv = gl_FragCoord.xy / uDrawRes, px = 2.0 / uDrawRes;
        lmTh = texture2D(uThick, uv).r * 0.4 + (texture2D(uThick, uv + vec2(px.x, 0.0)).r + texture2D(uThick, uv - vec2(px.x, 0.0)).r
          + texture2D(uThick, uv + vec2(0.0, px.y)).r + texture2D(uThick, uv - vec2(0.0, px.y)).r) * 0.15;
        lmTh = max(lmTh, 0.0);
      }
      // thin faces stay dark and clear; light builds up only where the plastic gets thick
      float lmGlow = 1.0 - exp(-max(lmTh - glowT0, 0.0) * glowK);
      // back faces glow less, otherwise transmission lights every face twice and they go flat
      totalEmissiveRadiance += glowColor * glowStrength * lmGlow * (gl_FrontFacing ? 1.0 : 0.35);`)
        .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, edgeColor, clamp(edgeStrength * pow(lmFres, 1.6), 0.0, 1.0));
      outgoingLight = mix(outgoingLight, absorbColor, clamp(absorbStrength * (1.0 - exp(-lmTh * absorbK)), 0.0, 1.0));
      #include <opaque_fragment>`);
  };
  m.onBeforeCompile = inject;
  m.customProgramCacheKey = () => 'lm-acrylic';
  m.userData.inject = inject;
  m.userData.u = u; // live-tunable uniforms (debug: __xp.modes.mats.hero.shell.userData.u)
  return m;
}

const hatchVert = /* glsl */ `
varying vec3 vN;
#include <clipping_planes_pars_vertex>
void main() {
  vN = normalize(normalMatrix * normal);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const hatchFrag = /* glsl */ `
uniform vec3 paper; uniform vec3 ink; uniform float darkness; uniform float dpr; uniform vec3 lightDir;
varying vec3 vN;
#include <clipping_planes_pars_fragment>
float hatch(vec2 p, float ang, float sp, float w) {
  vec2 d = vec2(cos(ang), sin(ang));
  float v = dot(p, vec2(-d.y, d.x));
  float f = abs(fract(v / sp) - 0.5) * sp;
  return 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.9, f);
}
void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float l = max(dot(n, normalize(lightDir)), 0.0) * 0.82 + 0.18 - darkness;
  vec2 p = gl_FragCoord.xy / dpr;
  float h = 0.0;
  if (l < 0.78) h = max(h, hatch(p, 0.785, 6.0, 0.8) * 0.75);
  if (l < 0.52) h = max(h, hatch(p, -0.785, 6.0, 0.8) * 0.8);
  if (l < 0.3) h = max(h, hatch(p, 0.0, 4.0, 0.9));
  gl_FragColor = vec4(mix(paper, ink, h), 1.0);
}`;

const hullVert = /* glsl */ `
uniform float width; uniform vec2 resolution;
#include <clipping_planes_pars_vertex>
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 clip = projectionMatrix * mvPosition;
  vec3 vn = normalize(normalMatrix * normal);
  vec2 n2 = (projectionMatrix * vec4(vn, 0.0)).xy;
  float len = length(n2);
  if (len > 1e-5) clip.xy += (n2 / len) * width * 2.0 / resolution * clip.w;
  gl_Position = clip;
  #include <clipping_planes_vertex>
}`;
const hullFrag = /* glsl */ `
uniform vec3 color; uniform float opacity;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  gl_FragColor = vec4(color, opacity);
}`;

export class RenderModes {
  env: THREE.Texture;
  mats: Record<ModeId, Record<Role, THREE.Material>>;
  labelMats: Record<ModeId, Record<string, THREE.Material>>;
  lineMats: LineMaterial[] = [];
  hullMats: THREE.ShaderMaterial[] = [];
  hatchMats: THREE.ShaderMaterial[] = [];
  edgeMat: Record<'design' | 'pedagogy', LineMaterial>;
  sketchMat: LineMaterial;
  hullMat: Record<'design' | 'pedagogy', THREE.ShaderMaterial>;
  traceMat: Record<ModeId, LineMaterial>;
  pulseMat: LineMaterial;
  printMat: THREE.MeshPhysicalMaterial;
  printUniforms = { layer: { value: 1 }, layerH: { value: 0.1 }, rough: { value: 1 } };
  shadow: THREE.Mesh;
  traceLines: LineSegments2;
  pulseLines: LineSegments2;
  current: ModeId = 'hero';
  edges: { info: MeshInfo; edges: LineSegments2 | null; sketch: LineSegments2 | null; hull: THREE.Mesh | null }[] = [];
  lcdTexture: THREE.Texture;
  clipPlanes: THREE.Plane[] = [];
  /** Hides the glass front during production, while the plywood front stands in for it (glass keeps the positive side). */
  sweepPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e4);
  frontTechShell: THREE.MeshPhysicalMaterial;

  constructor(public renderer: THREE.WebGLRenderer, public scene: THREE.Scene, public model: ConsoleModel, lcdTexture: THREE.Texture) {
    this.env = studioEnvironment(renderer);
    this.lcdTexture = lcdTexture;
    const H = MODE_CONFIG.hero, T = MODE_CONFIG.technology, D = MODE_CONFIG.design, P = MODE_CONFIG.pedagogy;
    const chipTex = labelTextures.chip();
    const markTex = labelTextures.mark();
    const battTex = labelTextures.battery();

    const internals = () => ({
      pcb: new THREE.MeshStandardMaterial({ color: '#0f2a1d', roughness: 0.42, metalness: 0.05 }),
      dark: new THREE.MeshStandardMaterial({ color: '#141615', roughness: 0.55, metalness: 0.0 }),
      chip: new THREE.MeshStandardMaterial({ color: '#ffffff', map: chipTex, roughness: 0.35, metalness: 0.1 }),
      steel: new THREE.MeshStandardMaterial({ color: '#d7dadc', roughness: 0.22, metalness: 1.0 }),
    });
    const basic = (c: string) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const hatch = (darkness: number) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: hatchVert, fragmentShader: hatchFrag, clipping: true,
        uniforms: { paper: { value: new THREE.Color(P.bg) }, ink: { value: new THREE.Color(P.ink) }, darkness: { value: darkness }, dpr: { value: 1 }, lightDir: { value: new THREE.Vector3(-0.45, 0.7, 0.55) } },
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide,
      });
      this.hatchMats.push(m);
      return m;
    };

    const hi = internals(), ti = internals();
    // the board artwork (mask, pour, gold pads, silkscreen): full colour in technology, dimmed under the hero's tinted glass
    const board = pcbTexture();
    ti.pcb.map = board; ti.pcb.color.set('#ffffff'); ti.pcb.roughness = 0.38;
    hi.pcb.map = board; hi.pcb.color.set('#6f7d74');
    hi.steel.color.set('#80868a');
    hi.dark.color.set('#0c0d0c');
    const heroGlow: [string, number, number, number] = [H.glow, H.glowStrength, H.glowK, H.glowT0];
    const heroShell = acrylic({ color: H.shell, att: H.attenuation, dist: H.attenuationDistance, thickness: 0.32, rim: H.rim, rimStrength: H.rimStrength, base: H.baseEmissive, glow: heroGlow });
    // buttons are small solid pieces: they light up from a much thinner crossing, like the reference's glowing keys
    const heroBtn = acrylic({ color: H.shell, att: H.attenuation, dist: H.attenuationDistance, thickness: 0.55, rim: H.rim, rimStrength: 0.6, base: 0.22, glow: [H.glow, 2.6, 1.3, 0.12] });
    const techShell = acrylic({ color: T.shell, att: T.attenuation, dist: T.attenuationDistance, thickness: 0.32, rim: T.rim, rimStrength: T.rimStrength, base: 0, edge: T.edge, edgeStrength: T.edgeStrength, absorb: [T.edge, T.absorbStrength, T.absorbK] });
    this.frontTechShell = acrylic({ color: T.shell, att: T.attenuation, dist: T.attenuationDistance, thickness: 0.32, rim: T.rim, rimStrength: T.rimStrength, base: 0, edge: T.edge, edgeStrength: T.edgeStrength, absorb: [T.edge, T.absorbStrength, T.absorbK] });
    this.frontTechShell.clippingPlanes = [this.sweepPlane];
    const techBtn = acrylic({ color: T.shell, att: T.attenuation, dist: 0.6, thickness: 0.55, rim: T.rim, rimStrength: T.rimStrength, base: 0, edge: T.edge, edgeStrength: T.edgeStrength, absorb: [T.edge, T.absorbStrength, T.absorbK] });
    // the screen: deep smoked glass with a soft studio reflection, not a hole
    const blackGlass = new THREE.MeshPhysicalMaterial({ color: '#121a15', roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, reflectivity: 0.7, envMapIntensity: 1.6 });
    const bpFill = basic(D.bg);

    this.mats = {
      hero: { shell: heroShell, button: heroBtn, lens: heroShell, lcd: blackGlass, label: bpFill, ...hi },
      technology: { shell: techShell, button: techBtn, lens: techShell, lcd: new THREE.MeshBasicMaterial({ map: lcdTexture, toneMapped: false }), label: bpFill, ...ti },
      design: { shell: bpFill, button: bpFill, lens: bpFill, lcd: bpFill, label: bpFill, pcb: bpFill, dark: bpFill, chip: bpFill, steel: bpFill },
      pedagogy: { shell: hatch(0), button: hatch(0.22), lens: hatch(0.02), lcd: hatch(0.3), label: hatch(0), pcb: hatch(0.1), dark: hatch(0.3), chip: hatch(0.36), steel: hatch(0.08) },
    };
    const markMat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ map: markTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.labelMats = {
      hero: { mark: markMat('#E8FF7A', 0.38), battery: new THREE.MeshStandardMaterial({ map: battTex, roughness: 0.6, color: '#2a2c2a' }) },
      technology: { mark: markMat('#0A6A47', 0.55), battery: new THREE.MeshStandardMaterial({ map: battTex, roughness: 0.6 }) },
      design: { mark: markMat('#FFFFFF', 0.95), battery: bpFill },
      pedagogy: { mark: markMat(P.ink, 0.9), battery: this.mats.pedagogy.label },
    };

    // ---- line materials
    const lm = (color: string, width: number, opts: Partial<{ opacity: number; dashed: boolean; dashSize: number; gapSize: number }> = {}) => {
      const m = new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: width, worldUnits: false, dashed: !!opts.dashed, dashSize: opts.dashSize ?? 1, gapSize: opts.gapSize ?? 1, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 });
      m.toneMapped = false;
      m.clipping = true;
      this.lineMats.push(m);
      return m;
    };
    this.edgeMat = { design: lm(D.ink, D.line), pedagogy: lm(P.ink, P.line) };
    this.sketchMat = lm(P.ink, P.sketch, { opacity: 0.42 });
    this.traceMat = {
      hero: lm('#7b6a2c', 1.0, { opacity: 0.8 }),
      technology: lm('#c9982f', 1.5),
      design: lm(D.ink, D.trace, { opacity: 0.75 }),
      pedagogy: lm(P.ink, 0.8, { opacity: 0.7 }),
    };
    this.pulseMat = lm('#7CFFB8', 3.0, { dashed: true, dashSize: 0.28, gapSize: 2.2 });
    const hull = (color: string, width: number) => {
      const m = new THREE.ShaderMaterial({ vertexShader: hullVert, fragmentShader: hullFrag, side: THREE.BackSide, clipping: true, uniforms: { color: { value: new THREE.Color(color) }, width: { value: width }, resolution: { value: new THREE.Vector2(1, 1) }, opacity: { value: 1 } } });
      this.hullMats.push(m);
      return m;
    };
    this.hullMat = { design: hull(D.ink, D.hull), pedagogy: hull(P.ink, P.hull) };

    // ---- print material (chapter 05): emerald glass with layer lines and a rising clip plane
    this.printMat = acrylic({ color: T.shell, att: T.attenuation, dist: T.attenuationDistance, thickness: 0.32, rim: T.rim, rimStrength: T.rimStrength, base: 0, edge: T.edge, edgeStrength: T.edgeStrength, absorb: [T.edge, T.absorbStrength, T.absorbK] });
    const pu = this.printUniforms;
    const baseInject = this.printMat.userData.inject;
    this.printMat.onBeforeCompile = (sh) => {
      baseInject(sh);
      Object.assign(sh.uniforms, pu);
      sh.vertexShader = `varying vec3 vLocal;
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vLocal = position;`);
      sh.fragmentShader = `uniform float layer;
uniform float layerH;
uniform float rough;
varying vec3 vLocal;
` +
        sh.fragmentShader
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor = mix(roughnessFactor, 0.5, rough);`)
          .replace('#include <opaque_fragment>', `{
            float ln = abs(fract(vLocal.y / layerH) - 0.5);
            float line = smoothstep(0.3, 0.5, ln) * layer;
            outgoingLight = mix(outgoingLight, vec3(0.02, 0.34, 0.23), line * 0.55);
          }
          #include <opaque_fragment>`);
    };
    this.printMat.customProgramCacheKey = () => 'lm-print';
    this.printMat.clippingPlanes = this.clipPlanes;
    this.mats.pedagogy.shell.clippingPlanes = null;

    // ---- per-mesh overlays: edges, sketch, hull
    for (const info of model.meshes) {
      const entry: (typeof this.edges)[number] = { info, edges: null, sketch: null, hull: null };
      if (info.twin.attributes.position) {
        const eg = new THREE.EdgesGeometry(info.twin, 28);
        const lg = new LineSegmentsGeometry().fromEdgesGeometry(eg);
        const e = new LineSegments2(lg, this.edgeMat.design);
        e.computeLineDistances();
        e.visible = false;
        e.name = info.mesh.name + '__edges';
        info.mesh.add(e);
        entry.edges = e;
        const sk = new LineSegments2(sketchGeometry(eg.attributes.position.array as Float32Array, info.mesh.name.length), this.sketchMat);
        sk.visible = false;
        info.mesh.add(sk);
        entry.sketch = sk;
        if (info.role !== 'lcd') {
          const h = new THREE.Mesh(ConsoleModel.hullGeometry(info.mesh.geometry), this.hullMat.design);
          h.visible = false;
          h.raycast = () => {};
          info.mesh.add(h);
          entry.hull = h;
        }
        e.raycast = () => {};
        sk.raycast = () => {};
      }
      this.edges.push(entry);
    }

    // ---- traces: static + pulses (on pcb_main)
    const tg = new LineSegmentsGeometry().setPositions(model.traces.attributes.position.array as Float32Array);
    this.traceLines = new LineSegments2(tg, this.traceMat.hero);
    this.traceLines.name = 'traces';
    this.traceLines.raycast = () => {};
    model.parts.pcb_main.add(this.traceLines);
    const pulseGeo = new LineSegmentsGeometry().setPositions(continuousTraces(model.tracePaths));
    this.pulseLines = new LineSegments2(pulseGeo, this.pulseMat);
    this.pulseLines.computeLineDistances();
    this.pulseLines.position.z = 0.004;
    this.pulseLines.raycast = () => {};
    this.pulseLines.visible = false;
    model.parts.pcb_main.add(this.pulseLines);

    // ---- contact shadow (technology mode)
    const sc = document.createElement('canvas');
    sc.width = sc.height = 256;
    const c = sc.getContext('2d')!;
    const grd = c.createRadialGradient(128, 128, 4, 128, 128, 128);
    grd.addColorStop(0, 'rgba(18,20,18,0.34)');
    grd.addColorStop(0.45, 'rgba(18,20,18,0.12)');
    grd.addColorStop(1, 'rgba(18,20,18,0)');
    c.fillStyle = grd;
    c.fillRect(0, 0, 256, 256);
    const st = new THREE.CanvasTexture(sc);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, toneMapped: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.renderOrder = -1;
    this.shadow.raycast = () => {};
    scene.add(this.shadow);
  }

  setResolution(w: number, h: number, dpr: number) {
    for (const m of this.lineMats) m.resolution.set(w, h);
    for (const m of this.hullMats) { m.uniforms.resolution.value.set(w * dpr, h * dpr); m.uniforms.width.value = (m === this.hullMat.design ? MODE_CONFIG.design.hull : MODE_CONFIG.pedagogy.hull) * dpr; }
    for (const m of this.hatchMats) m.uniforms.dpr.value = dpr;
  }

  /** Switch every mesh, overlay and the renderer to a mode. Cheap: material swaps only. */
  apply(mode: ModeId, opts: { printing?: boolean } = {}) {
    this.current = mode;
    const lineMode = mode === 'design' || mode === 'pedagogy' ? mode : null;
    for (const e of this.edges) {
      const { mesh, role } = e.info;
      if (role === 'label') mesh.material = this.labelMats[mode][mesh.userData.tex as string] || this.mats[mode].label;
      else if (opts.printing && mesh === this.model.shellBackMesh && mode === 'technology') mesh.material = this.printMat;
      else if (mesh === this.model.shellFrontMesh && mode === 'technology') mesh.material = this.frontTechShell;
      else mesh.material = this.mats[mode][role];
      if (e.edges) { e.edges.visible = !!lineMode; if (lineMode) e.edges.material = this.edgeMat[lineMode]; }
      if (e.sketch) e.sketch.visible = mode === 'pedagogy';
      if (e.hull) { e.hull.visible = !!lineMode; if (lineMode) e.hull.material = this.hullMat[lineMode]; }
    }
    this.traceLines.material = this.traceMat[mode];
    this.traceLines.visible = !!lineMode; // lit modes have the copper in the board texture
    const cfg = MODE_CONFIG[mode];
    if (mode === 'hero' || mode === 'technology') {
      const c = MODE_CONFIG[mode];
      this.scene.background = new THREE.Color(c.bg);
      this.scene.environment = this.env;
      this.scene.environmentIntensity = c.envIntensity;
      this.renderer.toneMapping = c.toneMapping;
      this.renderer.toneMappingExposure = c.exposure;
      this.renderer.setClearColor(c.bg, 1);
    } else {
      this.scene.background = null;
      this.scene.environment = null;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setClearColor(cfg.bg, 0);
    }
    this.shadow.visible = mode === 'technology';
  }
}

/** Hand-drawn twin of the edges: jittered, slightly rotated, overshooting each corner. */
function sketchGeometry(src: Float32Array, seed: number) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280) - 0.5;
  const out: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < src.length; i += 6) {
    a.set(src[i], src[i + 1], src[i + 2]);
    b.set(src[i + 3], src[i + 4], src[i + 5]);
    const len = a.distanceTo(b);
    if (len < 0.02) continue;
    d.subVectors(b, a).normalize();
    const over = Math.min(0.28, 0.08 + len * 0.06);
    const j = 0.035;
    out.push(
      a.x - d.x * over * (0.6 + rnd()) + rnd() * j, a.y - d.y * over * (0.6 + rnd()) + rnd() * j, a.z - d.z * over + rnd() * j,
      b.x + d.x * over * (0.6 + rnd()) + rnd() * j, b.y + d.y * over * (0.6 + rnd()) + rnd() * j, b.z + d.z * over + rnd() * j,
    );
  }
  return new LineSegmentsGeometry().setPositions(out);
}

/** Traces as segments whose line distances run continuously along each route (for travelling pulses). */
function continuousTraces(paths: THREE.Vector3[][]) {
  const out: number[] = [];
  for (const p of paths) for (let i = 0; i < p.length - 1; i++) out.push(p[i].x, p[i].y, p[i].z, p[i + 1].x, p[i + 1].y, p[i + 1].z);
  return out;
}
