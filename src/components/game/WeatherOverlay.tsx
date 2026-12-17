import { useEffect, useState } from "react";
import { cityWeather, type Weather } from "@/lib/cityWeather";

/** Light-touch weather: a haze tint for harmattan, falling streaks and a cool tint for rain. Does not block taps. */
export function WeatherOverlay() {
  const [w, setW] = useState<Weather>(() => cityWeather());
  useEffect(() => { const t = window.setInterval(() => setW(cityWeather()), 60000); return () => window.clearInterval(t); }, []);
  if (w.kind === "clear") return null;
  if (w.kind === "harmattan") return <div aria-hidden className="pointer-events-none fixed inset-0 z-[5]" style={{ background: "linear-gradient(180deg, rgba(214,184,140,.28), rgba(200,170,120,.16))", mixBlendMode: "multiply" }} />;
  return <>
    <style>{"@keyframes rainfall{from{background-position:0 0,0 0}to{background-position:-60px 600px,-30px 420px}}"}</style>
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[5]" style={{ background: "rgba(40,60,90,.14)" }} />
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[6] opacity-50" style={{ backgroundImage: "repeating-linear-gradient(105deg, rgba(220,235,255,.55) 0 1px, transparent 1px 22px), repeating-linear-gradient(105deg, rgba(220,235,255,.35) 0 1px, transparent 1px 37px)", backgroundSize: "120px 120px, 170px 170px", animation: "rainfall .7s linear infinite" }} />
  </>;
}
