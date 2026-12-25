# Sculta game props

Blockout 3D models for the survivor game scene (signposts, lamp, supply crate,
barrels, fire barrel, bench, watchtower, rusted car, trees, rock, fences,
road barrier, bunker, and the survivor character).

- `src/*.sculta` — source scripts (Sculta-Pipe). Edit these.
- `glb/*.glb` — game-ready glTF 2.0 (Y-up, meters), one named node per part.
  Emissive materials mark glowing parts (lamp, crate panel, fire, flashlight, doorway).
- `previews/*.png` — quad studio previews.
- `build.sh` — rebuilds everything. Run `./build.sh` (uses `npx sculta-3d@0.5.0`).

Models are low-poly blockouts built from primitives, not textured like the concept art.
