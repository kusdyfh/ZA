import { DEFAULT_STORE_CONTACT } from '@za/shared';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { StoreContactInvalidError } from '../../domain/errors/cms.errors';
import type { StoreContactRepository } from '../../domain/repositories/store-contact.repository';
import { GetStoreContactUseCase } from './get-store-contact.use-case';
import { UpdateStoreContactUseCase } from './update-store-contact.use-case';

describe('store contact use cases', () => {
  let repository: jest.Mocked<StoreContactRepository>;
  let storeContext: StoreContext;
  const savedAt = new Date('2026-12-19T09:00:00Z');

  beforeEach(() => {
    repository = { find: jest.fn(), save: jest.fn() };
    storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
    repository.save.mockImplementation((_storeId, contact) =>
      Promise.resolve({ contact, updatedAt: savedAt }),
    );
  });

  const get = () =>
    new GetStoreContactUseCase(repository, storeContext).execute();
  const update = (contact: Record<string, unknown>) =>
    new UpdateStoreContactUseCase(repository, storeContext).execute(contact);

  it('uses the defaults (the company number, the Instagram account, no email) before anything is saved', async () => {
    repository.find.mockResolvedValue(null);

    await expect(get()).resolves.toEqual({
      contact: DEFAULT_STORE_CONTACT,
      updatedAt: null,
    });
    expect(DEFAULT_STORE_CONTACT.email).toBe('');
    expect(DEFAULT_STORE_CONTACT.phone).toBe('+9647762790234');
    expect(DEFAULT_STORE_CONTACT.whatsapp).toBe('+9647762790234');
  });

  it('keeps what was saved, empty fields included, and leaves out what it cannot read', async () => {
    repository.find.mockResolvedValue({
      contact: {
        email: '',
        phone: '+9647701234567',
        whatsapp: 'not a number',
        address: '',
        socials: [
          { platform: 'tiktok', url: 'https://www.tiktok.com/@za' },
          { platform: 'myspace', url: 'https://myspace.com/za' },
        ],
      },
      updatedAt: savedAt,
    });

    await expect(get()).resolves.toEqual({
      contact: {
        email: '',
        phone: '+9647701234567',
        whatsapp: '',
        address: '',
        socials: [{ platform: 'tiktok', url: 'https://www.tiktok.com/@za' }],
      },
      updatedAt: savedAt,
    });
  });

  it('saves numbers in international form and links as https, and counts a field left out as cleared', async () => {
    const result = await update({
      email: ' Support@ZA-Store.com ',
      phone: '0770 123 4567',
      whatsapp: '00964 770 123 4567',
      socials: [
        { platform: 'instagram', url: '@za_store0' },
        { platform: 'facebook', url: 'facebook.com/zastore?mibextid=abc' },
      ],
    });

    const expected = {
      email: 'support@za-store.com',
      phone: '+9647701234567',
      whatsapp: '+9647701234567',
      address: '',
      socials: [
        { platform: 'instagram', url: 'https://www.instagram.com/za_store0' },
        { platform: 'facebook', url: 'https://facebook.com/zastore' },
      ],
    };
    expect(repository.save).toHaveBeenCalledWith('store-1', expected);
    expect(result).toEqual({ contact: expected, updatedAt: savedAt });
  });

  it('turns away anything it cannot read, naming each field, and saves nothing', async () => {
    const attempt = update({
      email: 'support@',
      phone: '12345',
      whatsapp: '',
      address: 'x'.repeat(121),
      socials: [
        { platform: 'instagram', url: 'https://evil.example/za' },
        { platform: 'instagram', url: 'za_store0' },
        { platform: 'myspace', url: 'za' },
      ],
    });

    await expect(attempt).rejects.toBeInstanceOf(StoreContactInvalidError);
    await expect(attempt).rejects.toMatchObject({
      code: 'STORE_CONTACT_INVALID',
      details: [
        { field: 'contact.email' },
        { field: 'contact.phone' },
        { field: 'contact.address' },
        { field: 'contact.socials.0' },
        { field: 'contact.socials.1' },
        { field: 'contact.socials.2' },
      ],
    });
    expect(repository.save).not.toHaveBeenCalled();
  });
});
