// Print materials, node names and UV coverage of a GLB file.
// Usage: node inspect_glb.mjs file.glb
import { readFileSync } from "node:fs";

const b = readFileSync(process.argv[2]);
const jl = b.readUInt32LE(12);
const j = JSON.parse(b.subarray(20, 20 + jl).toString("utf8"));
console.log("materials:", (j.materials || []).map((m) => m.name).join(", "));
const allUV = (j.meshes || []).every((m) => m.primitives.every((p) => p.attributes.TEXCOORD_0 !== undefined));
console.log("all primitives have TEXCOORD_0:", allUV, "| meshes:", (j.meshes || []).length);
console.log("nodes:", (j.nodes || []).map((n) => n.name).filter(Boolean).join(", "));
