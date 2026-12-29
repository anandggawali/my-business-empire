# Custom Realistic 3D Characters Slot (`.glb` / `.gltf`)

Drop your realistic rigged `.glb` character files here (for example exported from Blender, Mixamo, or Ready Player Me), such as:

- `player.glb`
- `customer_male_1.glb`
- `customer_female_1.glb`
- `supplier.glb`

Our character loader (`game-3d/js/characters.js`) currently uses sculpted, animated procedural 3D humans (with blinking eyes, lip-sync mouth, joints, shoes, accessories, and talking gestures) as an immediate realistic fallback, and exposes `loadCustomCharacterGLB(url)` so your models can be swapped in cleanly with zero changes to the game economy or voice system.
