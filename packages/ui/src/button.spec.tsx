import { render, screen } from '@testing-library/react';
import { Button } from './button';

/**
 * What Chrome's "Translate this page" does to the DOM: every text node is
 * swapped for <font> elements holding the translation, behind React's back.
 */
function translateLikeChrome(element: HTMLElement) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  for (const node of textNodes) {
    if (!node.nodeValue?.trim()) continue;
    const outer = document.createElement('font');
    const inner = document.createElement('font');
    inner.textContent = `(ar) ${node.nodeValue}`;
    outer.appendChild(inner);
    node.parentNode?.replaceChild(outer, node);
  }
}

describe('Button', () => {
  it('shows a spinner and blocks clicks while loading', () => {
    render(<Button isLoading>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('keeps working when the browser translates the page and the button starts loading', () => {
    const { rerender } = render(<Button>Save</Button>);
    translateLikeChrome(screen.getByRole('button'));

    expect(() => rerender(<Button isLoading>Save</Button>)).not.toThrow();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('keeps working when a translated button with an icon starts and stops loading', () => {
    const icon = <svg data-testid="icon" />;
    const { rerender } = render(<Button leadingIcon={icon}>Add</Button>);
    translateLikeChrome(screen.getByRole('button'));

    expect(() =>
      rerender(
        <Button leadingIcon={icon} isLoading>
          Add
        </Button>,
      ),
    ).not.toThrow();
    expect(screen.queryByTestId('icon')).not.toBeInTheDocument();

    expect(() =>
      rerender(<Button leadingIcon={icon}>Add</Button>),
    ).not.toThrow();
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });
});
