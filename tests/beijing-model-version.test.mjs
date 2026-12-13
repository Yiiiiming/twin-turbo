import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTrack } from '../src/engine.js';
import { addCityLandmark, cityLandmarkPlacements } from '../src/city-scenery.js';

// Accepted source: twin-turbo-beijing-plus20-release-20261012, published as
// commit 81ed7d6fb06b5285d651480b45d0975ecbfbaf01. Its release manifest pins
// beijing-city-landmarks.js to Git blob f38b39fe91d25b98dd9cabb0f00a0c913cfa3526.
// 2026-12-13: “北京完全重新建一遍 精致一点！” supersedes those visual
// fingerprints. Reviewed 23 production models, including the drive-through
// stadium. The route and the separate collision fingerprints stay frozen.
// Follow-up realism and anti-flicker review on 2026-12-13 changes only
// Tiananmen, Temple of Heaven and the National Stadium below.
// Preserve command order and round numeric arguments to six decimal places.
// There is deliberately no automatic baseline-update mode. An intentional
// model revision needs explicit review of the new geometry and its baseline.
const ACCEPTED_MODELS = [
  ['temple-of-heaven', 3557, '9196e5cbe0862044e8b368416f82dcefe00c2e19bd28e94d847f760481ecef7d'],
  ['palace-gate', 4301, '12dfc762b09650c016a039bc0213cf4bae3c304e09ac7b2b9fc8719af51f0f17'],
  ['beijing-paifang', 2524, '439979909ee1f0e259c18a45590237cb3939e5b2103851cd4671dae7934bf6cb'],
  // 2026-10-20: explicitly requested mandatory drive-through stadium; reviewed
  // hollow bowl, red seats, steel shell, two open portals and solid infield rail.
  // 2026-10-20: user requested a more finished stadium interior and missing
  // football goals. Adds two open physical goals/nets, pitch markings, seat
  // backs, recessed stair entrances, railings, dugouts and a match scoreboard.
  // The 2026-12-13 stadium retains those features and adds the illuminated shell.
  ['beijing-birds-nest', 5381, '9e77dc1b9472cb0dacff5ce1d173ed9f240aef3d73d63d2c752b094851281bc1'],
  ['beijing-water-cube', 2250, '969b2b8249f51773f6c950cbc064565bf728985a611664a5cca0c8c96f61f574'],
  ['beijing-ncpa', 1679, '581484901045e301f6d776c1f48e2e1c0c2295f350b3b90b63eab3f01e4f1715'],
  ['beijing-cctv', 795, 'c3ef8478ec7289cff4737b0d7822c6367a1239e5cc5fb07c9e93c8d187fdf0af'],
  ['beijing-china-zun', 2741, '384050429082aedd7dd3bf2c9c414f2b9feef0992f87220bb0e7f1fbc3823301'],
  ['beijing-beihai-dagoba', 1538, 'f7160e25b918712bf2e5e989269bb10431a2848aca0579eddd2c7e6782c4951f'],
  ['beijing-fragrant-tower', 799, 'be5fbf76276c8ebf91b643aca2bc99cb89e5fa4cf47e529e7e02fb6a70963071'],
  // Retain the October water clearance under the revised bridge and reflections.
  ['beijing-seventeen-arch', 1355, 'f921937da5212e787cb319d40be14e5514ed836d72c9a8aa67923fae47f97a09'],
  ['beijing-drum-tower', 2924, '725a0ae8cb095dd59d9da64d8acea7c4a19658c779090417a06104322148ab00'],
  ['beijing-bell-tower', 1806, '53a6d750f00e00c96af483313dd7f8733e57a19bd6e4f9cfd0c0a308dbb06694'],
  ['beijing-zhengyangmen', 2298, 'a89fda2bda5d748f8f5703137761b8667b61c8556afa91864ccd3540d29a4fcd'],
  ['beijing-jingshan', 1382, '78f4aafde8e533dabe06e475672263f0abeca6b3ba879c140d80b11401e5f8af'],
  ['beijing-yonghe', 4063, '396d1e94ba53e6550309e548e25069f13860d102d8ccf57926e52b1dbf5f1451'],
  ['beijing-confucius', 1533, '02f686a03293d926bc3b20cce2860d38c4fcc824224b8c63330d99bbf993495a'],
  ['beijing-national-museum', 550, 'f56b762df8203293ca9fe881c6758fb0a6172250a66ff49403ad0106141cdaad'],
  ['beijing-railway-station', 1306, '2665782fa033063001a4ad383a82ccce4440bd729ed6d87aa45a3401fb1aab88'],
  ['beijing-exhibition-center', 778, '603ac44f3788ff9335ac9e6c2bc2daa1a157392bc2ac532c7ecc92aaa72c1813'],
  ['beijing-miaoying', 1520, 'c3aa85a30df074c21591a67e0a5c318e7a096511c81e3b5734934bd33718a35f'],
  ['beijing-capital-museum', 1094, '2350d16b8e3ae60a58b3bdc164e022722ada6971c353ebddafffcf6de7c00501'],
  ['beijing-planetarium', 922, '3dd4df10cd806b93c836d8fd4a566560ceae6768bd9e01f008309826bcadd272'],
];

function normalize(value) {
  if (typeof value === 'number') {
    assert.ok(Number.isFinite(value), 'model commands must contain finite geometry');
    return Number(value.toFixed(6));
  }
  return Array.isArray(value) ? value.map(normalize) : value;
}

function productionFingerprint(kind) {
  const commands = [], mesh = { colliders: [] };
  for (const method of ['triangle', 'quad', 'box', 'cone']) {
    mesh[method] = (...args) => commands.push([method, ...args.map(normalize)]);
  }
  addCityLandmark(mesh, { kind, x: 0, z: 0, angle: 0, side: 1, elevation: 0 });
  assert.ok(Array.isArray(mesh.colliders), 'decorative detail must restore the collider context');
  return { count: commands.length, sha256: createHash('sha256').update(JSON.stringify(commands)).digest('hex') };
}

test.afterEach(() => setTrack('coast'));

test('Beijing production placements retain every accepted named model', () => {
  setTrack('coast-beijing');
  assert.deepEqual(cityLandmarkPlacements().map(item => item.kind).sort(), ACCEPTED_MODELS.map(([kind]) => kind).sort());
});

for (const [kind, count, sha256] of ACCEPTED_MODELS) {
  test(`Beijing production rendering preserves the accepted ${kind} model`, () => {
    setTrack('coast-beijing');
    assert.deepEqual(productionFingerprint(kind), { count, sha256 }, `${kind}: accepted model changed or production dispatch missed it`);
  });
}
