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
  stockReservationId: string;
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
  actorId: string | null;
  actorType: string;
  createdAt: string;
}

export interface OrderNote {
  id: string;
  body: string;
  isInternal: boolean;
  actorId: string | null;
  actorType: string;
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
  /** The delivery option chosen at checkout; null for older orders. */
  shippingMethodId: string | null;
  cancelReason: string | null;
  /** What the customer wrote for the greeting card in her box; missing or null when it carries the store's words. */
  greetingCardMessage?: string | null;
  items: OrderItem[];
  statusHistory: OrderStatusHistoryEntry[];
  notes: OrderNote[];
  createdAt: string;
  updatedAt: string;
}
