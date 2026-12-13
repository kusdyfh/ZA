import { render, screen } from '@testing-library/react';
import { Logo } from './logo';

describe('Logo', () => {
  it('draws the vector logo as shapes in the artwork frame, sized by height', () => {
    const { container } = render(<Logo variant="vector" className="h-16" />);

    const logo = screen.getByRole('img', { name: 'ZA Store' });
    expect(logo.tagName).toBe('svg');
    expect(logo).toHaveAttribute('viewBox', '0 0 800 1000');
    expect(logo).toHaveClass('h-16', 'w-auto');
    expect(logo.querySelectorAll('path')).toHaveLength(3);
    // Nothing to download or decode.
    expect(container.querySelector('img')).toBeNull();
  });

  it('keeps the image artwork for the wordmark', () => {
    render(<Logo variant="wordmark" />);

    expect(screen.getByRole('img', { name: 'ZA Store' }).tagName).toBe('IMG');
  });
});
