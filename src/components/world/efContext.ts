import { createContext, useContext } from "react";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
/** True inside the Eastfield copy of the city: the add-on pieces then look up the copied landmark ("eastfield-…") instead of the original ("michael-…"). */
export const EfContext = createContext(false);
export function useLm() {
  const ef = useContext(EfContext);
  return (slug: string) => getMichaelLandmark(ef ? slug.replace(/^michael-/, "eastfield-") : slug);
}
