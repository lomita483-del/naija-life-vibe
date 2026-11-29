import { cityOfLocation } from "@/lib/city";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote, Building2, Bus, Compass, Crosshair, Home, Landmark, MapPin,
  Minus, Navigation, Plus, ShoppingBag, Sparkles, Utensils, Waves, X
} from "lucide-react";
import { getLocations, getMyPlayer, formatNaira, travelTo, watchOnlinePlayers, type Location, type Player } from "@/lib/game";
import { MICHAEL_ROADS } from "@/components/world/michaelCityLayout";

type Point = { x: number; y: number };

const iconMap: Record<string, typeof MapPin> = {
  landmark: Landmark,
  house: Home,
  "shopping-bag": ShoppingBag,
  "bus-front": Bus,
  waves: Waves,
  "music-2": Sparkles,
  hospital: Building2,
  shield: Landmark,
  bank: Landmark,
  Home,
  MapPin,
  Utensils,
};

const pinColors = [
  "bg-emerald-500", "bg-violet-500", "bg-amber-500", "bg-orange-500",
  "bg-sky-500", "bg-rose-500", "bg-fuchsia-500",
];

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function regionOf(location: Location) {
  return String(location.region ?? location.zone ?? location.district ?? (String(location.city_id ?? "michael_city") === "michael_city" ? "Michael City" : "Michael City"));
}

function actionFor(location: Location) {
  const icon = String(location.icon ?? "").toLowerCase();
  if (icon.includes("house")) return { label: "Enter", route: "/home" };
  if (icon.includes("shopping") || icon.includes("shop")) return { label: "Shop", route: "/city" };
  return { label: "Visit", route: "/city" };
}

