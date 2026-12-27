import { render } from '@testing-library/react';
import { PaperPrint } from './paper-print';

describe('PaperPrint', () => {
  it('fills its section, faintly, and stays out of the way', () => {
    const { container } = render(<PaperPrint />);
    const print = container.firstElementChild as HTMLElement;

    expect(print).toHaveAttribute('aria-hidden', 'true');
    expect(print).toHaveClass('absolute', 'inset-0', 'pointer-events-none');
    expect(print).toHaveClass('opacity-30');
    expect(print.style.backgroundImage).toMatch(/^url\(.+\)$/);
  });

  it('asks for the picture ahead of time, so it is there with the page', () => {
    const { container } = render(<PaperPrint />);
    const print = container.firstElementChild as HTMLElement;
    const preloaded = document.head.querySelector<HTMLLinkElement>(
      'link[rel="preload"][as="image"]',
    );

    expect(preloaded).not.toBeNull();
    expect(print.style.backgroundImage).toContain(
      preloaded?.getAttribute('href') ?? 'no preload',
    );
  });
});
