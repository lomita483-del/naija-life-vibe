import type { Location } from "@/lib/game";
import type { ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { Children, Fragment, Suspense, cloneElement, isValidElement, useEffect, useMemo, type ReactElement, type ReactNode } from "react";
import { loadFurn, selectFurn, setBuilding, useEditor } from "@/lib/cityEditor";
import { GlbModel } from "@/components/world/GlbModel";
import { GLB_INTERIORS } from "@/components/world/glbBlocks";
import { getMichaelLandmark, type MichaelModel } from "@/components/world/michaelCityLayout";
import { RoomDressing, TexturedFloor, skinFor } from "@/components/game/RoomDressing";
import { GOV_SLUG, GOV_SPOTS, GOV_STAFF, GOV_START, GOV_BOUNDS, GovernmentHouseScene, govBlocked, type GovAction } from "@/components/game/GovernmentHouse";
import { isLiteGraphics } from "@/lib/graphics";
import { courtZoneOk } from "@/lib/court";
import { isUniPartSlug, uniPlan, uniStart, UniInteriorRoom } from "@/components/game/universityInteriors";

const uniOf = (location: Location) => { const slug = String(location.slug ?? ""); return isUniPartSlug(slug) ? uniPlan(slug) : null; };

/**
 * OASIS CITY public interiors. One purpose-built floor plan per building model, with partition walls that block
 * walking (doors are gaps), staff NPCs, and interaction points. All coordinates are room-local: x in [-12.5,12.5],
 * z in [-9,9], the street door is at z=+8.65.
 */
type Rect = [number, number, number, number]; // cx, cz, half width, half depth
export type InteriorSpot = { x: number; z: number; icon: string; label: string; line: string; uni?: "admissions" | "matric" | "lectures" | "sub"; auction?: "reception" | "buy" | "rent_estate" | "rent_res" | "dues"; gov?: GovAction; lv?: 0 | 1; dept?: string; court?: string; hosp?: string; home?: string; tp?: [number, number]; pd?: string; casino?: string; cl?: number; vipOnly?: boolean; air?: string; al?: number; poll?: string; hall?: string; sit?: number; mk?: string; bus?: string };
export type InteriorStaff = { name: string; x: number; z: number; gender: "male" | "female"; shirt: string; lv?: 0 | 1 };
type Zone = { x: number; z: number; text: string };
type Layout = { glb?: { url: string; fit: number; rects: Rect[]; w: number; d: number }; start?: [number, number]; floor: string; wall: string; props: ReactNode; blocks: Rect[]; spots: InteriorSpot[]; staff: InteriorStaff[]; zones: Zone[] };

function Prop({ position, size, color, rotation = 0, glow }: { position: [number, number, number]; size: [number, number, number]; color: string; rotation?: number; glow?: string }) {
  return <mesh position={position} rotation={[0, rotation, 0]} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.72} {...(glow ? { emissive: glow, emissiveIntensity: .9 } : {})} /></mesh>;
}
const Seat = ({ x, z, color = "#315a55", r = 0 }: { x: number; z: number; color?: string; r?: number }) =>
  <group position={[x, 0, z]} rotation={[0, r, 0]}><Prop position={[0, .5, 0]} size={[1.1, .2, .95]} color={color} /><Prop position={[0, .95, -.4]} size={[1.1, .8, .18]} color={color} /><Prop position={[0, .22, 0]} size={[.15, .44, .15]} color="#2d3434" /></group>;
const Counter = ({ x, z, w = 3, d = 1.1, color = "#87603d" }: { x: number; z: number; w?: number; d?: number; color?: string }) =>
  <group><Prop position={[x, .6, z]} size={[w, 1.2, d]} color={color} /><Prop position={[x, 1.24, z]} size={[w + .2, .08, d + .2]} color="#d9c29a" /></group>;
const Shelf = ({ x, z, w = 2.2, color = "#a06d45", r = 0, stock = "#d95b43" }: { x: number; z: number; w?: number; color?: string; r?: number; stock?: string }) =>
  <group position={[x, 0, z]} rotation={[0, r, 0]}><Prop position={[0, 1.2, 0]} size={[w, 2.4, .5]} color={color} />{[.5, 1.1, 1.7].map(y => <Prop key={y} position={[0, y + .08, .2]} size={[w - .1, .35, .16]} color={y === 1.1 ? "#e5b343" : stock} />)}</group>;
const Screen = ({ x, y = 2.9, z, w = 5, color = "#153e54", ry = 0 }: { x: number; y?: number; z: number; w?: number; color?: string; ry?: number }) =>
  <group position={[x, y, z]} rotation={[0, ry, 0]}><Prop position={[0, 0, 0]} size={[w, w * .44, .2]} color="#1c2428" /><Prop position={[0, 0, .12]} size={[w - .3, w * .44 - .3, .06]} color={color} glow={color} /></group>;