export function WorldMapFallback({ player, onPlayerChange }: { player: Player; onPlayerChange: (p: Player) => void }) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState<Location | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [moving, setMoving] = useState(false);
  const [displayPosition, setDisplayPosition] = useState<Point>({ x: 50, y: 50 });
  const [region, setRegion] = useState("All");
  const [online, setOnline] = useState(1);
  const [now, setNow] = useState(new Date());
  const [imageReady, setImageReady] = useState(true);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<{ mode: "pan" | "pinch"; startX: number; startY: number; startOffset: Point; startDistance: number; startScale: number; anchor?: Point }>({ mode: "pan", startX: 0, startY: 0, startOffset: { x: 0, y: 0 }, startDistance: 0, startScale: 1 });
  const pointers = useRef(new Map<number, Point>());
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    void getLocations().then((rows) => {
      setLocations(rows);
      setSelected(rows.find((l) => l.id === player.location_id) ?? rows[0] ?? null);
    }).catch(() => setLocations([]));
  }, [player.location_id]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return watchOnlinePlayers(player.id, setOnline);
  }, [player.id]);

  // The fallback renderer must follow the same active-city rule as the 3D scene.
  // Previously it always painted /map-base.webp (Michael City) and showed every city's pins.
  const currentLocation = locations.find((location) => String(location.id) === String(player.location_id)) ?? null;
  const cityId = cityOfLocation(currentLocation);
  const cityLocations = useMemo(
    () => locations.filter((location) => String(location.city_id ?? "michael_city") === cityId),
    [locations, cityId],
  );
  const regions = useMemo(() => {
    const values = Array.from(new Set(cityLocations.map(regionOf).filter(Boolean)));
    return ["All", ...values];
  }, [cityLocations]);

  const visibleLocations = useMemo(
    () => region === "All" ? cityLocations : cityLocations.filter((location) => regionOf(location) === region),
    [cityLocations, region],
  );

  const panTo = (location: Location | null) => {
    if (!location || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const targetX = rect.width / 2 - (Number(location.map_x) / 100) * rect.width * scale;
    const targetY = rect.height / 2 - (Number(location.map_y) / 100) * rect.height * scale;
    setOffset({ x: targetX, y: targetY });
  };

  useEffect(() => {
    if (currentLocation) {
      const next = { x: Number(currentLocation.map_x ?? 50), y: Number(currentLocation.map_y ?? 50) };
      if (!moving) setDisplayPosition(next);
    }
  }, [currentLocation?.id]);

  useEffect(() => {
    if (!moving || !selected) return;
    const from = { ...displayPosition };
    const to = { x: Number(selected.map_x ?? 50), y: Number(selected.map_y ?? 50) };
    const started = performance.now();
    const duration = 1200;
    const tick = (time: number) => {
      const t = clamp((time - started) / duration, 0, 1);
      const eased = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setDisplayPosition({ x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased });
      if (t < 1) animationRef.current = requestAnimationFrame(tick);
      else setMoving(false);
    };
    animationRef.current = requestAnimationFrame(tick);
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
  }, [moving]);

  const zoomAt = (nextScale: number) => setScale(clamp(nextScale, 0.8, 2.8));

  const selectRegion = (nextRegion: string) => {
    setRegion(nextRegion);
    const target = locations.find((location) => regionOf(location) === nextRegion);
    if (target) {
      setSelected(target);
      window.setTimeout(() => panTo(target), 0);
    }
  };

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size === 1) {
      gestureRef.current = { mode: "pan", startX: event.clientX, startY: event.clientY, startOffset: offset, startDistance: 0, startScale: scale };
    } else if (pointers.current.size === 2) {
      const points = Array.from(pointers.current.values());
      const first = points[0];
      const second = points[1];
      if (first && second) {
        const distance = Math.hypot(first.x - second.x, first.y - second.y);
        gestureRef.current = { mode: "pinch", startX: 0, startY: 0, startOffset: offset, startDistance: distance, startScale: scale };
      }
    }
  };

  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const points = Array.from(pointers.current.values());
      const first = points[0];
      const second = points[1];
      if (first && second) {
        const distance = Math.hypot(first.x - second.x, first.y - second.y);
        zoomAt(gestureRef.current.startScale * (distance / gestureRef.current.startDistance));
      }
      return;
    }
    if (gestureRef.current.mode === "pan") {
      setOffset({
        x: gestureRef.current.startOffset.x + event.clientX - gestureRef.current.startX,
        y: gestureRef.current.startOffset.y + event.clientY - gestureRef.current.startY,
      });
    }
  };

  const pointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) gestureRef.current.mode = "pan";
  };

  const travel = async () => {
    if (!selected || selected.id === player.location_id || moving || player.is_banned || player.is_frozen) return;
    setMoving(true);
    try {
      await travelTo(selected.id);
      const updated = await getMyPlayer();
      if (updated) onPlayerChange(updated);
      panTo(selected);
    } catch (error) {
      setMoving(false);
      window.alert(error instanceof Error ? error.message : "Travel failed.");
    }
  };

  const resetCompass = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setRegion("All");
    if (currentLocation) window.setTimeout(() => panTo(currentLocation), 0);
  };

  const mood = Number(player.happiness ?? player.mood ?? 92);
  const timeText = now.toLocaleTimeString("en-NG",{timeZone:"Africa/Lagos", hour: "numeric", minute: "2-digit" });

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#142817] text-white">
      <div
        ref={viewportRef}
        className="absolute inset-0 touch-none select-none overflow-hidden"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
        onWheel={(event) => { event.preventDefault(); zoomAt(scale * (event.deltaY > 0 ? .92 : 1.08)); }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: cityId === "michael_city" ? "linear-gradient(180deg,#2588b8 0%,#17658f 100%)" : imageReady ? "url('/map-base.webp')" : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            transform: `translate3d(${offset.x}px,${offset.y}px,0) scale(${scale})`,
            transformOrigin: "center center",
            transition: pointers.current.size ? "none" : "transform 180ms ease-out",
          }}
          onError={() => setImageReady(false)}
        >
          {!imageReady && cityId !== "michael_city" && <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_center,#3c633d,#101910)] text-center"><div><MapPin size={42} className="mx-auto text-emerald-300" /><p className="mt-3 font-black">Upload <span className="text-emerald-300">map-base.webp</span> to the public folder</p><p className="mt-1 text-xs text-white/45">The map viewer is ready; this is only a temporary fallback.</p></div></div>}
          {cityId === "michael_city" && <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Michael City road map">
            <defs><linearGradient id="michaelLand" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#a9cf80"/><stop offset="1" stopColor="#6eaa66"/></linearGradient></defs>
            <path d="M 12,4 L 88,3 L 96,10 L 99,25 L 98,45 L 100,61 L 96,83 L 87,96 L 62,99 L 35,97 L 12,91 L 3,77 L 2,57 L 4,37 L 5,17 Z" fill="url(#michaelLand)" stroke="#e7d4a0" strokeWidth="1.2"/>
            <path d="M 0,25 L 5,20 L 12,18 L 16,22 L 17,29 L 14,36 L 8,39 L 2,35 Z" fill="#85bb72" stroke="#e7d4a0" strokeWidth="1"/>
            {MICHAEL_ROADS.map(road => <polyline key={road.id} points={road.points.map(([x,y])=>`${x},${y}`).join(" ")} fill="none" stroke={road.kind==="highway"?"#4b5054":road.kind==="bridge"?"#b9a77d":"#555b5d"} strokeWidth={road.kind==="highway"?2.5:road.kind==="arterial"?1.7:road.kind==="bridge"?1.35:1.05} strokeLinecap="round" strokeLinejoin="round"/> )}
            {MICHAEL_ROADS.map(road => <polyline key={road.id+"-mark"} points={road.points.map(([x,y])=>`${x},${y}`).join(" ")} fill="none" stroke="#e9e4d3" strokeWidth={road.kind==="highway"?.35:road.kind==="arterial"?.28:.18} strokeDasharray="1.2 1.1" strokeLinecap="round"/> )}
            <circle cx="52" cy="51" r="6.4" fill="#78b36c" stroke="#51585a" strokeWidth="1.4"/><circle cx="52" cy="51" r="4.9" fill="none" stroke="#f1e9d5" strokeWidth=".5"/>
            <path d="M 18,29 L 7,28" stroke="#555b5d" strokeWidth="2.4"/><path d="M 18,29 L 7,28" stroke="#eee5d2" strokeWidth=".3" strokeDasharray="1 1"/>
          </svg>}
          <div className="absolute inset-0 bg-black/[.04]" />
          {visibleLocations.map((location, index) => {
            const Icon = iconMap[String(location.icon ?? "")] ?? MapPin;
            const active = location.id === player.location_id;
            const picked = selected?.id === location.id;
            return (
              <button
                key={location.id}
                type="button"
                onClick={(event) => { event.stopPropagation(); setSelected(location); panTo(location); }}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 text-center"
                style={{ left: `${Number(location.map_x ?? 50)}%`, top: `${Number(location.map_y ?? 50)}%` }}
              >
                <span className={`mx-auto grid h-11 w-11 place-items-center rounded-full border-2 border-white/80 text-white shadow-[0_5px_18px_rgba(0,0,0,.45)] transition-transform ${pinColors[index % pinColors.length]} ${picked ? "scale-125 ring-4 ring-white/30" : "hover:scale-110"}`}>
                  <Icon size={19} strokeWidth={2.5} />
                </span>
                <span className="mt-1 block max-w-32 whitespace-nowrap rounded-full bg-black/60 px-2 py-1 text-[10px] font-black text-white shadow-lg backdrop-blur-sm">{location.name}</span>
              </button>
            );
          })}

          <div
            className="absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-none"
            style={{ left: `${displayPosition.x}%`, top: `${displayPosition.y}%` }}
          >
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 rounded-full bg-black/75 px-2 py-1 text-[9px] font-black tracking-wider text-white">YOU</div>
            <div className="grid h-12 w-12 place-items-center">
              <Navigation size={42} fill="white" strokeWidth={2.5} className="rotate-0 text-sky-400 drop-shadow-[0_4px_8px_rgba(0,0,0,.65)]" />
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 p-3 sm:p-5">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/65 px-3 py-2 shadow-xl backdrop-blur-xl">
          <span className="text-lg">◷</span><span className="text-sm font-black">{timeText}</span><span className="mx-1 rounded-full bg-emerald-500/20 px-2 py-1 text-[9px] font-black tracking-wide text-emerald-200">{cityId === "michael_city" ? "MICHAEL CITY" : "MICHAEL CITY"}</span>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <span className="text-lg">😄</span><span className="text-sm font-black">{mood >= 80 ? "Very Happy" : mood >= 60 ? "Happy" : mood >= 40 ? "Okay" : "Low"}</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="rounded-full border border-white/15 bg-white/90 px-4 py-2 text-sm font-black text-black shadow-xl"><Banknote size={17} className="mr-1 inline text-emerald-700" />{formatNaira(player.balance)}</div>
          <div className="rounded-full border border-white/15 bg-black/70 px-3 py-2 text-sm font-black shadow-xl"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />Online: {online.toLocaleString()}</div>
        </div>
      </div>

      <div className="absolute left-1/2 top-[74px] z-40 flex max-w-[calc(100%-24px)] -translate-x-1/2 gap-2 overflow-x-auto pb-1 scrollbar-none">
        {regions.map((item) => (
          <button key={item} type="button" onClick={() => selectRegion(item)} className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-black shadow-lg backdrop-blur-xl ${region === item ? "border-emerald-300 bg-emerald-500 text-white" : "border-black/10 bg-white/90 text-black"}`}>
            {item}
          </button>
        ))}
      </div>

      {selected && (
        <div className="absolute bottom-0 left-0 right-0 z-50 rounded-t-[2rem] border-t border-white/15 bg-black/80 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-20px_50px_rgba(0,0,0,.35)] backdrop-blur-2xl sm:left-1/2 sm:right-5 sm:bottom-5 sm:max-w-md sm:-translate-x-1/2 sm:rounded-[2rem] sm:border">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-start gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-500 text-white"><MapPin size={21} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <h2 className="truncate text-base font-black">{selected.name}</h2>
                <button type="button" onClick={() => setSelected(null)} className="rounded-full p-1 text-white/50"><X size={18} /></button>
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/60">{selected.description || `Explore this part of ${cityId === "michael_city" ? "Michael City" : "Michael City"} and discover what is happening nearby.`}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void travel()} disabled={moving || selected.id === player.location_id || player.is_banned || player.is_frozen} className="rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-white disabled:opacity-40">
              {moving ? "Moving..." : selected.id === player.location_id ? "You are here" : "Travel"}
            </button>
            <button type="button" onClick={() => { const action = actionFor(selected); window.location.assign(action.route); }} className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-black">
              {actionFor(selected).label}
            </button>
          </div>
        </div>
      )}

      <div className="absolute bottom-5 right-4 z-50 flex flex-col gap-2 sm:right-6">
        <button type="button" onClick={resetCompass} className="grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-black/70 text-white shadow-xl backdrop-blur-xl" title="Compass"><Compass size={20} /></button>
        <div className="overflow-hidden rounded-full border border-white/20 bg-black/70 shadow-xl backdrop-blur-xl">
          <button type="button" onClick={() => zoomAt(scale + .2)} className="grid h-12 w-12 place-items-center text-white"><Plus size={21} /></button>
          <div className="mx-3 border-t border-white/15" />
          <button type="button" onClick={() => zoomAt(scale - .2)} className="grid h-12 w-12 place-items-center text-white"><Minus size={21} /></button>
        </div>
      </div>

      <div className="absolute bottom-5 left-4 z-40 hidden items-center gap-2 rounded-full border border-white/15 bg-black/65 px-3 py-2 text-[10px] font-bold text-white/70 backdrop-blur-xl sm:flex">
        <Crosshair size={13} /> Drag to pan · pinch or wheel to zoom
      </div>
    </div>
  );
}
