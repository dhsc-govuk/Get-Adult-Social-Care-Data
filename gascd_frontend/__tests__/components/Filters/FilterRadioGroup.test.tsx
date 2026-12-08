import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import FilterRadioGroup from '@/components/filters/FilterRadioGroup';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/services/analytics/analyticsService', () => ({
  default: { trackFilterApply: vi.fn(), trackFilterRemove: vi.fn() },
}));

const renderFilter = (updateMethod = () => {}) =>
  render(
    <FilterRadioGroup
      filterType="bed-type"
      filterLabel="Bed type"
      filters={{ total: 'All bed types', nursing: 'Nursing' }}
      secondaryFilterType="period"
      secondaryFilterLabel="Time period"
      secondaryFilters={{ '3': '3 months', '12': '12 months' }}
      secondaryDefault="12"
      updateMethod={updateMethod}
    />
  );

const open = () => fireEvent.click(screen.getByText('Show filters'));

describe('FilterRadioGroup second group', () => {
  beforeEach(() => localStorage.clear());

  it('selects the given default rather than the first option', () => {
    renderFilter();
    open();
    expect(screen.getByRole('radio', { name: '12 months' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '3 months' })).not.toBeChecked();
  });

  it('lists the time period in the active filters and removes it alone', () => {
    const updateMethod = vi.fn();
    renderFilter(updateMethod);
    open();
    fireEvent.click(screen.getByRole('radio', { name: '3 months' }));
    fireEvent.click(screen.getByText('Apply'));

    expect(localStorage.getItem('period')).toBe('3');
    expect(screen.getByText('Bed type: All bed types')).toBeInTheDocument();
    const periodFilter = screen.getByRole('button', {
      name: /Time period: 3 months/,
    });

    // Removing it keeps the bed type and goes back to the default
    fireEvent.click(periodFilter);
    expect(localStorage.getItem('period')).toBeNull();
    expect(screen.getByText('Bed type: All bed types')).toBeInTheDocument();
    expect(screen.queryByText(/Time period:/)).not.toBeInTheDocument();
    expect(updateMethod).toHaveBeenCalledTimes(2);
    open();
    expect(screen.getByRole('radio', { name: '12 months' })).toBeChecked();
  });
});