const Wall = ({ x, z, w, d, h = 3, color = "#d4d8d2", glass = false }: { x: number; z: number; w: number; d: number; h?: number; color?: string; glass?: boolean }) =>
  <mesh position={[x, h / 2, z]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={glass ? "#8fc3d0" : color} roughness={.7} transparent={glass} opacity={glass ? .45 : 1} /></mesh>;
const Bed = ({ x, z, color = "#e8ecea", r = 0 }: { x: number; z: number; color?: string; r?: number }) =>
  <group position={[x, 0, z]} rotation={[0, r, 0]}><Prop position={[0, .4, 0]} size={[1.5, .4, 3]} color="#6a7a80" /><Prop position={[0, .7, .1]} size={[1.4, .25, 2.7]} color={color} /><Prop position={[0, .85, -1.1]} size={[1, .15, .6]} color="#fff" /></group>;
const Table = ({ x, z, c = "#8a6549", r = .9 }: { x: number; z: number; c?: string; r?: number }) =>
  <group position={[x, 0, z]}><Prop position={[0, .75, 0]} size={[r * 1.6, .1, r * 1.6]} color={c} /><Prop position={[0, .38, 0]} size={[.18, .76, .18]} color="#3b3b3b" /></group>;
const Label = ({ x, z, text, y = 3.4 }: Zone & { y?: number }) =>
  <Html position={[x, y, z]} center distanceFactor={14} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", background: "rgba(16,24,22,.78)", color: "#f2e7b8", font: "800 11px system-ui", padding: "2px 7px", borderRadius: 8, letterSpacing: ".04em" }}>{text}</div></Html>;

const cBlock = (x: number, z: number, w: number, d = 1.3): Rect => [x, z, w / 2 + .15, d / 2 + .1];
const sBlock = (x: number, z: number, w = 2.2): Rect => [x, z, w / 2 + .1, .4];
const wBlock = (x: number, z: number, w: number, d: number): Rect => [x, z, w / 2, d / 2];
const P = (name: string, x: number, z: number, gender: "male" | "female", shirt: string): InteriorStaff => ({ name, x, z, gender, shirt });
const S = (x: number, z: number, icon: string, label: string, line: string): InteriorSpot => ({ x, z, icon, label, line });

function shelves(xs: number[], z: number, stock?: string) { return xs.map(x => <Shelf key={x + "_" + z} x={x} z={z} {...(stock ? { stock } : {})} />); }

function layoutFor(model: MichaelModel | undefined, name: string): Layout {
  const base = { floor: "#b9b9a9", wall: "#d5d9d3" };
  switch (model) {
    case "airport": case "transit": case "train": {
      const tr = model === "train", ap = model === "airport";
      const desk = ap ? "Check-in desks" : tr ? "Ticket counters" : "Ticket counters";
      return { ...base, floor: "#c9ccc8",
        props: <>
          {[-8, -3, 2, 7].map(x => <Counter key={x} x={x} z={-6.5} w={3.6} color="#3f6b86" />)}<Screen x={0} z={-8.7} w={9} color="#1a5a73" />
          <Wall x={-6} z={-1} w={6} d={.3} h={2.2} glass /><Wall x={6} z={-1} w={6} d={.3} h={2.2} glass /><Prop position={[0, 1.2, -1]} size={[1, 2.4, .5]} color="#222" glow="#35d07f" />
          {[-8, -4, 4, 8].map(x => <Seat key={x} x={x} z={4} />)}{[-8, -4, 4, 8].map(x => <Seat key={"b" + x} x={x} z={6} />)}
          {tr && <><Prop position={[0, .06, 3]} size={[20, .1, 1.2]} color="#33383c" /><Prop position={[-9, .4, 1]} size={[3, .8, .6]} color="#9fa6a4" /></>}
          {ap && <Prop position={[8, .3, 0]} size={[3.4, .6, 2.2]} color="#33373b" />}
        </>,
        blocks: [...[-8, -3, 2, 7].map(x => cBlock(x, -6.5, 3.6)), wBlock(-6, -1, 6, .6), wBlock(6, -1, 6, .6)],
        spots: [model === "transit" ? { ...S(0, -4.8, "🚌", "Bus ticket counter", "Coaches run between the Transit Hub and the Oasis Mainland towns every 10 minutes. Book a seat, then board at the stand."), bus: "book" } : S(0, -4.8, "🎫", desk.split(" ")[0] === "Ticket" ? "Ticket counter" : "Check-in desk", "The agent says tickets are sold on your phone: open Phone → Travel to book a flight, intercity bus or train between Oasis City and Oasis City."), S(0, 1.2, "🛂", "Security gate", "Bags scanned, you're cleared to the departures area.")],
        staff: [P(ap ? "Check-in Agent" : "Ticket Agent", -3, -8, "female", "#2f5d86"), P("Security Officer", 0, 0, "male", "#2a3138")],
        zones: [{ x: 0, z: -7.4, text: desk }, { x: 0, z: 1.2, text: ap ? "Security" : "Platform access" }, { x: 0, z: 6.4, text: ap ? "Departures lounge" : "Waiting area" }] };
    }
    case "hospital":
      return { ...base, floor: "#dfe6e4", wall: "#eef2f0",
        props: <>
          <Counter x={0} z={-6.5} w={6} color="#e2ecec" /><Prop position={[0, 3.2, -8.8]} size={[3, .7, .2]} color="#2fa05a" glow="#2fa05a" />
          <Wall x={-6} z={-2} w={.3} d={7} /><Wall x={6} z={-2} w={.3} d={7} />
          <Wall x={-9.4} z={-5.6} w={5} d={.3} /><Wall x={-9.4} z={-.6} w={5} d={.3} />
          <Bed x={-10.2} z={-3.6} /><Bed x={-8} z={-3.6} /><Bed x={9} z={-3.6} /><Bed x={11} z={-3.6} />
          {[-4, -1, 2].map(x => <Seat key={x} x={x} z={3.5} color="#4b7f8c" />)}<Prop position={[0, 1, 0]} size={[1.6, 1, 1]} color="#f2f6f5" />
          <Counter x={9.4} z={5.5} w={4.6} color="#c8d9d8" />{shelves([8, 11], 7.6, "#7fb6d6")}
        </>,
        blocks: [cBlock(0, -6.5, 6), wBlock(-6, -2, .6, 7), wBlock(6, -2, .6, 7), wBlock(-9.4, -5.6, 5, .6), wBlock(-9.4, -.6, 5, .6), [0, 0, .9, .6], cBlock(9.4, 5.5, 4.6)],
        spots: [S(0, -4.8, "🏥", "Reception", "Registration is done. Please wait to be called to a consulting room."), S(-9.2, -2.8, "🩺", "Consulting room", "Doctor: rest, drink water and eat well. Come back if it gets worse."), S(9.9, -2.4, "🛏️", "Ward bed", "You lie down for a short rest in the ward."), S(9.4, 3.9, "💊", "Pharmacy hatch", "The pharmacist hands over your prescription at the hatch.")],
        staff: [P("Receptionist", 2.2, -8, "female", "#2fa05a"), P("Dr. Okafor", -9.2, -7, "male", "#f4f7f6"), P("Nurse Bisi", 9.8, -6, "female", "#52a8b8"), P("Pharmacist", 9.4, 8, "male", "#f4f7f6")],
        zones: [{ x: 0, z: -7.4, text: "Reception" }, { x: -9.4, z: -7.6, text: "Consulting rooms" }, { x: 10, z: -7, text: "Patient ward" }, { x: 0, z: 5.6, text: "Waiting area" }, { x: 9.4, z: 3.4, text: "Pharmacy" }] };
    case "pharmacy":
      return { ...base, floor: "#e3e9e6", wall: "#eef3f0",
        props: <>{shelves([-9, -5, -1, 3], -8, "#74b7d8")}<Shelf x={-6} z={-1} r={Math.PI / 2} stock="#6bbd8a" /><Shelf x={-6} z={3} r={Math.PI / 2} stock="#6bbd8a" /><Counter x={6} z={-4} w={7} color="#e0ece8" /><Prop position={[6, 3, -8.7]} size={[4, .8, .2]} color="#2fa05a" glow="#2fa05a" />{[2, 6, 10].map(x => <Seat key={x} x={x} z={4} color="#4b7f8c" />)}</>,
        blocks: [...[-9, -5, -1, 3].map(x => sBlock(x, -8)), [-6, -1, .4, 1.3], [-6, 3, .4, 1.3], cBlock(6, -4, 7)],
        spots: [S(6, -2.6, "💊", "Pharmacy counter", "The pharmacist checks your prescription and sells basic medicine, vitamins and first-aid items."), S(-4, -6.6, "🧴", "Product shelves", "Pain relief, vitamins, bandages and malaria tests are all on these shelves.")],
        staff: [P("Pharmacist", 6, -6, "female", "#f4f7f6")], zones: [{ x: 6, z: -4.8, text: "Dispensing" }, { x: -4, z: -8.7, text: "Medicines" }] };
    case "police_station":
      return { ...base, floor: "#b6bbbf", wall: "#c9d1d6",
        props: <>
          <Counter x={-3} z={-1.5} w={6} color="#31506a" /><Prop position={[-3, 2.6, 2.2]} size={[3, .8, .2]} color="#1c3f78" glow="#2a5db0" />
          <Wall x={0.5} z={-7} w={.3} d={4} /><Wall x={5.5} z={-7} w={.3} d={4} />
          {[8, 10.8].map(x => <group key={x}>{[-7.2, -6.2, -5.2, -4.2].map(z => <Prop key={z} position={[x, 1.5, z]} size={[.09, 3, .09]} color="#222" />)}<Prop position={[x, .55, -6.6]} size={[2.5, .35, 1.1]} color="#7a7f84" /></group>)}
          <Wall x={9.4} z={-3.2} w={5.4} d={.3} /><Wall x={12.3} z={-6} w={.3} d={5.6} />
          <Counter x={-9} z={-7} w={4} color="#31506a" /><Table x={-4} z={-7} c="#6a6f73" />
          <Shelf x={3} z={-8.6} w={2.8} color="#555d63" stock="#9aa3a8" />
          {[-8, -5].map(x => <Seat key={x} x={x} z={4.5} color="#2d4559" />)}
        </>,
        blocks: [cBlock(-3, -1.5, 6), wBlock(.5, -7, .6, 4), wBlock(5.5, -7, .6, 4), wBlock(9.4, -3.2, 5.4, .6), wBlock(12.3, -6, .6, 5.6), cBlock(-9, -7, 4), [3, -8.6, 1.5, .5]],
        spots: [S(-3, 0.4, "🚓", "Front desk", "Desk sergeant: report a crime, ask about a missing item or request a clearance form here."), S(9.4, -2.2, "⛓️", "Holding cells", "Two holding cells. A voice from inside shouts, \"I did not do it!\""), S(3, -4.6, "🔍", "Interview room", "A steel table, two chairs and a recorder. Interviews are conducted here."), S(3, -7.2, "🗄️", "Evidence locker", "The locker is sealed. Only the evidence officer has the key.")],
        staff: [P("Desk Sergeant", -3, -3, "male", "#1f3f73"), P("Inspector Musa", -9, -8.2, "male", "#1f3f73"), P("Evidence Officer", 3, -6, "female", "#1f3f73")],
        zones: [{ x: -3, z: -.2, text: "Reception & front desk" }, { x: 3, z: -9.2, text: "Interview · Evidence" }, { x: 10, z: -9, text: "Holding cells" }, { x: -9, z: -8.6, text: "Officers' office" }] };
    case "police_outpost":
      return { ...base, floor: "#b9bdc0", wall: "#c8d0d5",
        props: <><Counter x={0} z={-4} w={6} color="#31506a" /><Prop position={[-8, .55, -1]} size={[.15, 1.1, 6]} color="#e5b343" /><Prop position={[8, .55, -1]} size={[.15, 1.1, 6]} color="#e5b343" /><Wall x={-9} z={-7} w={5} d={.3} /><Table x={-10} z={-8} c="#6a6f73" /><Screen x={0} z={-8.7} w={4} color="#1c3f78" /><group position={[8, 0, 3]}><Prop position={[0, .6, 0]} size={[2, 1.2, 4]} color="#e6eaed" /><Prop position={[0, 1.3, 0]} size={[1.8, .1, 3.8]} color="#1f3f73" /></group></>,
        blocks: [cBlock(0, -4, 6), wBlock(-9, -7, 5, .6), [8, 3, 1.2, 2.1]],
        spots: [S(0, -2.6, "👮", "Officer's desk", "Duty officer: report minor incidents, ask for directions or register a lost item."), S(-5, 0, "🚧", "Checkpoint barrier", "A small checkpoint to log visitors before they go any further.")],
        staff: [P("Duty Officer", 0, -5.6, "male", "#1f3f73"), P("Patrol Officer", -5, 2, "female", "#1f3f73")], zones: [{ x: 0, z: -2.9, text: "Reception desk" }, { x: 8, z: 1, text: "Patrol vehicle" }, { x: -9, z: -8.6, text: "Admin office" }] };
    case "efcc":
      return { ...base, floor: "#aab1b5", wall: "#cfd5d8",
        props: <><Counter x={0} z={-1} w={7} color="#2d3a46" /><Wall x={-7} z={-5} w={.3} d={7} /><Wall x={7} z={-5} w={.3} d={7} /><Wall x={-9.7} z={-2.4} w={5} d={.3} glass /><Wall x={9.7} z={-2.4} w={5} d={.3} glass />{[-10, 10].map(x => <Table key={x} x={x} z={-5.5} c="#555d63" />)}<Wall x={0} z={-8.6} w={5} d={.4} color="#3a4650" /><Prop position={[0, 1.2, -8.1]} size={[4, 2.4, .12]} color="#556675" glow="#27415a" /><Prop position={[0, 1.2, 2.5]} size={[1, 2.4, .5]} color="#222" glow="#d6453a" />{[-4, 4].map(x => <Seat key={x} x={x} z={5.2} />)}</>,
        blocks: [cBlock(0, -1, 7), wBlock(-7, -5, .6, 7), wBlock(7, -5, .6, 7), wBlock(-9.7, -2.4, 5, .6), wBlock(9.7, -2.4, 5, .6), wBlock(0, -8.6, 5, .8), [0, 2.5, .6, .4]],
        spots: [S(0, .9, "🪪", "Reception", "Visitors must register and surrender their phones before reaching the investigation floor."), S(-9.8, -4.8, "🕵️", "Investigation office", "Case files, bank statements and a map covered in red string."), S(0, -6.6, "🔒", "Records vault", "The secure records vault. Access is by badge only.")],
        staff: [P("Reception Officer", 0, -2.8, "female", "#2d3a46"), P("Investigator Ade", -10, -7, "male", "#2d3a46"), P("Security Guard", 0, 3.6, "male", "#111")],
        zones: [{ x: 0, z: 0, text: "Reception & screening" }, { x: -10, z: -7.8, text: "Investigations" }, { x: 10, z: -7.8, text: "Interview rooms" }, { x: 0, z: -9, text: "Secure records" }] };
    case "court":
      return { ...base, floor: "#a58a6b", wall: "#d9d0c0",
        props: <><Prop position={[0, .6, -7]} size={[8, 1.2, 1.4]} color="#6c4a30" /><Prop position={[0, 1.6, -7.2]} size={[3, 1, .3]} color="#4a301e" /><Prop position={[-6, .5, -4.4]} size={[2, 1, 1.4]} color="#6c4a30" /><Prop position={[0, .45, -2]} size={[16, .9, .2]} color="#7a5a3e" />{[-5, -2, 2, 5].flatMap(x => [2, 4, 6].map(z => <Seat key={x + "_" + z} x={x} z={z} color="#6a533f" />))}<Wall x={-10} z={-6} w={.3} d={5} /><Wall x={-10} z={-8} w={5} d={.3} /><Screen x={0} y={4.4} z={-8.8} w={3} color="#463d34" /></>,
        blocks: [wBlock(0, -7, 8, 1.4), wBlock(-6, -4.4, 2, 1.4), wBlock(-6, -2, 4.4, .4), wBlock(6, -2, 4.4, .4), wBlock(-10, -6, .6, 5)],
        spots: [S(0, -5.4, "⚖️", "The bench", "All rise. The judge hears the case from the bench; witnesses speak from the box."), S(-6, -3, "🎤", "Witness box", "You take the oath and tell the court what you saw."), S(-10.8, -4.2, "📚", "Judge's chambers", "Law reports line the walls of the chambers.")],
        staff: [P("Judge", 0, -8.2, "male", "#1a1a1a"), P("Court Clerk", 3, -5.2, "female", "#32465a"), P("Bailiff", 7, 0, "male", "#2a3138")],
        zones: [{ x: 0, z: -8, text: "Courtroom" }, { x: -10, z: -8.5, text: "Chambers" }, { x: 0, z: 7.4, text: "Public gallery" }] };
    case "government": case "city_hall": case "license": case "employment": case "job_board": case "office": {
      const nm = name.toLowerCase(), lic = model === "license", jobs = model === "job_board" || model === "employment", hall = model === "city_hall" || model === "government";
      const title = lic ? "Licensing desks" : jobs ? "Application desks" : hall ? "Service counters" : "Reception";
      return { ...base, floor: hall ? "#c5beb0" : "#bdc3c5", wall: hall ? "#e0d9c6" : "#d6dcdc",
        props: <>
          {[-8, -3, 2, 7].map(x => <Counter key={x} x={x} z={-6} w={3.4} color={lic ? "#3f6a74" : jobs ? "#5a4a85" : "#7a6a4d"} />)}
          {jobs && <>{[-6, 0, 6].map(x => <Screen key={x} x={x} y={3.1} z={-8.7} w={4.2} color={x === 0 ? "#2d7f56" : "#3b4f8f"} />)}<Wall x={-10} z={0} w={.3} d={5} /><Wall x={10} z={0} w={.3} d={5} /></>}
          {lic && <><Wall x={9.5} z={1} w={4} d={.3} /><Wall x={11.5} z={3} w={.3} d={4} /><Prop position={[10, 1.4, 3]} size={[.8, 2.8, .6]} color="#222" glow="#4aa3d9" /></>}
          {hall && <><Prop position={[0, 1.6, 0]} size={[.8, 3.2, .8]} color="#c9a64b" /><Screen x={0} y={4.2} z={-8.8} w={3} color="#4a3a22" /></>}
          {[-8, -4, 0, 4, 8].map(x => <Seat key={x} x={x} z={3.6} color="#4b6a78" />)}{[-8, -4, 0, 4, 8].map(x => <Seat key={"b" + x} x={x} z={5.6} color="#4b6a78" />)}
        </>,
        blocks: [...[-8, -3, 2, 7].map(x => cBlock(x, -6, 3.4)), ...(jobs ? [wBlock(-10, 0, .6, 5), wBlock(10, 0, .6, 5)] : []), ...(lic ? [wBlock(9.5, 1, 4, .6), wBlock(11.5, 3, .6, 4)] : []), ...(hall ? [[0, 0, .6, .6] as Rect] : [])],
        spots: [S(-3, -4.4, "🗂️", title, lic ? "Apply or renew your driver's licence and ID card here. Bring your documents." : jobs ? "Browse openings and register for work. Open Phone → Jobs to take a position." : hall ? "Public services: licences (driver, business, hawker), permits, company registration and enquiries are handled at these counters." : "Reception logs you in and points you to the right office."),
          ...(lic ? [S(10.2, 4.4, "📸", "Photo booth", "Smile, the flash goes off. Your licence photo is taken.")] : jobs ? [S(0, -7.2, "📋", "Job boards", "Cashiers, drivers, guards, tech support and vendors are all hiring today.")] : [S(0, 1, "🏛️", nm.includes("hall") ? "City emblem" : "Notice board", "Public notices: city ordinances, tender announcements and community events.")])],
        staff: [P(lic ? "Licensing Officer" : jobs ? "Career Consultant" : "Clerk", -3, -8, "female", "#46657a"), P(jobs ? "Registration Clerk" : "Security Guard", 7, -8, "male", "#46657a")],
        zones: [{ x: 0, z: -7.2, text: title }, { x: 0, z: 7, text: "Waiting area" }, ...(lic ? [{ x: 10, z: 5.8, text: "Photo" }] : jobs ? [{ x: 0, z: -9, text: "Jobs on offer" }] : [])] };
    }
    case "campus":
      return { ...base, floor: "#b59a78", wall: "#d9d3c4",
        props: <><Prop position={[0, .12, -6.2]} size={[16, .24, 3]} color="#8a7458" /><Prop position={[0, .95, -7]} size={[2.4, .9, 1]} color="#6c4a30" /><Prop position={[-10.8, .55, -7.4]} size={[3.2, 1.1, 1]} color="#2f5d7c" /><Prop position={[-10.8, 2.2, -8.7]} size={[3.6, .8, .2]} color="#d9a441" glow="#d9a441" /><Prop position={[10.8, .12, -7]} size={[4, .24, 3]} color="#7c2f3f" /><Prop position={[9.6, 1.6, -8.4]} size={[.3, 3.2, .3]} color="#d9a441" /><Prop position={[12, 1.6, -8.4]} size={[.3, 3.2, .3]} color="#d9a441" /><Prop position={[10.8, 3.2, -8.4]} size={[2.7, .3, .3]} color="#d9a441" /><Prop position={[-10.8, .55, 8.1]} size={[3.2, 1.1, 1]} color="#8a4b2a" /><Screen x={0} y={3.6} z={-8.8} w={9} color="#1d4a60" />{[-8, -4, 0, 4, 8].flatMap(x => [-2, 1, 4].map(z => <group key={x + "_" + z}><Prop position={[x, .75, z]} size={[2.4, .12, .9]} color="#9a7048" /><Prop position={[x, .38, z + .05]} size={[2.2, .76, .12]} color="#6b4c32" /><Seat x={x} z={z + 1} r={Math.PI} color="#315a82" /></group>))}</>,
        blocks: [wBlock(0, -7, 2.4, 1), ...[-8, -4, 0, 4, 8].flatMap(x => [-2, 1, 4].map(z => wBlock(x, z, 2.5, 1.1)))],
        spots: [{ ...S(-10.4, -5.4, "🏛️", "Admissions & Administration Hub", "The registrar: \"Choose your major, pay your tuition and collect your semester requirements.\""), uni: "admissions" }, { ...S(10.4, -5.4, "🎓", "Matriculation Square", "Cap and gown ready. The Vice-Chancellor is about to begin the matriculation oath."), uni: "matric" }, { ...S(0, -5.2, "📚", "Lecture Hall & CBT Exam Center", "Prof. Eze: \"Today's lecture covers the syllabus. The CBT terminals open on Day 3 afternoon.\""), uni: "lectures" }, { ...S(-10.4, 6.2, "🍲", "Student Union Building & Campus Bukka", "Jollof rice, plantain and cold zobo. The SUB is buzzing with student gist."), uni: "sub" }, S(10.8, 7, "📘", "Notice board", "Exam timetable, hostel allocation list and the student union election poster.")],
        staff: [P("Prof. Eze", 2.4, -6.6, "male", "#6b4c32"), P("Student Amaka", -8, 6.4, "female", "#3b6fa5"), P("Student Tunde", 6, 6.4, "male", "#8a4b3a")],
        zones: [{ x: 0, z: -9, text: "Lecture Hall 1" }, { x: 8.5, z: 7.6, text: "Students' area" }] };
    case "cinema":
      return { ...base, floor: "#2f2a38", wall: "#3a3347",
        props: <><Counter x={-8} z={7.2} w={5} color="#8c3b4a" /><Prop position={[-8, 2, 8.8]} size={[4, 1, .2]} color="#d9a441" glow="#d9a441" /><Counter x={-2} z={7.2} w={3} color="#3e4a6a" /><Wall x={-5.2} z={3.6} w={.3} d={7} h={3.2} color="#3a3347" /><Screen x={4.5} y={3.3} z={-8.8} w={11} color="#102640" />{[-1, 2, 5, 8, 11].flatMap(x => [-5, -2.5, 0, 2.5].map(z => <Seat key={x + "_" + z} x={x + .2} z={z} color="#8a2b3a" r={Math.PI} />))}</>,
        blocks: [cBlock(-8, 7.2, 5), cBlock(-2, 7.2, 3), wBlock(-5.2, 2.6, .6, 5)],
        spots: [S(-8, 5.6, "🍿", "Concession counter", "Popcorn, zobo, chin-chin and a cold Fanta. The usual."), S(-2, 5.6, "🎟️", "Ticket counter", "One ticket for the next screening of the Nollywood premiere.")],
        staff: [P("Ticket Seller", -2, 8.4, "female", "#3e4a6a"), P("Snack Attendant", -8, 8.4, "male", "#8c3b4a"), P("Usher", -4.6, 1.2, "female", "#222")],
        zones: [{ x: -5, z: 4.4, text: "Lobby" }, { x: 4.5, z: -8.4, text: "Screening room 1" }] };
    case "casino":
      return { ...base, floor: "#4a2540", wall: "#3a1f33",
        props: <>{[-7, -2, 3, 8].map((x, i) => <group key={x}><Prop position={[x, .9, -3]} size={[3, .15, 2]} color="#0f6b3c" /><Prop position={[x, .45, -3]} size={[.6, .9, .6]} color="#3a2a1a" />{[-1, 1].map(s => <Seat key={s} x={x + s * 1.6} z={-3} color="#7a2433" r={s * -Math.PI / 2} />)}<Prop position={[x, 1.1, -3]} size={[.5, .08, .5]} color={i % 2 ? "#d9a441" : "#c0453a"} glow="#d9a441" /></group>)}{[-9, -7, -5, -3].map(x => <Prop key={x} position={[x, 1.1, -8]} size={[1.2, 2.2, .9]} color="#1b2a4a" glow="#7a4bff" />)}<Counter x={9} z={-8} w={5} color="#7a5a22" /><Prop position={[9, 1.9, -8.4]} size={[5, 1.4, .1]} color="#d9a441" /><Prop position={[-1, .05, 6]} size={[12, .1, 4]} color="#7a1f2f" />{[-4, 0, 4].map(x => <Seat key={x} x={x} z={6.4} color="#d9a441" />)}</>,
        blocks: [...[-7, -2, 3, 8].map(x => wBlock(x, -3, 3, 2)), ...[-9, -7, -5, -3].map(x => wBlock(x, -8, 1.3, 1)), cBlock(9, -8, 5)],
        spots: [S(3, -.9, "🃏", "Card table", "The dealer shuffles. Play-money tables only; house rules and local age limits apply."), S(-6, -6.6, "🎰", "Slot machines", "Lights flash and the reels spin. Just for fun, no real money."), S(9, -6.4, "💱", "Cashier cage", "Chips are exchanged at the cashier's cage.")],
        staff: [P("Dealer Kemi", 3, -4.8, "female", "#222"), P("Cashier", 9, -9, "male", "#7a5a22"), P("Floor Security", 0, 3.6, "male", "#111")],
        zones: [{ x: 0, z: -5.8, text: "Gaming floor" }, { x: -6, z: -9, text: "Slots" }, { x: 9, z: -9.3, text: "Cashier" }, { x: 0, z: 7.4, text: "VIP lounge" }] };
    case "lounge": case "bar": case "club": case "nightlife": {
      const lounge = model === "lounge";
      return { ...base, floor: lounge ? "#6a5648" : "#4a3a30", wall: lounge ? "#d8cbb8" : "#8a5a3a",
        props: <><Counter x={0} z={-6.5} w={11} color="#76492e" /><Prop position={[0, 2.2, -8.7]} size={[11, 2.4, .3]} color="#3b2618" />{[-4, -2, 0, 2, 4].map(x => <Prop key={x} position={[x, 2.5, -8.5]} size={[.3, .8, .2]} color={["#3a8a5a", "#d9a441", "#c0453a", "#4a7aa8", "#9a4ab0"][Math.abs(x) % 5]!} />)}{[-4, -2, 0, 2, 4].map(x => <Prop key={"s" + x} position={[x, .55, -5]} size={[.5, 1.1, .5]} color="#222" />)}{[[-8, 1], [-8, 5], [8, 1], [8, 5], [0, 3]].map(([x, z]) => <group key={x! + "_" + z!}><Table x={x!} z={z!} />{[-1.3, 1.3].map(s => <Seat key={s} x={x! + s} z={z!} r={s > 0 ? -Math.PI / 2 : Math.PI / 2} color={lounge ? "#6b4a7a" : "#3b5a55"} />)}</group>)}<Screen x={-10} y={3} z={-3} w={3.2} color="#183a57" ry={Math.PI / 2} />{lounge && <Wall x={0} z={8.6} w={14} d={.2} h={2.8} glass />}</>,
        blocks: [cBlock(0, -6.5, 11), ...[[-8, 1], [-8, 5], [8, 1], [8, 5], [0, 3]].map(([x, z]) => wBlock(x!, z!, 1.8, 1.8))],
        spots: [S(0, -4.2, "🍹", "Bar counter", lounge ? "A mocktail or a cold malt, the bartender recommends the chapman." : "Cold Star, a Malta or a chilled zobo? The bartender slides it over."), S(8, 3, "🪑", "Table", "You grab a seat and watch the match on the screen.")],
        staff: [P("Bartender Chidi", 0, -7.8, "male", "#3b2618"), P("Waitress Ngozi", 4, 2, "female", "#c0453a")],
        zones: [{ x: 0, z: -8.5, text: lounge ? "Lounge bar" : "Bar counter" }, { x: 0, z: 6.6, text: "Seating" }] };
    }
    case "market": case "food_stalls": case "black_market": case "retail": case "boutique": case "grocery": case "convenience": {
      const food = model === "food_stalls", boutique = model === "boutique", black = model === "black_market", groc = model === "grocery" || model === "convenience";
      return { ...base, floor: food ? "#b7a98c" : black ? "#44444a" : "#c8c1b0", wall: black ? "#3d3a46" : "#d8d2c2",
        props: <>
          {food ? <>{[-7, -2, 3, 8].map((x, i) => <group key={x}><Counter x={x} z={-6} w={3} color={["#d94b3d", "#e5b343", "#4d9a58", "#c07a3b"][i]!} /><Prop position={[x, 2.8, -6]} size={[3.6, .14, 2]} color={["#d94b3d", "#e5b343", "#4d9a58", "#c07a3b"][i]!} />{[-1, 1].map(s => <Prop key={s} position={[x + s * 1.6, 1.4, -6.9]} size={[.1, 2.8, .1]} color="#5e4a34" />)}</group>)}{[[-6, 1], [0, 1], [6, 1], [-3, 5], [3, 5]].map(([x, z]) => <group key={x! + "_" + z!}><Table x={x!} z={z!} c="#a98458" />{[-1.2, 1.2].map(s => <Seat key={s} x={x! + s} z={z!} color="#c07a3b" />)}</group>)}</>
          : boutique ? <>{[-9, -5, -1].map(x => <Prop key={x} position={[x, 1.4, -8.6]} size={[3, .08, .2]} color="#d9d2c0" />)}{[-9, -4].map(x => <group key={x}><Prop position={[x, .9, -3]} size={[3, .06, .06]} color="#bbb" /><Prop position={[x, .9, -3]} size={[.06, 1.8, .06]} color="#bbb" /></group>)}{[-1.5, 1.5, 4.5].map(x => <group key={x}><Prop position={[x, .9, -3.5]} size={[.5, 1.8, .4]} color={["#c0453a", "#2f5d86", "#d9a441"][Math.round(x / 3 + 1) % 3]!} /><Prop position={[x, 1.95, -3.5]} size={[.28, .3, .28]} color="#e6d3b8" /></group>)}<Wall x={9} z={-6} w={.3} d={4.5} /><Wall x={11} z={-3.7} w={4} d={.3} /><Prop position={[10, 1.4, -4.6]} size={[.12, 2.4, 1.4]} color="#9bc7d6" /><Counter x={-6} z={5.5} w={4} color="#7a4a5a" /></>
          : <>{shelves([-9, -5, -1, 3], black ? -8 : -3.4, black ? "#8a8a96" : "#d95b43")}{shelves([-9, -5, -1, 3], 0.2, black ? "#6b5a86" : "#e5b343")}{groc && <>{[-9, -4].map(x => <Prop key={x} position={[x, .9, -8.6]} size={[3.4, 1.8, .8]} color="#cfe3e8" glow="#9fd0e0" />)}</>}<Counter x={7} z={5.5} w={5} color={black ? "#4a3a58" : "#8c5837"} /></>}
        </>,
        blocks: food ? [...[-7, -2, 3, 8].map(x => cBlock(x, -6, 3, 1.4)), ...[[-6, 1], [0, 1], [6, 1], [-3, 5], [3, 5]].map(([x, z]) => wBlock(x!, z!, 1.8, 1.8))]
          : boutique ? [wBlock(-6.5, -3, 8, .5), wBlock(9, -6, .6, 4.5), wBlock(11, -3.7, 4, .6), cBlock(-6, 5.5, 4)]
          : [...[-9, -5, -1, 3].map(x => sBlock(x, black ? -8 : -3.4)), ...[-9, -5, -1, 3].map(x => sBlock(x, .2)), cBlock(7, 5.5, 5), ...(groc ? [wBlock(-9, -8.6, 3.4, .9), wBlock(-4, -8.6, 3.4, .9)] : [])],
        spots: [S(food ? 3 : boutique ? -6 : 7, food ? -4.4 : boutique ? 3.9 : 3.9, "🛒", food ? "Food stall" : boutique ? "Checkout" : "Checkout", food ? "Jollof, pounded yam with egusi, suya and puff-puff are all on the menu today." : boutique ? "The attendant folds your purchase and offers a matching accessory." : black ? "Whispered prices, no receipts. Keep it discreet." : "The cashier scans your items and asks if you have change."),
          ...(boutique ? [S(10, -2.2, "🪞", "Fitting room", "You try the outfit on and check the mirror.")] : [S(-5, 1.6, "🧺", food ? "Seating" : "Shelves", food ? "You grab a stool, eat and chat with the table next to you." : "You browse the shelves for what you need.")])],
        staff: [P(food ? "Mama Put" : boutique ? "Stylist Zainab" : black ? "Shady Trader" : "Cashier", food ? 3 : boutique ? -6 : 7, food ? -7.6 : boutique ? 7 : 7, food || boutique ? "female" : "male", food ? "#d94b3d" : "#4d6a8a"), ...(food ? [P("Suya Vendor", -7, -7.6, "male", "#c07a3b")] : [])],
        zones: [{ x: 0, z: food ? -8 : -5.2, text: food ? "Kitchens" : boutique ? "Fashion racks" : "Aisles" }, { x: 7, z: 7, text: boutique ? "" : "Checkout" }].filter(z => z.text) };
    }
    case "dealership":
      return { ...base, floor: "#d2d4d4", wall: "#e6e8e8",
        props: <>{[[-6, -3, "#4d7e9c"], [0, -3, "#a94e45"], [6, -3, "#2d3a46"]].map(([x, z, c]) => <group key={x as number}><Prop position={[x as number, .2, z as number]} size={[4.6, .4, 2.6]} color="#eeeeee" /><Prop position={[x as number, .75, z as number]} size={[3.6, .7, 1.7]} color={c as string} /><Prop position={[x as number, 1.3, z as number]} size={[1.9, .5, 1.5]} color="#9fc3d1" /></group>)}<Counter x={-7} z={6} w={4.5} color="#4a5a6a" /><Screen x={0} z={-8.8} w={6} color="#1a4a63" /><Wall x={9} z={3} w={4} d={.3} glass /><Table x={10} z={5.5} c="#4a5a6a" /></>,
        blocks: [...[-6, 0, 6].map(x => wBlock(x, -3, 4.8, 2.8)), cBlock(-7, 6, 4.5)],
        spots: [S(0, -.8, "🚗", "Showroom cars", "Three models gleam under the lights. The salesman quotes a price and a financing plan."), S(-7, 4.4, "📑", "Sales desk", "Documents, financing forms and the key handover happen at this desk.")],
        staff: [P("Salesman Jide", -3, 2, "male", "#2d3a46"), P("Sales Manager", -7, 7.8, "female", "#4a5a6a")], zones: [{ x: 0, z: -6, text: "Showroom" }, { x: -7, z: 7.4, text: "Sales office" }] };
    case "gas":
      return { ...base, floor: "#c9c9c1", wall: "#e8e3d6",
        props: <>{shelves([-9, -5, -1], -8, "#d95b43")}<Counter x={6} z={-5} w={5} color="#c63d35" /><Prop position={[-9, .9, 3]} size={[1.2, 1.8, 1.2]} color="#cfe3e8" glow="#9fd0e0" /><Prop position={[-9, .9, 5.5]} size={[1.2, 1.8, 1.2]} color="#cfe3e8" glow="#9fd0e0" /></>,
        blocks: [...[-9, -5, -1].map(x => sBlock(x, -8)), cBlock(6, -5, 5), [-9, 3, .7, .7], [-9, 5.5, .7, .7]],
        spots: [S(6, -3.4, "⛽", "Shop counter", "Pay for fuel, buy airtime, bread and cold water."), S(-9, 4.2, "🥤", "Drinks fridge", "The fridge hums. Cold drinks lined up neatly.")],
        staff: [P("Attendant", 6, -6.8, "male", "#c63d35")], zones: [{ x: 6, z: -6.2, text: "Pay point" }, { x: -5, z: -9, text: "Snacks" }] };
    case "seaport":
      return { ...base, floor: "#8b8f8e", wall: "#9aa4a6",
        props: <>{[-8, -3.5, 1, 5.5].map((x, i) => <Prop key={x} position={[x, 1.25, -5.8]} size={[3.8, 2.5, 2.4]} color={["#b65d45", "#416f8e", "#d9a441", "#3f7a4f"][i]!} />)}{[-8, -3.5, 1, 5.5].map((x, i) => <Prop key={"u" + x} position={[x, 3.7, -5.8]} size={[3.8, 2.4, 2.4]} color={["#416f8e", "#b65d45", "#3f7a4f", "#d9a441"][i]!} />)}<Counter x={-6} z={4} w={5} color="#46586a" /><Prop position={[-6, 1.7, 4.1]} size={[5, 1.2, .1]} color="#d9a441" /><Wall x={4} z={2} w={.3} d={4.5} h={2.6} /><Wall x={9} z={2} w={.3} d={4.5} h={2.6} /><Wall x={6.5} z={4.2} w={5.3} d={.3} h={2.6} /></>,
        blocks: [...[-8, -3.5, 1, 5.5].map(x => wBlock(x, -5.8, 4, 2.6)), cBlock(-6, 4, 5), wBlock(4, 2, .6, 4.5), wBlock(9, 2, .6, 4.5), wBlock(6.5, 4.2, 5.3, .6)],
        spots: [S(-6, 2.6, "🛃", "Customs desk", "Customs officer stamps the manifest. Containers are cleared for the dock."), S(0, -3.2, "📦", "Container stack", "Stacked cargo containers bound for Oasis City and beyond.")],
        staff: [P("Customs Officer", -6, 5.4, "male", "#46586a"), P("Dock Worker", 3, -2, "male", "#d28b37")], zones: [{ x: 0, z: -8, text: "Cargo yard" }, { x: -6, z: 2.6, text: "Customs" }] };
    case "gym":
      return { ...base, floor: "#3a3f45", wall: "#2f4f66", props: null, blocks: [], spots: [], staff: [P("Trainer Kola", -8, 3, "male", "#ff7a1a"), P("Front Desk", 8, 6, "female", "#2f4f66")], zones: [] };
    case "stadium":
      return { ...base, props: null, blocks: [], spots: [], staff: [P("Referee", 0, 2, "male", "#111"), P("Steward", 8, 6, "female", "#ff7a1a")], zones: [] };
    case "auction": {
      return { ...base, floor: "#8a6a3c", wall: "#e8dcc0",
        props: <>
          <Prop position={[0, .25, -7]} size={[9, .5, 3]} color="#5a2c1c" /><Prop position={[0, 1.2, -7.4]} size={[1.2, 1.4, .8]} color="#3a2010" /><Prop position={[0, 1.95, -7.4]} size={[.7, .5, .3]} color="#d9a441" glow="#d9a441" />
          <Screen x={0} z={-8.7} w={10} color="#6a4a12" />
          {[-8, -5, -2, 2, 5, 8].map(x => [-1, 1, 3].map(z => <Seat key={x + "_" + z} x={x} z={z} color="#7a2433" r={Math.PI} />))}
          <Prop position={[-9.5, 1.3, -4.4]} size={[3, 2.6, .3]} color="#f4ecd0" glow="#d9a441" /><Counter x={9} z={-5} w={4} color="#7a5a22" />
          <Counter x={-9.5} z={-4.2} w={3.4} color="#7a5a22" /><Counter x={-9.5} z={.4} w={3.4} color="#5a4a8a" /><Counter x={9} z={.4} w={3.4} color="#2f6f5a" /><Counter x={-5.5} z={5.6} w={3.4} color="#4a6a7a" />
        </>,
        blocks: [wBlock(0, -7, 9, 3), cBlock(9, -5, 4), cBlock(-9.5, -4.2, 3.4), cBlock(-9.5, .4, 3.4), cBlock(9, .4, 3.4), cBlock(-5.5, 5.6, 3.4)],
        spots: [
          { x: -5.5, z: 4.2, icon: "💁", label: "Receptionist", line: "", auction: "reception" },
          { x: -9.5, z: -2.7, icon: "🏛️", label: "Office 1 · Buy a building", line: "", auction: "buy" },
          { x: -9.5, z: 1.9, icon: "🏘️", label: "Office 2 · Rent in the Estate", line: "", auction: "rent_estate" },
          { x: 9, z: 1.9, icon: "🏠", label: "Office 3 · Rent in the Residential Area", line: "", auction: "rent_res" },
          { x: 9, z: -3.6, icon: "🧾", label: "Office 4 · Pay rent & dues", line: "", auction: "dues" },
        ],
        staff: [P("Auctioneer", 0, -5.2, "male", "#1b2a4a"), P("Receptionist", -5.5, 6.9, "female", "#4a6a7a"), P("Buy Office", -9.5, -5.6, "male", "#7a5a22"), P("Estate Rentals", -9.5, -.9, "female", "#5a4a8a"), P("Residential Rentals", 9, -.9, "male", "#2f6f5a"), P("Dues Clerk", 9, -6.3, "female", "#7a5a22")],
        zones: [{ x: -5.5, z: 7.4, text: "RECEPTION" }, { x: -9.5, z: -5.9, text: "OFFICE 1 · BUY A BUILDING" }, { x: -9.5, z: -1.3, text: "OFFICE 2 · ESTATE RENTALS" }, { x: 9, z: -1.3, text: "OFFICE 3 · RESIDENTIAL RENTALS" }, { x: 9, z: -6.9, text: "OFFICE 4 · PAY RENT & DUES" }] };
    }
    case "apartments": {
      const g = GLB_INTERIORS.houseEmpty, D = 16, k = D / g.size[2], W = g.size[0] * k;
      const rects: Rect[] = g.rects.map(([cx, cz, hw, hd]) => [(cx - .5) * W, (cz - .5) * D, hw * W, hd * D] as Rect);
      let start: [number, number] = [0, D / 2 - 1.5];
      outer: for (let z = D / 2 - 1; z > -D / 2; z -= .5) for (let x = 0; x < W / 2; x += .5) for (const sx of [x, -x]) if (!rects.some(([cx, cz, hw, hd]) => Math.abs(sx - cx) < hw + .5 && Math.abs(z - cz) < hd + .5)) { start = [sx, z]; break outer; }
      return { ...base, glb: { url: "/models/interiors/house_empty.glb", fit: D, rects, w: W, d: D }, start, props: null, blocks: rects, spots: [], staff: [], zones: [] };
    }
    default:
      return { ...base, props: <><Counter x={0} z={-5} w={6} /><Seat x={-6} z={2} /><Seat x={6} z={2} /><Screen x={0} z={-8.6} /></>, blocks: [cBlock(0, -5, 6)], spots: [S(0, -3.4, "💬", "Reception", "Welcome. How can we help you today?")], staff: [P("Receptionist", 0, -6.6, "female", "#4a6a7a")], zones: [] };
  }
}

const cache = new Map<string, Layout>();
function layoutOf(location: Location): Layout {
  const slug = String(location.slug ?? ""), hit = cache.get(slug);
  if (hit) return hit;
  const lm = getMichaelLandmark(slug);
  const out = layoutFor(slug.startsWith("unit-") ? "apartments" : lm?.model, String(location.name ?? ""));
  cache.set(slug, out);
  return out;
}

/** True when a room-local point sits inside furniture or a partition wall. */
export function michaelInteriorBlocked(location: Location, x: number, z: number, pad = .35): boolean {
  if (location.slug === GOV_SLUG) return govBlocked(x, z);
  const up = uniOf(location); if (up) return up.blocks.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw + pad && Math.abs(z - cz) < hd + pad) || (up.locks?.some(l => !courtZoneOk(l.zone) && Math.abs(x - l.x) < l.hx + pad && Math.abs(z - l.z) < l.hz + pad) ?? false);
  const { blocks } = layoutOf(location);
  return blocks.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw + pad && Math.abs(z - cz) < hd + pad);
}
export const michaelInteriorStart = (location: Location): [number, number] => location.slug === GOV_SLUG ? GOV_START : uniOf(location) ? uniStart(uniOf(location)!) : layoutOf(location).start ?? [1.2, 6.4];
/** Camera/walk limits [xMax, zMin, zMax] for a room. */
export const michaelInteriorBounds = (location: Location): [number, number, number] => { if (location.slug === GOV_SLUG) return GOV_BOUNDS; const up = uniOf(location); if (up) return [up.w / 2 - .4, -up.d / 2 + .4, up.d / 2 - .2]; const g = layoutOf(location).glb; return g ? [g.w / 2 - .4, -g.d / 2 + .4, g.d / 2 - .2] : [12.2, -8.6, 8.9]; };
export const michaelInteriorSpots = (location: Location): InteriorSpot[] => location.slug === GOV_SLUG ? GOV_SPOTS : uniOf(location)?.spots ?? layoutOf(location).spots;
export const michaelInteriorStaff = (location: Location): InteriorStaff[] => location.slug === GOV_SLUG ? GOV_STAFF : uniOf(location)?.staff ?? layoutOf(location).staff;

