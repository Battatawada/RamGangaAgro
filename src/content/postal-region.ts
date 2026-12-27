import ranges from "./pin-ranges.json";

// Sorted inclusive PIN ranges grouped by within-state, west zone, other.
// Local is restricted to the farm's own delivery PIN. No metro discount from Mamoni.
export function retailRegion(pin: string) {
  if (!/^[1-8]\d{5}$/.test(pin)) return null;
  if (pin === "325217") return 0;
  const value = Number(pin);
  const index = ranges.findIndex(group => group.some(([lo, hi]) => lo <= value && value <= hi));
  return index === -1 ? null : index + 1;
}
