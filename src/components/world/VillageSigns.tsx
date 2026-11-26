import { useEffect, useState } from "react";
import { Html } from "@react-three/drei";
import { VILLAGE_SIGNS, type VillageSign } from "@/components/world/villageGeo";
import { playerPos } from "@/components/world/playerPos";

const TONE: Record<VillageSign["tone"], string> = { green: "#1d6b45", dark: "#23272b", blue: "#1d4f9f", red: "#b3261e" };

/** Name boards of Michael City Village (entrance, districts, shops). Only the ones near the player are mounted, so the page stays light. */
export function VillageSigns() {
  const [near, setNear] = useState<VillageSign[]>([]);
  useEffect(() => {
    const tick = () => {
      if (playerPos.z > -230) { setNear(old => old.length ? [] : old); return; }   // far from the village
      const list = VILLAGE_SIGNS.filter(s => Math.hypot(s.x - playerPos.x, s.z - playerPos.z) < (s.big ? 190 : 95));
      setNear(old => old.length === list.length && old.every((o, i) => o === list[i]) ? old : list);
    };
    tick(); const t = window.setInterval(tick, 1000); return () => window.clearInterval(t);
  }, []);
  return <>{near.map((s, i) => <Html key={s.text + i + s.x} position={[s.x, s.y, s.z]} center distanceFactor={s.big ? 26 : 16} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
    <div style={{ background: TONE[s.tone], color: "#fff", border: "2px solid #f4f4f0", borderRadius: 6, padding: s.big ? "6px 16px" : "3px 9px", font: `800 ${s.big ? 26 : 15}px system-ui,sans-serif`, whiteSpace: "nowrap", letterSpacing: ".04em", boxShadow: "0 2px 6px #0006" }}>{s.text}</div>
  </Html>)}</>;
}
