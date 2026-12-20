import { rp } from "@/lib/civic";

export type BusRoute = { id: string; from_slug: string; to_slug: string; from_name: string; to_name: string; fare: number; minutes: number; enabled: boolean };
export type BusTicket = { id: string; ref: string; route_id: string; from_slug: string; to_slug: string; from_name: string; to_name: string; depart_at: string; seat: number; price: number; status: "booked" | "used" | "cancelled" };
export type BusOverview = { here: string | null; balance: number; admin: boolean; routes: BusRoute[]; departures: string[]; tickets: BusTicket[] };
type Msg = { ok: boolean; message: string; location_id?: string; minutes?: number };

export const busOverview = () => rp<BusOverview>("bus_overview");
export const busBook = (route: string, depart: string) => rp<Msg>("bus_book", { _route: route, _depart: depart });
export const busCancel = (ticket: string) => rp<Msg>("bus_cancel", { _ticket: ticket });
export const busRide = (ticket: string) => rp<Msg>("bus_ride", { _ticket: ticket });
export const busAdminRoute = (from: string, to: string, fare: number, minutes: number, enabled: boolean) =>
  rp<Msg>("bus_admin_route", { _from: from, _to: to, _fare: fare, _minutes: minutes, _enabled: enabled });
