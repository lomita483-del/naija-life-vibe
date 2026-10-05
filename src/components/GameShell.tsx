import {
  ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";

import {
  Banknote,
  Battery,
  BusFront,
  ChevronRight,
  House,
  Landmark,
  Hospital,
  Music2,
  ShoppingBag,
  Waves,
  CircleUserRound,
  HeartPulse,
  Home,
  LogOut,
  MapPinned,
  Package,
  ShieldCheck,
  Utensils,
} from "lucide-react";

import {
  getLocations,
  getMyPlayer,
  isAdmin,
  travelTo,
  formatNaira,
  type Location,
  type Player,
} from "@/lib/game";

import { supabase } from "@/integrations/supabase/client";

const iconMap: Record<string, typeof Home> = {
  landmark: Landmark,
  house: House,
  "shopping-bag": ShoppingBag,
  "bus-front": BusFront,
  waves: Waves,
  "music-2": Music2,
  hospital: Hospital,
  shield: ShieldCheck,
  bank: Landmark,
  Home,
  MapPinned,
  Banknote,
  Utensils,
  ShieldCheck,
};

export function GameShell({
  children,
}: {
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [player, setPlayer] =
    useState<Player | null>(null);

  const [locations, setLocations] =
    useState<Location[]>([]);

  const [admin, setAdmin] = useState(false);

  const [selected, setSelected] =
    useState<Location | null>(null);

  const [traveling, setTraveling] =
    useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [playerData, locationData, adminData] =
          await Promise.all([
            getMyPlayer(),
            getLocations(),
            isAdmin(),
          ]);

        setPlayer(playerData);
        setLocations(locationData);
        setAdmin(adminData);

        setSelected(
          locationData.find(
            (item) => item.id === playerData?.location_id
          ) ??
            locationData[0] ??
            null
        );
      } catch {
        await navigate({ to: "/login" });
      }
    }

    void load();
  }, [navigate]);

  useEffect(() => {
    if (!player) return;

    const channel = supabase
      .channel(`player-${player.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "players",
          filter: `id=eq.${player.id}`,
        },
        (payload) => {
          setPlayer(payload.new as Player);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [player?.id]);

  const current = useMemo(
    () =>
      locations.find(
        (item) => item.id === player?.location_id
      ),
    [locations, player?.location_id]
  );

  async function logout() {
    await supabase.auth.signOut();

    await navigate({
      to: "/login",
    });
  }

  async function travel() {
    if (
      !selected ||
      selected.id === player?.location_id
    ) {
      return;
    }

    setTraveling(true);

    try {
      const result = await travelTo(selected.id);

      const updated =
        Array.isArray(result)
          ? result[0]
          : result;

      if (updated) {
        setPlayer(updated as Player);
      }
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Travel failed."
      );
    } finally {
      setTraveling(false);
    }
  }

  const navigation = [
    {
      to: "/game",
      label: "Home",
      icon: Home,
    },
    {
      to: "/city",
      label: "City",
      icon: MapPinned,
    },
    {
      to: "/inventory",
      label: "Inventory",
      icon: Package,
    },
    {
      to: "/profile",
      label: "Profile",
      icon: CircleUserRound,
    },
  ];

  return (
    <div className="min-h-screen bg-[#070807] text-white">

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070807]/90 backdrop-blur-xl">

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">

          <Link
            to="/game"
            className="flex items-center gap-3"
          >
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-amber-300">
              OC
            </div>

            <div className="hidden sm:block">
              <div className="text-xs font-black tracking-[.25em]">
                OASIS CITY
              </div>

              <div className="text-[10px] uppercase tracking-[.18em] text-white/35">
                Oasis City Life
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">

            {player && (
              <div className="hidden items-center gap-2 rounded-2xl border border-white/10 bg-white/[.035] px-3 py-2 sm:flex">
                <div className="h-2 w-2 rounded-full bg-emerald-400" />

                <div className="text-xs">
                  <span className="font-semibold">
                    {player.display_name}
                  </span>

                  <span className="ml-2 text-white/35">
                    @{player.username}
                  </span>
                </div>
              </div>
            )}

            <button
              onClick={logout}
              title="Logout"
              className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-white/50 hover:text-white"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>

        {player && (
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2 px-4 pb-3 sm:grid-cols-4 sm:px-6">

            <Stat
              icon={Banknote}
              label="Balance"
              value={formatNaira(player.balance)}
              accent
            />

            <Stat
              icon={HeartPulse}
              label="Health"
              value={`${player.health}%`}
            />

            <Stat
              icon={Battery}
              label="Energy"
              value={`${player.energy}%`}
            />

            <Stat
              icon={Utensils}
              label="Hunger"
              value={`${player.hunger}%`}
            />
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:px-6">
        {children}
      </main>

      {(location.pathname === "/game" || location.pathname === "/city") && (
        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">

          <div className="mb-4 flex items-end justify-between">

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[.25em] text-amber-300">
                City map
              </p>

              <h2 className="mt-1 text-xl font-bold">
                Explore OASIS CITY
              </h2>
            </div>

            <span className="text-xs text-white/35">
              {locations.length} locations
            </span>
          </div>

          <div className="relative min-h-[480px] overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(135deg,#101310,#080908)]">

            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px)",
                backgroundSize: "52px 52px",
              }}
            />

            {locations.map((item) => {
              const Icon =
                iconMap[item.icon] ??
                MapPinned;

              const active =
                item.id === player?.location_id;

              const picked =
                item.id === selected?.id;

              return (
                <button
                  key={item.id}
                  onClick={() =>
                    setSelected(item)
                  }
                  style={{
                    left: `${item.map_x}%`,
                    top: `${item.map_y}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                    picked ? "z-20" : "z-10"
                  }`}
                >
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-2xl border shadow-2xl ${
                      active
                        ? "border-emerald-300/70 bg-emerald-300/15 text-emerald-200"
                        : picked
                          ? "border-amber-300/70 bg-amber-300/15 text-amber-200"
                          : "border-white/15 bg-black/70 text-white/60"
                    }`}
                  >
                    <Icon size={21} />
                  </span>

                  <span className="mt-2 block whitespace-nowrap text-[10px] font-semibold text-white/65">
                    {item.name}
                  </span>
                </button>
              );
            })}

            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/10 bg-black/70 p-4 backdrop-blur-xl sm:left-auto sm:w-[360px]">

              {selected && (
                <>
                  <div className="flex items-start justify-between gap-3">

                    <div>
                      <div className="text-sm font-bold">
                        {selected.name}
                      </div>

                      <p className="mt-1 text-xs leading-5 text-white/45">
                        {selected.description}
                      </p>
                    </div>

                    <ChevronRight
                      size={17}
                      className="text-white/30"
                    />
                  </div>

                  <button
                    onClick={travel}
                    disabled={
                      traveling ||
                      selected.id ===
                        player?.location_id
                    }
                    className="mt-3 w-full rounded-xl bg-amber-300 py-2.5 text-sm font-bold text-black disabled:opacity-40"
                  >
                    {selected.id ===
                    player?.location_id
                      ? "You are here"
                      : traveling
                        ? "Travelling..."
                        : "Travel here"}
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-[#080908]/95 backdrop-blur-xl">

        <div className="mx-auto flex max-w-xl items-center justify-around px-3 py-2">

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex min-w-20 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[11px] ${
                  location.pathname === item.to
                    ? "text-amber-300"
                    : "text-white/40"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}

          {admin && (
            <Link
              to="/admin"
              className={`flex min-w-20 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[11px] ${
                location.pathname === "/admin"
                  ? "text-amber-300"
                  : "text-white/40"
              }`}
            >
              <ShieldCheck size={18} />
              Admin
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  accent = false,
}: {
  icon: typeof Banknote;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[.03] px-3 py-2">

      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/35">
        <Icon size={12} />
        {label}
      </div>

      <div
        className={`mt-1 truncate text-xs font-bold sm:text-sm ${
          accent ? "text-amber-200" : "text-white"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
