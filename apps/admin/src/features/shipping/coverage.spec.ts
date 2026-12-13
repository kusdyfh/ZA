import { IRAQ_GOVERNORATE_NAMES } from '@za/shared';
import {
  checkoutRate,
  mainMethod,
  splitZoneGovernorates,
  uncoveredGovernorates,
  zoneFeeRate,
} from './coverage';
import type { ShippingMethod, ShippingRate, ShippingZone } from './types';

const at = '2026-12-13T09:00:00.000Z';

function zone(
  id: string,
  governorates: string[],
  isActive = true,
): ShippingZone {
  return { id, name: id, governorates, isActive, createdAt: at, updatedAt: at };
}
function method(id: string, isActive = true): ShippingMethod {
  return {
    id,
    name: id,
    minDays: 2,
    maxDays: 5,
    isActive,
    createdAt: at,
    updatedAt: at,
  };
}
function rate(
  zoneId: string,
  methodId: string,
  fee: number,
  isActive = true,
): ShippingRate {
  return {
    id: `${zoneId}-${methodId}`,
    zoneId,
    methodId,
    fee,
    freeShippingThreshold: null,
    isActive,
  };
}

const everyOtherGovernorate = IRAQ_GOVERNORATE_NAMES.filter(
  (name) => name !== 'Baghdad',
);

describe('shipping coverage', () => {
  it('says every governorate is refused while no method prices anything (the live store before this fix)', () => {
    const zones = [zone('all', [...IRAQ_GOVERNORATE_NAMES])];

    expect(uncoveredGovernorates(zones, [], [])).toEqual([
      ...IRAQ_GOVERNORATE_NAMES,
    ]);
  });

  it('counts a zone typed with other spellings as covering the checkout names', () => {
    const zones = [
      zone('center', ['Baghdad']),
      zone('rest', [
        ...everyOtherGovernorate.filter(
          (n) => !['Dohuk', 'Saladin', 'Diwaniyah'].includes(n),
        ),
        'Duhok',
        'صلاح الدين',
        'Qadisiyah',
      ]),
    ];
    const methods = [method('standard')];
    const rates = [
      rate('center', 'standard', 5000),
      rate('rest', 'standard', 7000),
    ];

    expect(uncoveredGovernorates(zones, methods, rates)).toEqual([]);
  });

  it('leaves out zones that are off, unpriced, or priced only on an inactive method', () => {
    const zones = [
      zone('off', ['Baghdad'], false),
      zone('unpriced', ['Basra']),
      zone('old', ['Erbil']),
    ];
    const methods = [method('standard'), method('courier', false)];
    const rates = [rate('off', 'standard', 5000), rate('old', 'courier', 4000)];

    const missing = uncoveredGovernorates(zones, methods, rates);
    expect(missing).toEqual(
      expect.arrayContaining(['Baghdad', 'Basra', 'Erbil']),
    );
    expect(checkoutRate(zones[2]!, methods, rates)).toBeNull();
  });

  it('puts the form fee on the first active method, else the first one', () => {
    expect(mainMethod([method('a', false), method('b')])?.id).toBe('b');
    expect(mainMethod([method('a', false), method('b', false)])?.id).toBe('a');
    expect(mainMethod([])).toBeNull();
    const z = zone('z', ['Baghdad']);
    expect(
      zoneFeeRate(z, [method('a', false)], [rate('z', 'a', 3000, false)])?.fee,
    ).toBe(3000);
  });

  it('splits a saved zone into checkout names and names that are no governorate', () => {
    expect(
      splitZoneGovernorates(['Duhok', 'دهوك', 'Baghdad', 'Atlantis', ' ']),
    ).toEqual({
      known: ['Dohuk', 'Baghdad'],
      unknown: ['Atlantis'],
    });
  });
});
