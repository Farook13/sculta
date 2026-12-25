// Attach painted textures to the GLB files built by build.sh.
// Sculta exports UVs (unwrap) but cannot bind image textures, so this step does it:
// each material is matched by name to a texture in textures/ and gets baseColorTexture.
// Emissive (glowing) and alpha-blended materials keep their flat colours.
// Usage: node texture_glb.mjs [glb-dir]
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const TEX_DIR = join(HERE, "textures");
const GLB_DIR = process.argv[2] || join(HERE, "glb");

// First matching rule wins.
const RULES = [
  [/pine_leaves/, "grass_leaves"],
  [/rust_paint|rusty/, "rust_metal"],
  [/concrete|^rock$/, "concrete"],
  [/dark_steel|dark_metal|steel|fence_metal|barrier_base|burn_barrel|flashlight_body|roof_tin|ladder/, "dark_steel"],
  [/jacket|pants|backpack|boots/, "fabric_jacket"],
  [/wood|pallet|tower|cabin|crate|sign_board|bark|bat|post/, "wood_weathered"],
];

const pad4 = (n) => (4 - (n % 4)) % 4;

function processGlb(file) {
  const buf = readFileSync(file);
  const jl = buf.readUInt32LE(12);
  const j = JSON.parse(buf.subarray(20, 20 + jl).toString("utf8"));
  const binHeader = 20 + jl;
  const bl = buf.readUInt32LE(binHeader);
  const bin = buf.subarray(binHeader + 8, binHeader + 8 + bl);

  j.images ||= [];
  j.textures ||= [];
  j.samplers ||= [];
  j.bufferViews ||= [];
  j.materials ||= [];

  const parts = [bin];
  let offset = bin.length;
  const texIndex = new Map();
  let changed = 0;

  const textureFor = (texName) => {
    if (texIndex.has(texName)) return texIndex.get(texName);
    const img = readFileSync(join(TEX_DIR, texName + ".jpg"));
    const p = pad4(offset);
    if (p) parts.push(Buffer.alloc(p));
    offset += p;
    const bv = j.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: img.length }) - 1;
    parts.push(img);
    offset += img.length;
    const ii = j.images.push({ bufferView: bv, mimeType: "image/jpeg", name: texName }) - 1;
    if (j.samplers.length === 0) {
      j.samplers.push({ magFilter: 9729, minFilter: 9729, wrapS: 10497, wrapT: 10497 });
    }
    const ti = j.textures.push({ source: ii, sampler: 0 }) - 1;
    texIndex.set(texName, ti);
    return ti;
  };

  for (const m of j.materials) {
    if (m.alphaMode === "BLEND") continue;
    if ((m.emissiveFactor || []).some((v) => v > 0)) continue;
    const rule = RULES.find(([re]) => re.test(m.name));
    if (!rule) continue;
    const pbr = (m.pbrMetallicRoughness ||= {});
    pbr.baseColorTexture = { index: textureFor(rule[1]) };
    pbr.baseColorFactor = [1, 1, 1, 1];
    changed++;
  }

  // Rebuild the binary chunk with the appended images.
  const p = pad4(offset);
  if (p) parts.push(Buffer.alloc(p));
  offset += p;
  const newBin = Buffer.concat(parts);
  j.buffers[0].byteLength = newBin.length;
  // glTF forbids empty arrays; drop the ones we created but did not fill.
  for (const k of ["images", "textures", "samplers"]) {
    if (j[k] && j[k].length === 0) delete j[k];
  }

  let jsonBytes = Buffer.from(JSON.stringify(j), "utf8");
  const jp = pad4(jsonBytes.length);
  jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc(jp, 0x20)]);

  const total = 12 + 8 + jsonBytes.length + 8 + newBin.length;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546c67, 0); // "glTF"
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jsonBytes.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16); // "JSON"
  jsonBytes.copy(out, 20);
  const bo = 20 + jsonBytes.length;
  out.writeUInt32LE(newBin.length, bo);
  out.writeUInt32LE(0x004e4942, bo + 4); // "BIN\0"
  newBin.copy(out, bo + 8);
  writeFileSync(file, out);
  return changed;
}

for (const f of readdirSync(GLB_DIR).filter((f) => f.endsWith(".glb")).sort()) {
  const n = processGlb(join(GLB_DIR, f));
  console.log(`textured ${f}: ${n} material(s)`);
}
