import { render, screen } from '@testing-library/react';
import { WhatsAppCustomerLink } from './whatsapp-customer-link';

describe('WhatsAppCustomerLink', () => {
  it('opens a chat with the customer, greeting them about their order', () => {
    render(
      <WhatsAppCustomerLink
        phone="0770 123 4567"
        name="Sara Ali"
        orderNumber="ORD-20261219-ABCD1234"
        label="WhatsApp the customer"
      />,
    );

    const chat = screen.getByRole('link', { name: /WhatsApp the customer/ });
    expect(chat).toHaveAttribute(
      'href',
      `https://wa.me/9647701234567?text=${encodeURIComponent(
        'Hello Sara, this is ZA Store about your order #ORD-20261219-ABCD1234.',
      )}`,
    );
    expect(chat).toHaveAttribute('target', '_blank');
    expect(chat).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows nothing for a number WhatsApp could not open', () => {
    const { container } = render(
      <WhatsAppCustomerLink
        phone="12"
        name="Sara"
        orderNumber="ORD-1"
        label="WhatsApp the customer"
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
