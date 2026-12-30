export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  id: string;
  variantId: string | null;
  productNameSnapshot: string;
  skuSnapshot: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusHistoryEntry {
  id: string;
  status: OrderStatus;
  note: string | null;
  createdAt: string;
}

export interface OrderNote {
  id: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  customerNameSnapshot: string;
  customerEmailSnapshot: string | null;
  customerPhoneSnapshot: string;
  shippingFullName: string;
  shippingPhone: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingGovernorate: string;
  shippingCountry: string;
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  taxTotal: number;
  total: number;
  currencyCode: string;
  paymentMethod: string;
  paymentStatus: string;
  /** The delivery method chosen at checkout; null if it has since been deleted. */
  shippingMethodId: string | null;
  cancelReason: string | null;
  items: OrderItem[];
  statusHistory: OrderStatusHistoryEntry[];
  notes: OrderNote[];
  createdAt: string;
  updatedAt: string;
}

/** Placing an order from the signed-in customer's own cart (there are no guest orders). */
export interface PlaceOrderInput {
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  shippingFullName: string;
  shippingPhone: string;
  shippingLine1: string;
  shippingLine2?: string;
  shippingCity: string;
  shippingGovernorate: string;
  shippingCountry: string;
  shippingMethodId: string;
  paymentMethod: 'COD';
  /** The saved address the form started from; the account's address is updated with what was entered. */
  addressId?: string;
  /** Also make this phone the account phone (otherwise it is used for this order only). */
  savePhoneToAccount?: boolean;
  /** Her own words for the free greeting card; left out, it says what the store wrote. */
  greetingCardMessage?: string;
}

export interface InitiateCardCheckoutInput {
  guestToken: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingFullName: string;
  shippingPhone: string;
  shippingLine1: string;
  shippingLine2?: string;
  shippingCity: string;
  shippingGovernorate: string;
  shippingCountry: string;
  shippingMethodId: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CardCheckoutSession {
  checkoutUrl: string | null;
  paymentSessionId: string;
}
