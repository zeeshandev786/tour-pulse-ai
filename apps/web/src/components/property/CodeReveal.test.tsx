import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CodeReveal } from './CodeReveal.js';

describe('CodeReveal', () => {
  it('hides the code until tapped, then shows it', () => {
    render(<CodeReveal label="Lockbox" code="1234" />);
    expect(screen.queryByText(/1234/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show Lockbox code' }));
    expect(screen.getByText(/1234/)).toBeInTheDocument();
  });

  it('renders nothing when there is no code', () => {
    const { container } = render(<CodeReveal label="Lockbox" code={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('copies the code to the clipboard', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<CodeReveal label="Gate" code="9999" />);
    fireEvent.click(screen.getByRole('button', { name: 'Show Gate code' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copy Gate code' }));

    expect(writeText).toHaveBeenCalledWith('9999');
  });
});
