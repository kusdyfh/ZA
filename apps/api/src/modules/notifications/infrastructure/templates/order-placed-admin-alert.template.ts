import type { OrderPlacedEvent } from '../../../../infrastructure/events/domain-events';
import type { EmailMessage } from '../email/email-provider.port';
import { escapeHtml } from './escape-html';

export function orderPlacedAdminAlertTemplate(
  event: OrderPlacedEvent,
): Omit<EmailMessage, 'to'> {
  const total = `${event.currencyCode} ${event.total}`;
  const customer = event.customerEmail ?? 'No email provided';
  return {
    subject: `New order #${event.orderNumber}`,
    text: `A new order was placed.\n\nOrder: #${event.orderNumber}\nCustomer: ${customer}\nTotal: ${total}`,
    html: `<p>A new order was placed.</p><ul><li>Order: #${escapeHtml(event.orderNumber)}</li><li>Customer: ${escapeHtml(customer)}</li><li>Total: ${escapeHtml(total)}</li></ul>`,
  };
}
