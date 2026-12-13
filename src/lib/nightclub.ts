import { rp } from "@/lib/civic";

export type NcType = { venue?: string; slug: string; name: string; blurb: string; price: number; valid_minutes: number; vip: boolean; enabled: boolean; sort: number };
export type NcTicket = { id: string; type: string; name: string; vip: boolean; expires_at: string };
export type NcBooking = { id: string; occasion: string; event_date: string; guests: number; type_slug: string; price: number; status: string; created_at: string; username?: string };
export type NcConfig = { enabled: boolean; open_hour: number; close_hour: number; always_open: boolean; vip_enabled: boolean; pool_enabled: boolean; lounge_enabled: boolean };
export type NcMenuItem = { slug: string; name: string; emoji: string; price: number; enabled: boolean };
export type NcTable = { id: string; name: string; seats: number; price: number; reserved: boolean; mine: boolean; by?: string | null; until?: string | null };
export type NcOverview = { config: NcConfig; open: boolean; types: NcType[]; ticket: NcTicket | null; lounge_vip: boolean; dj: boolean; menu: NcMenuItem[]; bookings: NcBooking[] };
export type NcAdminTable = { id: string; venue: string; name: string; seats: number; price: number; enabled: boolean };
export type NcAdmin = { config: NcConfig; types: NcType[]; tables: NcAdminTable[]; menu: NcMenuItem[]; stats: Record<string, number>; bookings: NcBooking[]; djs: { id: string; username: string }[] };

export const NC_SLUG = "michael-club-party";
export const NC_OCCASIONS: [string, string][] = [["birthday", "🎂 Birthday"], ["private_party", "🥂 Private party"], ["anniversary", "💍 Anniversary"], ["vip_event", "👑 VIP event"], ["group", "👥 Group booking"], ["special_event", "✨ Special event"]];

export const ncOverview = () => rp<NcOverview>("nc_overview", {});
export const ncBuy = (type: string) => rp("nc_buy_ticket", { _type: type });
export const ncBook = (occasion: string, date: string, guests: number, type: string) => rp<{ id: string; price: number }>("nc_book", { _occasion: occasion, _date: date, _guests: guests, _type: type });
export const ncElevator = (floor: number) => rp<{ floor: number; vip?: boolean }>("nc_elevator", { _floor: floor });
export const ncAdminOverview = () => rp<NcAdmin>("nc_admin_overview", {});
export const ncTables = (venue: string) => rp<NcTable[]>("nc_tables_status", { _venue: venue });
export const ncReserve = (id: string) => rp("nc_reserve_table", { _table: id });
export const ncOrder = (item: string) => rp<{ name: string; emoji: string; price: number }>("nc_order", { _item: item });
