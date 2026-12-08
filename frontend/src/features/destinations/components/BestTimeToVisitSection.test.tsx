import React from 'react';
import { render, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import BestTimeToVisitSection from './BestTimeToVisitSection';
import {
  getConsecutiveMonthPair,
  type MonthName,
} from './bestTimeToVisitUtils';

const ALL_MONTHS: MonthName[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const renderSection = (
  props: React.ComponentProps<typeof BestTimeToVisitSection> = {
    countryName: 'Zanzibar',
    countrySlug: 'zanzibar',
  }
) =>
  render(
    <MemoryRouter>
      <BestTimeToVisitSection {...props} />
    </MemoryRouter>
  );

const getDisplayedCalloutHeadings = (container: HTMLElement): string[] => {
  const callouts = within(container).getByTestId('month-callouts');
  return Array.from(callouts.querySelectorAll('strong')).map((el) =>
    (el.textContent || '').replace(/\s+/g, ' ').trim()
  );
};

describe('getConsecutiveMonthPair', () => {
  it('returns consecutive months in chronological order for Jan through Nov', () => {
    for (let i = 0; i < 11; i++) {
      const current = ALL_MONTHS[i];
      const next = ALL_MONTHS[i + 1];
      expect(getConsecutiveMonthPair(current)).toEqual([
        { month: current, isNextYear: false },
        { month: next, isNextYear: false },
      ]);
    }
  });

  it('rolls over from December to January of the following year', () => {
    expect(getConsecutiveMonthPair('December')).toEqual([
      { month: 'December', isNextYear: false },
      { month: 'January', isNextYear: true },
    ]);
  });
});

describe('BestTimeToVisitSection', () => {
  it('displays two consecutive months in chronological order by default', () => {
    const { container } = renderSection({
      countryName: 'Zanzibar',
      countrySlug: 'zanzibar',
    });

    // Zanzibar defaults to Honeymoon (top months include January and February)
    expect(getDisplayedCalloutHeadings(container)).toEqual(['January', 'February']);
  });

  it('displays [selectedMonth, nextMonth] when clicking each month from January through November', () => {
    const { container, getByRole } = renderSection({
      countryName: 'Zanzibar',
      countrySlug: 'zanzibar',
    });

    for (let i = 0; i < 11; i++) {
      const month = ALL_MONTHS[i];
      const expectedNext = ALL_MONTHS[i + 1];

      const monthButton = getByRole('button', { name: new RegExp(`^${month}:`) });
      fireEvent.click(monthButton);

      expect(monthButton).toHaveAttribute('aria-pressed', 'true');
      expect(getDisplayedCalloutHeadings(container)).toEqual([month, expectedNext]);
    }
  });

  it('displays December and January (next year) when December is selected', () => {
    const { container, getByRole } = renderSection({
      countryName: 'Zanzibar',
      countrySlug: 'zanzibar',
    });

    const decemberButton = getByRole('button', { name: /^December:/ });
    const januaryButton = getByRole('button', { name: /^January:/ });

    fireEvent.click(decemberButton);

    expect(decemberButton).toHaveAttribute('aria-pressed', 'true');
    expect(januaryButton).toHaveAttribute('aria-pressed', 'false');
    expect(getDisplayedCalloutHeadings(container)).toEqual([
      'December',
      'January (next year)',
    ]);

    // Clicking January shifts forward to January and February of the same year
    fireEvent.click(januaryButton);
    expect(januaryButton).toHaveAttribute('aria-pressed', 'true');
    expect(getDisplayedCalloutHeadings(container)).toEqual(['January', 'February']);
  });

  it('keeps consecutive month pairs when switching interest tabs and resetting', () => {
    const { container, getByRole } = renderSection({
      countryName: 'Zanzibar',
      countrySlug: 'zanzibar',
    });

    // Select March manually -> March & April
    fireEvent.click(getByRole('button', { name: /^March:/ }));
    expect(getDisplayedCalloutHeadings(container)).toEqual(['March', 'April']);

    // Switch interest tab -> resets manual selection to a consecutive pair
    fireEvent.click(getByRole('tab', { name: 'Beach & swimming' }));
    expect(getDisplayedCalloutHeadings(container)).toEqual(['August', 'September']);

    // Select December manually, then click "Reset to top picks"
    fireEvent.click(getByRole('button', { name: /^December:/ }));
    expect(getDisplayedCalloutHeadings(container)).toEqual([
      'December',
      'January (next year)',
    ]);

    fireEvent.click(getByRole('button', { name: 'Reset to top picks' }));
    expect(getDisplayedCalloutHeadings(container)).toEqual(['August', 'September']);
  });
});
