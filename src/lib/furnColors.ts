import * as THREE from "three";

/** The "rar" furniture pack shipped with a 1×1 yellow placeholder texture instead of its real colours, so colour each model by name. */
const RAR: Record<string, string> = {
  armchair: "#c8734a", big_mouse: "#2b2f3a", black_book: "#22262e", blue_book: "#2f6fe0", blue_flower: "#4f8cff", blue_vase: "#2f6fe0",
  couch: "#4f7f8a", cylinder_lamp: "#fff0cf", dark_case: "#2d3340", desk: "#c79a68", double_bed: "#e9e4f2", gaming_chair: "#e0364f",
  gaming_keyboard: "#1b1f2a", gaming_screen: "#101a38", green_book: "#2fa56b", green_plant: "#3fbf63", "l-shaped_bookshelf": "#b98558",
  "l-shaped_couch": "#3f6a96", "l-shaped_desk": "#b98558", lamp: "#ffeec2", laptop: "#b9c0cc", larger_case: "#343c4d", nightstand: "#c79a68",
  old_keyboard: "#e3ddd0", old_screen: "#e3ddd0", pink_vase: "#f07bb0", purple_book: "#8a5be0", rectangle_table: "#c79a68", round_table: "#d6a979",
  seedling: "#58d06a", short_nightstand: "#c79a68", single_bed: "#e3edf7", small_mouse: "#2b2f3a", standart_bookshelf: "#b98558",
  standart_chair: "#d6a979", standart_wardrobe: "#c79a68", table: "#c79a68", thin_chair: "#8a6a4a", triple_cactus: "#43b86a",
  triple_flower: "#ffb830", twin_wardrobe: "#d6a979", vaselamp: "#ffe6a8", wall_bookshelf_large: "#b98558", wall_bookshelf_small: "#c79a68",
  yellow_book: "#ffc933", yellow_vase: "#ffc933",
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
      if (!q.map || (img && img.width <= 2)) { q.map = null; q.color.set(hex); q.metalness = 0.05; q.roughness = 0.55; q.needsUpdate = true; }
    });
  });
}
