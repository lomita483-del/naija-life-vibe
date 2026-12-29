import { rp } from "@/lib/civic";

export type AirFlight = { id: string; flight_no: string; dest_code: string; city: string; country: string; depart_at: string; gate: string; status: string; delay_min: number; price: number; capacity: number; seats_left: number; taken: string[] };
export type AirBooking = { id: string; ref: string; class: string; seat: string; price: number; status: string; flight_id: string; flight_no: string; dest_code: string; city: string; depart_at: string; gate: string; flight_status: string; delay_min: number; pass_code: string | null; bags: number };
export type AirMission = { code: string; title: string; descr: string; reward: number; xp: number; min_minutes: number; done: boolean };
export type AirOverview = {
  balance: number; on_shift: boolean; shift_started: string | null; manager: boolean; admin: boolean;
  career: { role: string; title: string; rank: number; points: number; salary: number; next_points: number | null } | null;
  destinations: { code: string; city: string; country: string; price: number; minutes: number }[];
  flights: AirFlight[]; bookings: AirBooking[]; missions: AirMission[];
  history: { claimed_at: string; title: string; reward: number; xp: number }[];
  shop: { code: string; shop: string; name: string; price: number; kind: string }[];
  careers: { role: string; title: string; salary: number }[];
};
type Msg = { ok: boolean; message: string };
let lastEnsure = 0;
/** Keeps the rolling flight schedule filled and statuses current (at most every 2 minutes per device), then loads the airport. */
export const airOverview = async () => {
  if (Date.now() - lastEnsure > 120000) { lastEnsure = Date.now(); try { await rp("air_ensure_schedule"); } catch { /* the board still loads */ } }
  return rp<AirOverview>("air_overview");
};
export const airBook = (flight: string, cls: string, seat: string) => rp<Msg>("air_book", { _flight: flight, _class: cls, _seat: seat });
export const airCancel = (b: string) => rp<Msg>("air_cancel", { _booking: b });
export const airReschedule = (b: string, f: string) => rp<Msg>("air_reschedule", { _booking: b, _new_flight: f });
export const airCheckIn = (b: string, bags: number) => rp<Msg>("air_check_in", { _booking: b, _bags: bags });
/** Boarding a flight to one of the two Oasis cities lands you there: tell the world so the player is moved. */
export const airBoard = async (b: string) => {
  const res = await rp<Msg>("air_board_flight", { _booking: b });
  const id = (res as { location_id?: string } | null)?.location_id;
  if (id && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("lagos-bus-arrived", { detail: { locationId: id } }));
  return res;
};
export const airShiftStart = () => rp<Msg>("air_shift_start");
export const airShiftEnd = () => rp<Msg>("air_shift_end");
export const airMission = (code: string) => rp<Msg>("air_mission_claim", { _code: code });
export const airShopBuy = (code: string) => rp<Msg>("air_shop_buy", { _code: code });
export const airApply = (role: string) => rp<unknown>("role_apply", { _role: role });
export const airQuit = () => rp<unknown>("role_quit");
export const airSalary = () => rp<unknown>("role_claim_salary");
export const airAdminDestination = (code: string, city: string, country: string, price: number, minutes: number, enabled: boolean) =>
  rp<Msg>("air_admin_destination", { _code: code, _city: city, _country: country, _price: price, _minutes: minutes, _enabled: enabled });
export const airAdminFlight = (dest: string, inMin: number, gate: string, price: number | null, capacity: number) =>
  rp<Msg>("air_admin_flight", { _dest: dest, _depart_in_min: inMin, _gate: gate, _price: price, _capacity: capacity });
export const airFlightStatus = (flight: string, status: string, delay: number, gate: string) => rp<Msg>("air_flight_status", { _flight: flight, _status: status, _delay: delay, _gate: gate });
export const AIR_STATUS: Record<string, { label: string; cls: string }> = {
  scheduled: { label: "On time", cls: "text-emerald-300" }, check_in: { label: "Check-in open", cls: "text-sky-300" }, boarding: { label: "Boarding", cls: "text-amber-300" },
  departed: { label: "Departed", cls: "text-white/50" }, delayed: { label: "Delayed", cls: "text-orange-300" }, cancelled: { label: "Cancelled", cls: "text-red-400" }, arrived: { label: "Arrived", cls: "text-white/50" },
};
export const AIR_CLASSES = [{ id: "economy", label: "Economy", mult: 1 }, { id: "business", label: "Business", mult: 2.2 }, { id: "first", label: "First", mult: 4 }];
