import { useEffect, useState } from "react";
import { EfContext } from "@/components/world/efContext";
import { playerPos } from "@/components/world/playerPos";
import { inEfCity } from "@/components/world/cityClone";
import { GovernmentExtras } from "@/components/world/GovernmentExtras";
import { UniversityExtras } from "@/components/world/UniversityExtras";
import { CourtExtras } from "@/components/world/CourtExtras";
import { PoliceExtras } from "@/components/world/PoliceExtras";
import { CasinoExtras } from "@/components/world/CasinoExtras";
import { RoundaboutExtras } from "@/components/world/RoundaboutExtras";
import { AirportExtras } from "@/components/world/AirportExtras";
import { PollingExtras } from "@/components/world/PollingExtras";
import { CivicComplexExtras } from "@/components/world/CivicComplexExtras";
import { MarketExtras } from "@/components/world/MarketExtras";
import { StadiumExtras } from "@/components/world/StadiumExtras";

/** The add-on pieces of the Eastfield copy of Oasis City (gates, lights, signs, fountains, planes…): the same components as the original, pointed at the copied landmarks and lifted to the mainland ground. Mounted only while the player is near the copy. */
export function EfAddons({ night, lite }: { night: number; lite: boolean }) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setNear(inEfCity(playerPos.x, playerPos.z, 500)), 800);
    return () => window.clearInterval(id);
  }, []);
  if (!near) return null;
  return (
    <EfContext.Provider value={true}>
      <group position={[0, .05, 0]}>
        <GovernmentExtras night={night} lite={lite} /><UniversityExtras night={night} lite={lite} /><CourtExtras night={night} lite={lite} />
        <PoliceExtras night={night} lite={lite} /><CasinoExtras night={night} lite={lite} /><RoundaboutExtras night={night} lite={lite} />
        <AirportExtras night={night} lite={lite} /><PollingExtras night={night} lite={lite} /><CivicComplexExtras night={night} lite={lite} />
        <MarketExtras night={night} lite={lite} /><StadiumExtras night={night} lite={lite} />
      </group>
    </EfContext.Provider>
  );
}
