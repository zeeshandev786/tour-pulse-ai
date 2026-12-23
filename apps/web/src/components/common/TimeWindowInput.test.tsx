import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TimeWindowInput } from './TimeWindowInput.js';

describe('TimeWindowInput', () => {
  it('shows "Any time" when value is null', () => {
    render(<TimeWindowInput value={null} onChange={vi.fn()} />);
    expect(screen.getByText('Any time')).toBeInTheDocument();
    expect(screen.queryByDisplayValue(/:/)).not.toBeInTheDocument();
  });

  it('checking the box creates a default 9-5 window', () => {
    const onChange = vi.fn();
    render(<TimeWindowInput value={null} onChange={onChange} />);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenCalledWith({ from: '09:00', to: '17:00' });
  });

  it('unchecking clears the window back to null', () => {
    const onChange = vi.fn();
    render(<TimeWindowInput value={{ from: '10:00', to: '12:00' }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('editing the from/to inputs updates just that field', () => {
    const onChange = vi.fn();
    render(<TimeWindowInput value={{ from: '10:00', to: '12:00' }} onChange={onChange} />);
    const [from] = screen.getAllByDisplayValue(/10:00|12:00/);
    fireEvent.change(from!, { target: { value: '11:00' } });
    expect(onChange).toHaveBeenCalledWith({ from: '11:00', to: '12:00' });
  });
});
