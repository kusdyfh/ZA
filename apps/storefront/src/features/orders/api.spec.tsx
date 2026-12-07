import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type * as ApiClient from '@/lib/api/client';
import { apiFetch } from '@/lib/api/client';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import {
  ORDER_STATUS_REFRESH_MS,
  useCustomerOrdersQuery,
  usePlaceOrderMutation,
} from './api';
import type { PlaceOrderInput } from './types';

jest.mock('@/lib/api/client', () => ({
  ...jest.requireActual<typeof ApiClient>('@/lib/api/client'),
  apiFetch: jest.fn(),
}));
jest.mock('@/lib/auth/auth-context', () => ({ useCustomerAuth: jest.fn() }));

const apiFetchMock = apiFetch as jest.Mock;
const useCustomerAuthMock = useCustomerAuth as jest.Mock;

function renderPlaceOrder() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  client.setQueryData(['cart', 'customer-cart'], {
    items: [{ variantId: 'old-variant', quantity: 1 }],
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => usePlaceOrderMutation(), { wrapper });
  return { client, result };
}

describe('usePlaceOrderMutation', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('reloads the cart when the order is refused, so checkout shows the cart as it really is', async () => {
    apiFetchMock.mockRejectedValue(
      new Error('Cannot check out an empty cart.'),
    );
    const { client, result } = renderPlaceOrder();

    await act(async () => {
      await result.current
        .mutateAsync({} as PlaceOrderInput)
        .catch(() => undefined);
    });

    expect(client.getQueryState(['cart', 'customer-cart'])?.isInvalidated).toBe(
      true,
    );
  });

  it('reloads the cart after a placed order too', async () => {
    apiFetchMock.mockResolvedValue({ id: 'order-1' });
    const { client, result } = renderPlaceOrder();

    await act(async () => {
      await result.current.mutateAsync({} as PlaceOrderInput);
    });

    expect(client.getQueryState(['cart', 'customer-cart'])?.isInvalidated).toBe(
      true,
    );
  });
});

describe('useCustomerOrdersQuery', () => {
  function renderOrders(options?: { live?: boolean }) {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return renderHook(() => useCustomerOrdersQuery(options), { wrapper });
  }

  beforeEach(() => {
    jest.useFakeTimers();
    apiFetchMock.mockReset();
    apiFetchMock.mockResolvedValue([]);
    useCustomerAuthMock.mockReturnValue({ isAuthenticated: true });
  });

  afterEach(() => jest.useRealTimers());

  it('re-checks the orders every minute on a live page, so a status the store changes shows up', async () => {
    renderOrders({ live: true });
    await waitFor(() => expect(apiFetchMock).toHaveBeenCalledTimes(1));

    act(() => {
      jest.advanceTimersByTime(ORDER_STATUS_REFRESH_MS);
    });

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalledTimes(2));
    expect(apiFetchMock).toHaveBeenLastCalledWith('/customers/me/orders');
  });

  it('does not keep re-checking elsewhere', async () => {
    renderOrders();
    await waitFor(() => expect(apiFetchMock).toHaveBeenCalledTimes(1));

    act(() => {
      jest.advanceTimersByTime(ORDER_STATUS_REFRESH_MS * 3);
    });

    expect(apiFetchMock).toHaveBeenCalledTimes(1);
  });
});
