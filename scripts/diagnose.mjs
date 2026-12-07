// Render diagnostic: dumps every mesh's material in hero + technology modes, renderer and scene state.
// Usage: node scripts/diagnose.mjs <out.md> [url]   (dev server must be running)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('../../COLDCASE/node_modules/playwright');
const [out = 'diagnose.md', url = 'http://localhost:5173/'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
const md = await page.evaluate(() => {
  const xp = window.__xp;
  const r = xp.renderer;
  const TM = { 0: 'NoToneMapping', 1: 'Linear', 2: 'Reinhard', 3: 'Cineon', 4: 'ACESFilmic', 5: 'Custom', 6: 'AgX', 7: 'Neutral' };
  const SIDE = { 0: 'Front', 1: 'Back', 2: 'Double' };
  const f = (v, d = 3) => (typeof v === 'number' ? +v.toFixed(d) : v ?? '—');
  const lines = [];
  for (const mode of ['hero', 'technology']) {
    xp.modes.apply(mode);
    lines.push(`\n## Mode: ${mode}\n`);
    lines.push(`- renderer.toneMapping: ${TM[r.toneMapping]} · exposure ${f(r.toneMappingExposure)} · outputColorSpace ${r.outputColorSpace}`);
    const env = xp.scene.environment;
    lines.push(`- scene.environment: ${env ? `${env.constructor.name} ${env.image?.width ?? '?'}×${env.image?.height ?? '?'} (PMREM of custom lightformer panels, studioEnvironment())` : 'none'} · environmentIntensity ${f(xp.scene.environmentIntensity)}`);
    lines.push(`- scene.background: ${xp.scene.background ? '#' + xp.scene.background.getHexString() : 'null'}`);
    lines.push('');
    lines.push('| mesh | part | role | class | transmission | thickness | roughness | ior | transparent | opacity | side | emissive × int. | envMapInt. | extras |');
    lines.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    const seen = new Set();
    for (const { mesh, role, part } of xp.model.meshes) {
      const m = mesh.material;
      const key = mesh.name + m.uuid;
      if (seen.has(key)) continue;
      seen.add(key);
      const ex = [];
      if (m.attenuationColor) ex.push(`att #${m.attenuationColor.getHexString()} @${f(m.attenuationDistance)}`);
      if (m.dispersion) ex.push(`disp ${f(m.dispersion)}`);
      if (m.clearcoat) ex.push(`cc ${f(m.clearcoat)}`);
      if (m.userData?.inject) ex.push('fresnel rim inject');
      if (m.map) ex.push('map');
      lines.push(`| ${mesh.name} | ${part} | ${role} | ${m.type} | ${f(m.transmission)} | ${f(m.thickness)} | ${f(m.roughness)} | ${f(m.ior)} | ${m.transparent} | ${f(m.opacity)} | ${SIDE[m.side]} | ${m.emissive ? '#' + m.emissive.getHexString() + ' × ' + f(m.emissiveIntensity) : '—'} | ${f(m.envMapIntensity)} | ${ex.join(', ')} |`);
    }
  }
  lines.push('\n## Geometry of the shells\n');
  lines.push('| mesh | vertices | bbox (units, 1 = 10 mm) | normals | notes |');
  lines.push('|---|---|---|---|---|');
  for (const { mesh } of xp.model.meshes) {
    if (!['shell_front', 'shell_back', 'lens', 'lcd_frame', 'lcd_screen', 'button_a', 'dpad'].includes(mesh.name)) continue;
    const g = mesh.geometry;
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new mesh.position.constructor());
    lines.push(`| ${mesh.name} | ${g.attributes.position.count} | ${f(s.x, 2)} × ${f(s.y, 2)} × ${f(s.z, 2)} | ${g.attributes.normal ? 'yes' : 'no'} | |`);
  }
  const info = r.info;
  lines.push(`\n## Frame cost\n\n- draw calls last frame: ${info.render.calls} · triangles ${info.render.triangles} · programs ${info.programs?.length}`);
  lines.push(`- transmissionResolutionScale: ${r.transmissionResolutionScale} · pixelRatio ${r.getPixelRatio()}`);
  return lines.join('\n');
});
writeFileSync(out, '# LM-01 render diagnostic\n' + md + '\n');
console.log('written', out);
await browser.close();
