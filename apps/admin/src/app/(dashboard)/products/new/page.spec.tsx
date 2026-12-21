import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import NewProductPage from './page';
import { useCreateProductMutation } from '@/features/products/api';

const replaceMock = jest.fn();
const showToastMock = jest.fn();
const idle = { mutateAsync: jest.fn(), isPending: false };

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('@/features/products/api', () => ({
  useCreateProductMutation: jest.fn(),
  useUpdateProductMutation: () => idle,
  useChangeProductStatusMutation: () => idle,
}));
jest.mock('@/features/products/variants-api', () => ({
  useProductVariantsQuery: () => ({ data: undefined }),
}));
jest.mock('@/features/products/media-api', () => ({
  useProductMediaQuery: () => ({ data: undefined }),
  useSetProductMediaMutation: () => idle,
  uploadProductMediaFile: jest.fn(),
}));
jest.mock('@/features/products/color-notes-api', () => ({
  COLOR_NOTE_MAX_LENGTH: 200,
  useProductColorNotesQuery: () => ({ data: undefined, isError: false }),
  useSetProductColorNotesMutation: () => idle,
}));
jest.mock('@/features/products/builder/api', () => ({
  useSyncVariantsMutation: () => idle,
  useSetStockLevelsMutation: () => idle,
  useStockLevelsQuery: () => ({
    data: undefined,
    isSuccess: false,
    isError: false,
  }),
}));
jest.mock('@/features/categories/api', () => ({
  useAllCategoriesQuery: () => ({
    data: { data: [{ id: 'cat-1', name: 'Scrubs' }] },
  }),
}));
jest.mock('@/features/brands/api', () => ({
  useBrandsQuery: () => ({ data: { data: [] } }),
}));
jest.mock('@/features/colors/api', () => ({
  useColorsQuery: () => ({ data: { data: [] } }),
  useCreateColorMutation: () => idle,
  useUpdateColorMutation: () => idle,
  useDeleteColorMutation: () => idle,
}));
jest.mock('@/features/sizes/api', () => ({
  useSizesQuery: () => ({ data: { data: [] } }),
  useCreateSizeMutation: () => idle,
  useUpdateSizeMutation: () => idle,
  useDeleteSizeMutation: () => idle,
}));

const useCreateProductMutationMock = useCreateProductMutation as jest.Mock;

function mockCreate() {
  const mutateAsync = jest.fn((_values: Record<string, unknown>) =>
    Promise.resolve({ id: 'prod-1' }),
  );
  useCreateProductMutationMock.mockReturnValue({
    mutateAsync,
    isPending: false,
  });
  return mutateAsync;
}

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name'), 'Classic V-Neck Scrub Top');
  await user.type(screen.getByLabelText('SKU'), 'ZA-TOP-001');
  await user.type(screen.getByLabelText('Price'), '45000');
  await user.selectOptions(screen.getByLabelText('Category'), 'cat-1');
}

const createButton = () =>
  screen.getByRole('button', { name: /Create product & continue/ });

describe('NewProductPage (product builder, new product)', () => {
  beforeEach(() => {
    replaceMock.mockClear();
    showToastMock.mockClear();
  });

  it('starts on the details step, with the later steps locked until the product exists', () => {
    mockCreate();
    render(<NewProductPage />);

    const steps = screen.getByRole('navigation', {
      name: 'Product setup steps',
    });
    expect(screen.getByText('0 of 4 steps complete')).toBeInTheDocument();
    for (const label of [/Variants & stock/, /Photos/, /Review & publish/]) {
      expect(within(steps).getByRole('button', { name: label })).toBeDisabled();
    }
  });

  it('does not render a Slug input — the backend generates it automatically', () => {
    mockCreate();
    render(<NewProductPage />);
    expect(screen.queryByLabelText(/slug/i)).not.toBeInTheDocument();
  });

  it('does not create anything while required details are missing', async () => {
    const mutateAsync = mockCreate();
    const user = userEvent.setup();
    render(<NewProductPage />);

    await user.click(createButton());

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('SKU is required')).toBeInTheDocument();
    expect(screen.getByText('Choose a category')).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('refuses a discount that is not lower than the price', async () => {
    const mutateAsync = mockCreate();
    const user = userEvent.setup();
    render(<NewProductPage />);

    await fillRequired(user);
    await user.type(screen.getByLabelText('Discount price'), '45000');
    await user.click(createButton());

    expect(
      await screen.findByText(
        'The discount price must be lower than the price',
      ),
    ).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('creates the product without a slug and moves on to its variants', async () => {
    const mutateAsync = mockCreate();
    const user = userEvent.setup();
    render(<NewProductPage />);

    await fillRequired(user);
    await user.click(createButton());

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    const submitted = mutateAsync.mock.calls[0]![0];
    expect(submitted).not.toHaveProperty('slug');
    expect(submitted).toMatchObject({
      name: 'Classic V-Neck Scrub Top',
      sku: 'ZA-TOP-001',
      price: 45000,
      categoryId: 'cat-1',
    });
    expect(submitted.placements).toEqual([]);
    expect(submitted.discountPrice).toBeUndefined();
    await waitFor(() =>
      expect(replaceMock).toHaveBeenCalledWith(
        '/products/prod-1?step=variants',
      ),
    );
  });

  it('submits the checked homepage placements', async () => {
    const mutateAsync = mockCreate();
    const user = userEvent.setup();
    render(<NewProductPage />);

    await fillRequired(user);
    await user.click(screen.getByLabelText('Home Hero'));
    await user.click(screen.getByLabelText('Art / Story Wall'));
    await user.click(createButton());

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync.mock.calls[0]![0].placements).toEqual([
      'HOME_HERO',
      'ART_STORY_WALL',
    ]);
    // The book tells the brand story now: it takes no products.
    expect(
      screen.queryByLabelText('The Book (ZA Edit)'),
    ).not.toBeInTheDocument();
  });
});
