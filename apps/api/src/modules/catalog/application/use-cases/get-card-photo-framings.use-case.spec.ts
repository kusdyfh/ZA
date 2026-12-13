import { GetCardPhotoFramingsUseCase } from './get-card-photo-framings.use-case';
import type {
  ProductMediaItem,
  ProductMediaRepository,
} from '../../domain/repositories/product-media.repository';
import { PRODUCT_MEDIA_TYPE } from '../../domain/constants/product-media-type.constants';

function cover(
  productId: string,
  url: string,
  framing = { zoom: 1.4, offsetX: 5, offsetY: -10 },
): ProductMediaItem {
  return {
    id: `media-${productId}`,
    productId,
    type: PRODUCT_MEDIA_TYPE.IMAGE,
    url,
    altText: 'Cover',
    sortOrder: 0,
    isCover: true,
    colorId: null,
    framing,
  };
}

describe('GetCardPhotoFramingsUseCase', () => {
  let media: jest.Mocked<ProductMediaRepository>;
  let useCase: GetCardPhotoFramingsUseCase;

  beforeEach(() => {
    media = {
      replaceForProduct: jest.fn(),
      listByProduct: jest.fn(),
      listCoverImages: jest.fn(),
    };
    useCase = new GetCardPhotoFramingsUseCase(media);
  });

  it("gives each product its cover image's framing, from one query", async () => {
    media.listCoverImages.mockResolvedValue([
      cover('p1', 'https://cdn/p1.jpg'),
      cover('p2', 'https://cdn/p2.jpg', { zoom: 0.8, offsetX: 0, offsetY: 4 }),
    ]);

    const framings = await useCase.execute([
      { id: 'p1', ogImageUrl: 'https://cdn/p1.jpg' },
      { id: 'p2', ogImageUrl: 'https://cdn/p2.jpg' },
    ]);

    expect(media.listCoverImages).toHaveBeenCalledTimes(1);
    expect(media.listCoverImages).toHaveBeenCalledWith(['p1', 'p2']);
    expect(framings.get('p1')).toEqual({ zoom: 1.4, offsetX: 5, offsetY: -10 });
    expect(framings.get('p2')).toEqual({ zoom: 0.8, offsetX: 0, offsetY: 4 });
  });

  it('leaves out a product whose photo is not its cover image', async () => {
    media.listCoverImages.mockResolvedValue([
      cover('p1', 'https://cdn/cover.jpg'),
    ]);

    const framings = await useCase.execute([
      { id: 'p1', ogImageUrl: 'https://cdn/chosen-by-hand.jpg' },
    ]);

    expect(framings.has('p1')).toBe(false);
  });

  it('does not query for products without a photo', async () => {
    const framings = await useCase.execute([{ id: 'p1', ogImageUrl: null }]);

    expect(media.listCoverImages).not.toHaveBeenCalled();
    expect(framings.size).toBe(0);
  });
});
