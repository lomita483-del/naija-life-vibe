import * as THREE from "three";

/** The "rar" furniture pack shipped with a 1×1 yellow placeholder texture instead of its real colours, so colour each model by name. */
const RAR: Record<string, string> = {
  armchair: "#8b5a3c", big_mouse: "#232326", black_book: "#1c1c1e", blue_book: "#2f5fbf", blue_flower: "#4a7de0", blue_vase: "#3b5bb5",
  couch: "#6b7280", cylinder_lamp: "#f1e4c3", dark_case: "#2b2b2f", desk: "#8a6a45", double_bed: "#d9d3c9", gaming_chair: "#1f2937",
  gaming_keyboard: "#121214", gaming_screen: "#0e1424", green_book: "#2e7d4f", green_plant: "#3f9b4b", "l-shaped_bookshelf": "#8a6a45",
  "l-shaped_couch": "#5b6475", "l-shaped_desk": "#7a5a3a", lamp: "#f3e9d2", laptop: "#9aa0a6", larger_case: "#3a3a40", nightstand: "#8a6a45",
  old_keyboard: "#cfc8b8", old_screen: "#cfc8b8", pink_vase: "#e48bb4", purple_book: "#7c4dbb", rectangle_table: "#8a6a45", round_table: "#8a6a45",
  seedling: "#5fbf5a", short_nightstand: "#8a6a45", single_bed: "#d9d3c9", small_mouse: "#232326", standart_bookshelf: "#8a6a45",
  standart_chair: "#8a6a45", standart_wardrobe: "#8a6a45", table: "#8a6a45", thin_chair: "#6b4f33", triple_cactus: "#4a9a55",
  triple_flower: "#e0a030", twin_wardrobe: "#8a6a45", vaselamp: "#e8d7a8", wall_bookshelf_large: "#8a6a45", wall_bookshelf_small: "#8a6a45",
  yellow_book: "#e6c229", yellow_vase: "#e6c229",
};
export function fixFurnitureColors(root: THREE.Object3D, url?: string | null) {
  if (!url || !url.includes("/rar/")) return;
  const name = url.split("/").pop()!.replace(/\.glb$/i, "");
  const hex = RAR[name]; if (!hex) return;
  root.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.material) return;
    (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => {
      const q = x as THREE.MeshStandardMaterial; if (!q.isMeshStandardMaterial) return;
      const img: any = q.map?.image;
      if (!q.map || (img && img.width <= 2)) { q.map = null; q.color.set(hex); q.metalness = 0; q.roughness = 0.8; q.needsUpdate = true; }
    });
  });
}
