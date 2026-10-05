import { FormEvent, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, UserRound } from "lucide-react";

import { createCharacter } from "@/lib/game";

const avatars = [
  "male-1",
  "male-2",
  "male-3",
  "female-1",
  "female-2",
  "female-3",
];

export function CharacterForm() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [gender, setGender] = useState("male");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [avatar, setAvatar] = useState("male-1");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      setError(
        "Username must be 3–20 letters, numbers or underscores."
      );
      return;
    }

    const name = displayName.trim();

    if (name.length < 2 || name.length > 30) {
      setError(
        "Display name must be 2–30 characters."
      );
      return;
    }

    if (!dateOfBirth) {
      setError("Choose your date of birth.");
      return;
    }

    setBusy(true);

    try {
      await createCharacter({
        username,
        displayName: name,
        gender,
        dateOfBirth,
        avatar,
      });

      await navigate({
        to: "/game",
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to create character."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070807] px-5 py-10 text-white">
      <div className="mx-auto max-w-3xl">

        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[.3em] text-amber-300">
            VIVA CITY • Character creation
          </p>

          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
            Meet your new life.
          </h1>

          <p className="mt-3 max-w-2xl text-white/50">
            Choose how the city will know you. Your starting
            package is ₦50,000 with full health, energy and
            hunger.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]"
        >
          <div className="rounded-3xl border border-white/10 bg-white/[.035] p-6">

            <div className="mb-6 flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-300/10 text-amber-300">
                <UserRound size={20} />
              </div>

              <div>
                <h2 className="font-bold">
                  Identity
                </h2>

                <p className="text-xs text-white/40">
                  These details define your player profile.
                </p>
              </div>
            </div>

            <div className="space-y-5">

              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-widest text-white/45">
                  Username
                </span>

                <input
                  className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                  placeholder="e.g. viva_player"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-widest text-white/45">
                  Display name
                </span>

                <input
                  className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50"
                  value={displayName}
                  onChange={(e) =>
                    setDisplayName(e.target.value)
                  }
                  placeholder="What others will see"
                />
              </label>

              <div>
                <span className="mb-2 block text-xs uppercase tracking-widest text-white/45">
                  Gender
                </span>

                <div className="grid grid-cols-2 gap-3">
                  {["male", "female"].map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() =>
                        setGender(item)
                      }
                      className={`rounded-2xl border p-3 text-sm font-semibold capitalize ${
                        gender === item
                          ? "border-amber-300/60 bg-amber-300/10 text-amber-200"
                          : "border-white/10 bg-white/[.03] text-white/60"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-widest text-white/45">
                  Date of birth
                </span>

                <input
                  className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-4 outline-none focus:border-amber-300/50"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) =>
                    setDateOfBirth(e.target.value)
                  }
                />
              </label>

            </div>
          </div>

          <div className="space-y-6">

            <div className="rounded-3xl border border-white/10 bg-white/[.035] p-6">
              <span className="mb-3 block text-xs uppercase tracking-widest text-white/45">
                Avatar
              </span>

              <div className="grid grid-cols-3 gap-3">
                {avatars.map((item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() =>
                      setAvatar(item)
                    }
                    className={`aspect-square rounded-2xl border text-xs font-bold ${
                      avatar === item
                        ? "border-amber-300/60 bg-amber-300/10 text-amber-200"
                        : "border-white/10 bg-white/[.03] text-white/45"
                    }`}
                  >
                    {item.replace("-", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-amber-300/15 bg-amber-300/[.04] p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                Starter package
              </p>

              <div className="mt-4 text-3xl font-black">
                ₦50,000
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-white/50">
                <span>Health 100</span>
                <span>Energy 100</span>
                <span>Hunger 100</span>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">
                {error}
              </div>
            )}

            <button
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-4 font-bold text-black disabled:opacity-50"
            >
              {busy
                ? "Creating your life..."
                : "Enter VIVA CITY"}

              <ChevronRight size={18} />
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
