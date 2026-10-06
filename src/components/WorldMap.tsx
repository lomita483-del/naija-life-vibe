import { useEffect, useMemo, useRef, useState } from "react";
import {
  Car,
  DoorOpen,
  Home,
  MessageCircle,
  MapPin,
  Shield,
  ShoppingBag,
  TreePine,
  Utensils,
  X,
} from "lucide-react";
import {
  getCityNpcs,
  getLocations,
  getMyHome,
  moveHomeItem,
  talkToNpc,
  type CityNpc,
  type HomeState,
  type Location,
  type Player,
} from "@/lib/game";

type Mode = "street" | "house";
type Point = { x: number; y: number };

const WORLD = { w: 2600, h: 1700 };
const HOUSE = { w: 1500, h: 950 };

const buildings = [
  { id: "home", x: 250, y: 260, w: 430, h: 300, label: "Your Compound", kind: "house", color: "from-[#9b6240] to-[#4e3025]", icon: Home },
  { id: "shop", x: 900, y: 190, w: 330, h: 250, label: "Mama Ngozi Shop", kind: "shop", color: "from-[#b78a4d] to-[#60431f]", icon: ShoppingBag },
  { id: "restaurant", x: 1510, y: 220, w: 390, h: 280, label: "Buka & Grill", kind: "food", color: "from-[#a25c40] to-[#542d25]", icon: Utensils },
  { id: "police", x: 1970, y: 1000, w: 350, h: 270, label: "Police Station", kind: "police", color: "from-[#536b7e] to-[#263645]", icon: Shield },
  { id: "club", x: 1160, y: 1120, w: 420, h: 270, label: "Clubhouse", kind: "club", color: "from-[#704c8b] to-[#281b3b]", icon: MessageCircle },
  { id: "estate", x: 260, y: 1110, w: 470, h: 270, label: "New Estate", kind: "house", color: "from-[#8d765d] to-[#4b4037]", icon: Home },
] as const;

const collisionBoxes = buildings.map((b) => ({
  x1: b.x - 28,
  y1: b.y - 28,
  x2: b.x + b.w + 28,
  y2: b.y + b.h + 28,
}));

const roads = [
  { x: 0, y: 650, w: WORLD.w, h: 230, rotate: 0 },
  { x: 1120, y: 0, w: 250, h: WORLD.h, rotate: 0 },
  { x: 0, y: 1435, w: WORLD.w, h: 150, rotate: 0 },
];

function insideCollision(p: Point) {
  return collisionBoxes.some((b) => p.x > b.x1 && p.x < b.x2 && p.y > b.y1 && p.y < b.y2);
}

function clampPoint(p: Point, size: { w: number; h: number }): Point {
  return {
    x: Math.max(70, Math.min(size.w - 70, p.x)),
    y: Math.max(70, Math.min(size.h - 70, p.y)),
  };
}

