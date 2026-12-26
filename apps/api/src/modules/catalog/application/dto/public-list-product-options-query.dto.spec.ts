import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PublicListProductOptionsQueryDto } from './public-list-product-options-query.dto';

async function check(query: Record<string, string>) {
  const dto = plainToInstance(PublicListProductOptionsQueryDto, query);
  const errors = await validate(dto);
  return { dto, invalid: errors.map((error) => error.property) };
}

describe('PublicListProductOptionsQueryDto', () => {
  it('lists ten products unless told otherwise', async () => {
    const { dto, invalid } = await check({
      placement: 'TEN_PRODUCTS_SHOWCASE',
    });
    expect(invalid).toEqual([]);
    expect(dto.limit).toBe(10);
  });

  it('reads the limit from the address and caps it', async () => {
    const ok = await check({ placement: 'DOLL_DRESS_UP', limit: '4' });
    expect(ok.invalid).toEqual([]);
    expect(ok.dto.limit).toBe(4);

    for (const limit of ['0', '21', '2.5', 'all']) {
      const { invalid } = await check({ placement: 'DOLL_DRESS_UP', limit });
      expect(invalid).toEqual(['limit']);
    }
  });

  it('needs a homepage section that exists', async () => {
    expect((await check({})).invalid).toEqual(['placement']);
    expect((await check({ placement: 'SHOP' })).invalid).toEqual(['placement']);
  });
});