export function MichaelCityInteriorRoom({ location, onFloorClick, overview = false, level = 0, band = null }: { location: Location; onFloorClick: (x: number, z: number) => void; overview?: boolean; level?: 0 | 1; band?: [number, number] | null }) {
  if (location.slug === GOV_SLUG) return <GovernmentHouseScene level={level} overview={overview} lite={isLiteGraphics()} onFloorClick={onFloorClick} />;
  const up = uniOf(location);
  if (up) return <UniInteriorRoom plan={up} title={String(location.name ?? "")} overview={overview} onFloorClick={onFloorClick} band={band} />;
  const L = layoutOf(location);
  const floor = (e: ThreeEvent<MouseEvent>) => onFloorClick(e.point.x, e.point.z);
  const slug = String(location.slug ?? ""), isUnit = slug.startsWith("unit-");
  const skin = skinFor(isUnit ? "apartments" : getMichaelLandmark(slug)?.model);
  if (L.glb) return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .01, 0]} onClick={floor}><planeGeometry args={[L.glb.w, L.glb.d]} /><meshBasicMaterial transparent opacity={0} /></mesh>
    <Suspense fallback={null}><GlbModel url={L.glb.url} fit={{ z: L.glb.fit }} yStretch={.55} hideTop {...(overview ? { clipY: 1.7 } : {})} /></Suspense>
    <mesh position={[0, .02, L.glb.d / 2 - .3]}><boxGeometry args={[2.4, .05, .35]} /><meshStandardMaterial color="#d6b76e" /></mesh>
    <pointLight position={[0, 4, 0]} intensity={40} distance={20} />
  </>;
  return <>
    <TexturedFloor skin={skin} w={25} d={18} onClick={floor} />
    <Prop position={[0, overview ? .8 : 3, -9.2]} size={[25, overview ? 1.6 : 6, .5]} color={L.wall} /><Prop position={[-12.75, overview ? .8 : 3, 0]} size={[.5, overview ? 1.6 : 6, 18.4]} color={L.wall} /><Prop position={[12.75, overview ? .8 : 3, 0]} size={[.5, overview ? 1.6 : 6, 18.4]} color={L.wall} />
    {!overview && <mesh position={[0, 5.9, 0]}><boxGeometry args={[25, .2, 18]} /><meshStandardMaterial color="#eef0e8" side={1} /></mesh>}
    {!overview && [-6, 6].map(x => <mesh key={x} position={[x, 5.7, 0]}><boxGeometry args={[3, .1, 1]} /><meshStandardMaterial color="#f6e7b0" emissive="#f3d27a" emissiveIntensity={1.1} /></mesh>)}
    <RoomDressing skin={skin} title={isUnit ? "" : String(location.name ?? "")} overview={overview} />
    <EditableProps title={isUnit ? "" : String(location.name ?? "")} node={L.props} />
    {L.zones.map(z => <Label key={z.text} {...z} />)}
    {L.spots.map(s => <Html key={s.label} position={[s.x, 1.6, s.z]} center distanceFactor={14} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}><div style={{ fontSize: 20, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.6))" }}>{s.icon}</div></Html>)}
    <mesh position={[0, .02, 8.65]}><boxGeometry args={[2.4, .05, .35]} /><meshStandardMaterial color="#d6b76e" /></mesh>
  </>;
}

