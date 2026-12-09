import type { ShipmentDispatchedEvent } from '../../../../infrastructure/events/domain-events';
import type { EmailMessage } from '../email/email-provider.port';
import { escapeHtml, safeHttpUrl } from './escape-html';

export function shipmentDispatchedCustomerTemplate(
  event: ShipmentDispatchedEvent,
): Omit<EmailMessage, 'to'> {
  const trackingLine = event.trackingNumber
    ? ` Tracking number: ${event.trackingNumber}${event.trackingUrl ? ` (${event.trackingUrl})` : ''}.`
    : '';
  const trackingUrl = safeHttpUrl(event.trackingUrl);
  return {
    subject: `Your order #${event.orderNumber} has shipped`,
    text: `Your order #${event.orderNumber} is on its way.${trackingLine}`,
    html: `<p>Your order <strong>#${escapeHtml(event.orderNumber)}</strong> is on its way.${
      event.trackingNumber
        ? ` Tracking number: <strong>${escapeHtml(event.trackingNumber)}</strong>${
            trackingUrl
              ? ` (<a href="${escapeHtml(trackingUrl)}">track it here</a>)`
              : ''
          }.`
        : ''
    }</p>`,
  };
}