function ThreeDCharacter({
  x,
  y,
  name,
  player = false,
  skin = "#7b4a2f",
  shirt = "#177b58",
  scale = 1,
}: {
  x: number;
  y: number;
  name: string;
  player?: boolean;
  skin?: string;
  shirt?: string;
  scale?: number;
}) {
  return (
    <div
      className="absolute z-40 pointer-events-none"
      style={{
        left: x,
        top: y,
        transform: `translate(-50%,-50%) scale(${scale})`,
        transformStyle: "preserve-3d",
      }}
    >
      <div className="relative h-[78px] w-[58px]" style={{ perspective: "220px" }}>
        <div
          className="absolute left-[12px] top-[4px] h-[28px] w-[28px] rounded-full border-2 border-black/30 shadow-[inset_-6px_-5px_0_rgba(0,0,0,.18),4px_5px_8px_rgba(0,0,0,.28)]"
          style={{ background: skin }}
        />
        <div className="absolute left-[14px] top-0 h-[10px] w-[25px] rounded-t-full bg-[#21170f] shadow-[inset_-4px_-2px_0_rgba(255,255,255,.08)]" />
        <div
          className="absolute left-[7px] top-[29px] h-[32px] w-[40px] rounded-[15px_15px_9px_9px] border border-white/20 shadow-[inset_-7px_-4px_0_rgba(0,0,0,.18),5px_7px_9px_rgba(0,0,0,.28)]"
          style={{ background: shirt }}
        />
        <div className="absolute left-[14px] top-[34px] h-[8px] w-[26px] rounded bg-white/15" />
        <div className="absolute left-[10px] top-[58px] h-[19px] w-[13px] -rotate-[4deg] rounded-b-lg bg-[#202226] shadow-[3px_4px_4px_rgba(0,0,0,.35)]" />
        <div className="absolute left-[31px] top-[58px] h-[19px] w-[13px] rotate-[4deg] rounded-b-lg bg-[#202226] shadow-[3px_4px_4px_rgba(0,0,0,.35)]" />
        <div className="absolute left-[5px] top-[73px] h-[6px] w-[18px] rounded-full bg-black/75" />
        <div className="absolute left-[31px] top-[73px] h-[6px] w-[18px] rounded-full bg-black/75" />
        <div className="absolute left-[6px] top-[39px] h-[18px] w-[7px] rounded-full bg-black/20" />
        <div className="absolute right-[5px] top-[39px] h-[18px] w-[7px] rounded-full bg-white/10" />
        <div className="absolute left-1/2 top-[80px] h-3 w-12 -translate-x-1/2 rounded-full bg-black/35 blur-[3px]" />
        {player && <div className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200/30 bg-amber-300 px-2 py-1 text-[9px] font-black text-black shadow-lg">{name}</div>}
        {!player && <div className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/65 px-2 py-1 text-[8px] font-bold text-white/80">{name}</div>}
      </div>
    </div>
  );
}

function Building({
  building,
  onEnter,
}: {
  building: typeof buildings[number];
  onEnter: (id: string) => void;
}) {
  const Icon = building.icon;
  return (
    <button
      type="button"
      onClick={() => onEnter(building.id)}
      className="absolute z-20 text-left transition active:scale-[.98] hover:brightness-110"
      style={{ left: building.x, top: building.y, width: building.w, height: building.h }}
    >
      <div className={`relative h-full w-full overflow-visible rounded-[18px] border-2 border-black/45 bg-gradient-to-b ${building.color} shadow-[0_24px_38px_rgba(0,0,0,.38)]`}>
        <div className="absolute -top-8 left-2 right-2 h-10 rounded-t-[18px] border-2 border-black/35 bg-[#40291f] shadow-[inset_0_5px_0_rgba(255,255,255,.08)]" />
        <div className="absolute left-6 right-6 top-8 grid grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => <span key={i} className="h-12 rounded-md border border-white/20 bg-sky-950/70 shadow-[inset_3px_3px_0_rgba(255,255,255,.08)]" />)}
        </div>
        <div className="absolute bottom-0 left-1/2 h-[29%] w-[18%] -translate-x-1/2 rounded-t-xl border-2 border-black/30 bg-[#291a14]" />
        <div className="absolute -bottom-11 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-white/10 bg-black/75 px-3 py-1.5 text-[10px] font-black text-white shadow-xl">
          <Icon size={11} /> {building.label}
        </div>
      </div>
    </button>
  );
}

function Tree({ x, y, palm = false }: { x: number; y: number; palm?: boolean }) {
  return (
    <div className="absolute z-10 pointer-events-none" style={{ left: x, top: y }}>
      <div className="relative h-[86px] w-[70px]">
        <div className={`absolute bottom-0 left-1/2 h-[48px] w-[13px] -translate-x-1/2 rounded-full ${palm ? "bg-[#72523a]" : "bg-[#533a2a]"} shadow-[inset_3px_0_0_rgba(255,255,255,.12)]`} />
        <div className="absolute left-1/2 top-0 -translate-x-1/2 text-[54px] leading-none">{palm ? "🌴" : "🌳"}</div>
      </div>
    </div>
  );
}

export function WorldMap({ player, onPlayerChange }: { player: Player; onPlayerChange: (p: Player) => void }) {
  const [mode, setMode] = useState<Mode>("street");
  const [pos, setPos] = useState<Point>({ x: 820, y: 1010 });
  const [npcs, setNpcs] = useState<(CityNpc & Point)[]>([]);
  const [dialogue, setDialogue] = useState("");
  const [near, setNear] = useState<(CityNpc & Point) | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [home, setHome] = useState<HomeState | null>(null);
  const [viewport, setViewport] = useState({ w: 900, h: 620 });
  const [housePos, setHousePos] = useState<Point>({ x: 760, y: 780 });
  const [keys, setKeys] = useState<Record<string, boolean>>({});
  const [draggingFurniture, setDraggingFurniture] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const houseViewportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void getLocations().then(setLocations).catch(() => {});
    void getCityNpcs(player.location_id)
      .then((rows) =>
        setNpcs(
          rows.slice(0, 12).map((n, i) => ({
            ...n,
            x: 760 + (i % 4) * 180,
            y: 510 + Math.floor(i / 4) * 230,
          })),
        ),
      )
      .catch(() => setNpcs([]));
    void getMyHome().then(setHome).catch(() => {});
  }, [player.location_id]);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    const update = () => setViewport({ w: node.clientWidth, h: node.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, [mode]);

  const camera = useMemo(() => {
    if (mode === "house") return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(WORLD.w - viewport.w, pos.x - viewport.w / 2)),
      y: Math.max(0, Math.min(WORLD.h - viewport.h, pos.y - viewport.h / 2)),
    };
  }, [mode, pos, viewport]);

  const houseCamera = useMemo(() => ({
    x: Math.max(0, Math.min(HOUSE.w - viewport.w, housePos.x - viewport.w / 2)),
    y: Math.max(0, Math.min(HOUSE.h - viewport.h, housePos.y - viewport.h / 2)),
  }), [housePos, viewport]);

  const move = (dx: number, dy: number) => {
    const speed = 42;
    const next = clampPoint({ x: pos.x + dx * speed, y: pos.y + dy * speed }, WORLD);
    if (insideCollision(next)) return;
    setPos(next);
    const found = npcs.find((n) => Math.hypot(n.x - next.x, n.y - next.y) < 105) ?? null;
    setNear(found);
  };

  const moveHouse = (dx: number, dy: number) => {
    setHousePos((current) => clampPoint({ x: current.x + dx * 42, y: current.y + dy * 42 }, HOUSE));
  };

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        setKeys((current) => ({ ...current, [key]: true }));
      }
    };
    const up = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      setKeys((current) => ({ ...current, [key]: false }));
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      const left = keys.a || keys.arrowleft;
      const right = keys.d || keys.arrowright;
      const up = keys.w || keys.arrowup;
      const down = keys.s || keys.arrowdown;
      if (left || right || up || down) {
        const dx = (right ? 1 : 0) - (left ? 1 : 0);
        const dy = (down ? 1 : 0) - (up ? 1 : 0);
        const length = Math.hypot(dx, dy) || 1;
        if (mode === "street") {
          const next = clampPoint({ x: pos.x + (dx / length) * 270 * delta, y: pos.y + (dy / length) * 270 * delta }, WORLD);
          if (!insideCollision(next)) setPos(next);
        } else {
          setHousePos((current) => clampPoint({ x: current.x + (dx / length) * 270 * delta, y: current.y + (dy / length) * 270 * delta }, HOUSE));
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [keys, mode, pos]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNpcs((current) =>
        current.map((npc) => {
          const angle = Math.random() * Math.PI * 2;
          const next = clampPoint({ x: npc.x + Math.cos(angle) * 30, y: npc.y + Math.sin(angle) * 30 }, WORLD);
          return insideCollision(next) ? npc : { ...npc, ...next };
        }),
      );
    }, 2400);
    return () => window.clearInterval(timer);
  }, []);

  async function talk(npc: CityNpc & Point) {
    try {
      const response = await talkToNpc(npc.id);
      setDialogue(`${response.npc}: "${response.reply}"`);
    } catch (error) {
      setDialogue(error instanceof Error ? error.message : "They are busy right now.");
    }
  }

  function enter(id: string) {
    if (id === "home") {
      setMode("house");
      setHousePos({ x: 760, y: 760 });
      setDialogue("You entered your compound. This is a playable interior — walk between rooms and move your furniture.");
      return;
    }
    const building = buildings.find((b) => b.id === id);
    setDialogue(`${building?.label ?? "Location"}: You are here. Interactions will happen inside this physical location.`);
  }

  function exitHouse() {
    setMode("street");
    setDialogue("You stepped back outside.");
    setPos({ x: 700, y: 610 });
  }

  function updateFurniturePosition(id: string, clientX: number, clientY: number) {
    const node = houseViewportRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = Math.max(40, Math.min(HOUSE.w - 40, clientX - rect.left + houseCamera.x));
    const y = Math.max(40, Math.min(HOUSE.h - 40, clientY - rect.top + houseCamera.y));
    setHome((current) => current ? {
      ...current,
      items: current.items.map((item) => item.id === id
        ? { ...item, x: (x / HOUSE.w) * 100, y: (y / HOUSE.h) * 100 }
        : item),
    } : current);
  }

  function furniturePointerDown(id: string, event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDraggingFurniture(id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  async function furniturePointerUp(id: string) {
    setDraggingFurniture(null);
    const item = home?.items.find((entry) => entry.id === id);
    if (item) await moveHomeItem(item.id, item.x, item.y, item.rotation).catch(() => {});
  }

  if (mode === "house") {
    return (
      <div ref={houseViewportRef} className="relative h-[620px] w-full overflow-hidden rounded-[2rem] border border-amber-200/20 bg-[#17120f] touch-none">
        <div className="absolute inset-0 bg-[#0d0b09]" />
        <div
          className="absolute left-0 top-0 transition-transform duration-75 ease-linear"
          style={{ width: HOUSE.w, height: HOUSE.h, transform: `translate3d(-${houseCamera.x}px,-${houseCamera.y}px,0)` }}
        >
          <div className="absolute inset-0 bg-[#9c785b]" style={{ backgroundImage: "linear-gradient(90deg,rgba(65,39,24,.16) 2px,transparent 2px),linear-gradient(rgba(65,39,24,.16) 2px,transparent 2px)", backgroundSize: "54px 54px" }} />
          <div className="absolute inset-[55px] rounded-[35px] border-[18px] border-[#533525] bg-[#a98566] shadow-[inset_0_0_0_8px_rgba(255,255,255,.06),0_30px_50px_rgba(0,0,0,.4)]" />
          <div className="absolute left-[90px] top-[90px] h-[310px] w-[610px] rounded-[24px] border-8 border-[#68432f] bg-[#7f5b43]">
            <div className="absolute inset-5 rounded-2xl border-2 border-white/5 bg-[#76513c]" />
            <div className="absolute left-8 top-8 text-xs font-black text-white/50">BEDROOM</div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[90px]">🛏️</div>
          </div>
          <div className="absolute left-[760px] top-[90px] h-[310px] w-[610px] rounded-[24px] border-8 border-[#68432f] bg-[#9a6848]">
            <div className="absolute inset-5 rounded-2xl border-2 border-white/5 bg-[#915f43]" />
            <div className="absolute left-8 top-8 text-xs font-black text-white/50">SITTING ROOM</div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[90px]">🛋️</div>
          </div>
          <div className="absolute left-[90px] top-[450px] h-[350px] w-[610px] rounded-[24px] border-8 border-[#68432f] bg-[#756046]">
            <div className="absolute left-8 top-8 text-xs font-black text-white/50">KITCHEN</div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[80px]">🍳</div>
          </div>
          <div className="absolute left-[760px] top-[450px] h-[350px] w-[610px] rounded-[24px] border-8 border-[#68432f] bg-[#85867d]">
            <div className="absolute left-8 top-8 text-xs font-black text-white/50">BATHROOM</div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[80px]">🚿</div>
          </div>
          {home?.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onPointerDown={(event) => furniturePointerDown(item.id, event)}
              onPointerMove={(event) => { if (draggingFurniture === item.id) updateFurniturePosition(item.id, event.clientX, event.clientY); }}
              onPointerUp={() => void furniturePointerUp(item.id)}
              className={`absolute z-30 rounded-xl border border-white/10 bg-black/20 p-2 text-3xl shadow-xl cursor-grab active:cursor-grabbing ${draggingFurniture === item.id ? "scale-110" : ""}`}
              style={{ left: `${item.x}%`, top: `${item.y}%`, transform: `translate(-50%,-50%) rotate(${item.rotation}deg)` }}
              title={item.name}
            >
              {item.name.toLowerCase().includes("bed") ? "🛏️" : item.name.toLowerCase().includes("tv") ? "📺" : item.name.toLowerCase().includes("fridge") ? "🧊" : item.name.toLowerCase().includes("sofa") ? "🛋️" : item.name.toLowerCase().includes("table") ? "🪑" : item.name.toLowerCase().includes("fan") ? "🌀" : "📦"}
            </button>
          ))}
          <ThreeDCharacter x={housePos.x} y={housePos.y} name={`@${player.username}`} player scale={1.05} />
        </div>

        <div className="absolute left-4 top-4 z-50 flex gap-2">
          <button type="button" onClick={exitHouse} className="rounded-xl border border-white/10 bg-black/75 px-4 py-2 text-xs font-black text-white shadow-xl"><X size={14} className="mr-1 inline" /> Exit house</button>
          <button type="button" onClick={() => window.location.assign("/home")} className="rounded-xl bg-amber-300 px-4 py-2 text-xs font-black text-black shadow-xl"><DoorOpen size={14} className="mr-1 inline" /> Furnish</button>
        </div>
        <div className="absolute right-4 top-4 z-50 rounded-xl border border-white/10 bg-black/70 px-3 py-2 text-[10px] font-bold text-white/75">
          🏠 Drag furniture • WASD to walk
        </div>
        <div className="absolute bottom-4 left-4 z-50 max-w-[360px] rounded-2xl border border-white/10 bg-black/75 px-4 py-3 text-xs text-white/70 backdrop-blur-xl">
          Your home is a real playable space: bedroom, sitting room, kitchen and bathroom. Furniture bought in the Home shop can be placed anywhere.
        </div>
        <div className="absolute bottom-4 right-4 z-50 grid grid-cols-3 gap-1">
          <span /><button type="button" onClick={() => moveHouse(0, -1)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white">↑</button><span />
          <button type="button" onClick={() => moveHouse(-1, 0)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white">←</button>
          <button type="button" onClick={() => moveHouse(0, 1)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white">↓</button>
          <button type="button" onClick={() => moveHouse(1, 0)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white">→</button>
        </div>
      </div>
    );
  }

  return (
    <div ref={viewportRef} className="relative h-[620px] w-full overflow-hidden rounded-[2rem] border border-emerald-200/15 bg-[#3e633d] shadow-2xl touch-none">
      <div
        className="absolute left-0 top-0"
        style={{
          width: WORLD.w,
          height: WORLD.h,
          transform: `translate3d(-${camera.x}px,-${camera.y}px,0)`,
          background: "linear-gradient(#4d7449,#294a31)",
        }}
      >
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle,rgba(255,255,255,.12) 1px,transparent 1px)", backgroundSize: "42px 42px" }} />

        {roads.map((road, i) => (
          <div key={i} className="absolute rounded-[45px] bg-[#303334] shadow-[inset_0_0_0_5px_rgba(0,0,0,.18)]" style={{ left: road.x, top: road.y, width: road.w, height: road.h }}>
            <div className="absolute inset-x-0 top-1/2 border-t-4 border-dashed border-yellow-200/35" />
            <div className="absolute inset-0 border-y-[12px] border-white/5" />
          </div>
        ))}

        <div className="absolute left-[100px] top-[70px] text-[18px] font-black tracking-[.35em] text-white/25">OASIS CITY • LAGOS</div>
        <div className="absolute left-[1910px] top-[420px] rounded-full bg-sky-200/20 px-6 py-3 text-sm font-black text-white/45">LAGOS LAGOON</div>
        <div className="absolute left-[1860px] top-[500px] h-[500px] w-[620px] rounded-[50%] bg-[#4d9fb1]/45" />

        <Tree x={90} y={190} /><Tree x={730} y={90} palm /><Tree x={1320} y={70} /><Tree x={1940} y={150} palm />
        <Tree x={60} y={940} /><Tree x={760} y={1450} palm /><Tree x={1710} y={1360} /><Tree x={2320} y={1150} palm />
        <Tree x={1420} y={930} /><Tree x={860} y={720} />

        <div className="absolute left-[420px] top-[610px] z-10 rounded-2xl border border-white/10 bg-[#1e2c20]/70 px-5 py-3 text-xs font-black text-white/60 shadow-xl">MAMA NGOZI STREET</div>
        <div className="absolute left-[1570px] top-[890px] z-10 rounded-2xl border border-white/10 bg-[#1e2c20]/70 px-5 py-3 text-xs font-black text-white/60 shadow-xl">VICTORIA ISLAND ROAD</div>

        {buildings.map((building) => <Building key={building.id} building={building} onEnter={enter} />)}

        {npcs.map((npc) => (
          <button
            key={npc.id}
            type="button"
            onClick={() => void talk(npc)}
            className="absolute z-30"
            style={{ left: npc.x, top: npc.y }}
            aria-label={`Talk to ${npc.name}`}
          >
            <ThreeDCharacter x={0} y={0} name={npc.name} shirt="#2e6eaa" scale={.88} />
          </button>
        ))}

        <ThreeDCharacter x={pos.x} y={pos.y} name={`@${player.username}`} player scale={1.08} />

        <div className="absolute left-[2260px] top-[1450px] rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-xs text-white/65">
          <Car size={16} className="mr-2 inline" /> Traffic corridor
        </div>
      </div>

      <div className="absolute left-4 top-4 z-50 rounded-2xl border border-white/10 bg-black/75 px-4 py-3 backdrop-blur-xl shadow-xl">
        <p className="text-[10px] font-black uppercase tracking-[.22em] text-emerald-300">OASIS CITY • ONLINE LIFE SIM</p>
        <p className="mt-1 text-xs text-white/60">{locations.find((l) => l.id === player.location_id)?.name ?? "Lagos neighbourhood"} • {npcs.length + 1} people nearby</p>
      </div>

      <div className="absolute right-4 top-4 z-50 flex gap-2">
        <div className="rounded-full border border-white/10 bg-black/70 px-3 py-2 text-[10px] font-black text-white/75">🟢 ONLINE</div>
        <div className="rounded-full border border-white/10 bg-black/70 px-3 py-2 text-[10px] font-black text-white/75"><MapPin size={11} className="mr-1 inline" /> MAP</div>
      </div>

      {near && (
        <button type="button" onClick={() => void talk(near)} className="absolute bottom-24 right-4 z-50 rounded-2xl bg-amber-300 px-5 py-3 text-xs font-black text-black shadow-2xl">
          <MessageCircle size={15} className="mr-1 inline" /> Talk to {near.name}
        </button>
      )}

      {dialogue && (
        <div className="absolute bottom-4 left-4 right-[230px] z-50 rounded-2xl border border-white/10 bg-black/80 p-4 text-sm text-white/80 backdrop-blur-xl shadow-2xl">
          {dialogue}
        </div>
      )}

      <div className="absolute bottom-4 right-4 z-50 grid grid-cols-3 gap-1.5">
        <span />
        <button type="button" onClick={() => move(0, -1)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white shadow-xl">↑</button>
        <span />
        <button type="button" onClick={() => move(-1, 0)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white shadow-xl">←</button>
        <button type="button" onClick={() => move(0, 1)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white shadow-xl">↓</button>
        <button type="button" onClick={() => move(1, 0)} className="h-12 w-12 rounded-xl bg-black/75 text-lg text-white shadow-xl">→</button>
      </div>

      <div className="absolute bottom-4 left-4 z-50 hidden rounded-xl border border-white/10 bg-black/65 px-3 py-2 text-[10px] font-bold text-white/60 sm:block">
        WASD / arrows • walk freely • tap people/buildings
      </div>
    </div>
  );
}