function flatEls(n: ReactNode, out: ReactElement[] = []): ReactElement[] { Children.forEach(n, c => { if (isValidElement(c)) { if (c.type === Fragment) flatEls((c.props as any).children, out); else out.push(c); } }); return out; }
/** Admin furniture editing for every hand-built interior: each placed piece (anything with x/z) can be selected, moved and rotated; saved per building. */
function EditableProps({ title, node }: { title: string; node: ReactNode }) {
  const ed = useEditor();
  useEffect(() => { if (!title) return; setBuilding(title); void loadFurn(title); return () => setBuilding(null); }, [title]);
  const items = useMemo(() => flatEls(node), [node]), ovs = title ? ed.furn[title] : undefined;
  return <>{items.map((el, i) => {
    const p = el.props as any, o = ovs?.["b" + i];
    if (!title || typeof p.x !== "number" || typeof p.z !== "number") return <Fragment key={i}>{el}</Fragment>;
    const x = o ? o.x : p.x, z = o ? o.z : p.z, rot = (o?.rot ?? 0) * Math.PI / 2, on = ed.admin && ed.furnMode;
    const pick = (e: ThreeEvent<MouseEvent>) => { if (!on) return; e.stopPropagation(); selectFurn({ building: title, idx: i, x, z, rot: o?.rot ?? 0, w: 1, d: 1 }); };
    return <group key={i} position={[x, 0, z]} rotation={[0, rot, 0]} {...(on ? { onClick: pick } : {})}><group position={[-x, 0, -z]}>{cloneElement(el as ReactElement<any>, { x, z })}</group>
      {on && ed.sel?.idx === i && ed.sel.building === title && <mesh position={[0, 3.2, 0]}><boxGeometry args={[.5, .5, .5]} /><meshBasicMaterial color="#fbbf24" /></mesh>}</group>;
  })}</>;
}
