import { canonicalGovernorate, isSameGovernorate } from '@za/shared';

export interface ShippingZoneProps {
  id: string;
  storeId: string;
  name: string;
  governorates: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Flat, admin-configured regions (docs/product/11-SHIPPING.md) — no geocoding. */
export class ShippingZone {
  private constructor(private readonly props: ShippingZoneProps) {}

  static reconstitute(props: ShippingZoneProps): ShippingZone {
    return new ShippingZone(props);
  }

  /**
   * A zone's governorates as saved: each of Iraq's 18 under the checkout's
   * name ("دهوك" and "Duhok" become "Dohuk"), anything else trimmed, blanks
   * and repeats dropped.
   */
  static normalizeGovernorates(names: readonly string[]): string[] {
    const normalized: string[] = [];
    for (const raw of names) {
      const name = canonicalGovernorate(raw) ?? raw.trim();
      if (name && !normalized.includes(name)) normalized.push(name);
    }
    return normalized;
  }

  get id(): string {
    return this.props.id;
  }

  get storeId(): string {
    return this.props.storeId;
  }

  get name(): string {
    return this.props.name;
  }

  get governorates(): string[] {
    return [...this.props.governorates];
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  /**
   * Whether this active zone delivers to the governorate, however either side
   * spells it ("Duhok" in the zone still covers the checkout's "Dohuk").
   */
  matches(governorate: string): boolean {
    return (
      this.props.isActive &&
      this.props.governorates.some((name) =>
        isSameGovernorate(name, governorate),
      )
    );
  }

  toProps(): ShippingZoneProps {
    return { ...this.props, governorates: [...this.props.governorates] };
  }
}
