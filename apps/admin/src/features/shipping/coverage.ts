import { IRAQ_GOVERNORATE_NAMES, canonicalGovernorate } from '@za/shared';
import type { ShippingMethod, ShippingRate, ShippingZone } from './types';

/**
 * The method a fee typed in the zone form goes on. Same rule as the API's
 * ZoneDeliveryFeeService: the first active method in the API's order (by
 * name), else the first one (the API switches it back on).
 */
export function mainMethod(
  methods: readonly ShippingMethod[],
): ShippingMethod | null {
  return methods.find((method) => method.isActive) ?? methods[0] ?? null;
}

/** The zone's rate on the main method, active or not: what the zone form shows and saves. */
export function zoneFeeRate(
  zone: ShippingZone,
  methods: readonly ShippingMethod[],
  rates: readonly ShippingRate[],
): ShippingRate | null {
  const method = mainMethod(methods);
  if (!method) return null;
  return (
    rates.find(
      (rate) => rate.zoneId === zone.id && rate.methodId === method.id,
    ) ?? null
  );
}

/**
 * The rate a shopper in this zone is charged, as the checkout finds it: the
 * first active method, in the API's order, with an active rate for the zone.
 * Null when the zone can't take orders (it is off, or nothing prices it).
 */
export function checkoutRate(
  zone: ShippingZone,
  methods: readonly ShippingMethod[],
  rates: readonly ShippingRate[],
): ShippingRate | null {
  if (!zone.isActive) return null;
  for (const method of methods) {
    if (!method.isActive) continue;
    const rate = rates.find(
      (candidate) =>
        candidate.zoneId === zone.id &&
        candidate.methodId === method.id &&
        candidate.isActive,
    );
    if (rate) return rate;
  }
  return null;
}

/** The checkout's governorates no active, priced zone covers: shoppers there can't place an order. */
export function uncoveredGovernorates(
  zones: readonly ShippingZone[],
  methods: readonly ShippingMethod[],
  rates: readonly ShippingRate[],
): string[] {
  const covered = new Set<string>();
  for (const zone of zones) {
    if (!checkoutRate(zone, methods, rates)) continue;
    for (const name of zone.governorates)
      covered.add(canonicalGovernorate(name) ?? name.trim());
  }
  return IRAQ_GOVERNORATE_NAMES.filter((name) => !covered.has(name));
}

/**
 * A saved zone's governorates as the checkout names them (an older zone may
 * say "Duhok" or "دهوك"), plus any name that is no governorate at all.
 */
export function splitZoneGovernorates(names: readonly string[]): {
  known: string[];
  unknown: string[];
} {
  const known: string[] = [];
  const unknown: string[] = [];
  for (const name of names) {
    const canonical = canonicalGovernorate(name);
    if (canonical) {
      if (!known.includes(canonical)) known.push(canonical);
    } else if (name.trim()) {
      unknown.push(name.trim());
    }
  }
  return { known, unknown };
}
