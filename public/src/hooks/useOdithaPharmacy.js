import { createContext, useContext } from "react";

export const OdithaPharmacyContext = createContext(null);

export function useOdithaPharmacy() {
  const ctx = useContext(OdithaPharmacyContext);
  if (!ctx) {
    throw new Error(
      "useOdithaPharmacy must be used inside OdithaPharmacyProvider"
    );
  }
  return ctx;
}
