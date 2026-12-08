export type MonthName =
  | 'January'
  | 'February'
  | 'March'
  | 'April'
  | 'May'
  | 'June'
  | 'July'
  | 'August'
  | 'September'
  | 'October'
  | 'November'
  | 'December';

export interface CalloutMonthItem {
  month: MonthName;
  isNextYear: boolean;
}

export const MONTH_NAMES: MonthName[] = [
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

export const getNextMonth = (month: MonthName): MonthName => {
  const index = MONTH_NAMES.indexOf(month);
  const safeIndex = index === -1 ? 0 : index;
  return MONTH_NAMES[(safeIndex + 1) % MONTH_NAMES.length];
};

export const getConsecutiveMonthPair = (
  startMonth: MonthName
): [CalloutMonthItem, CalloutMonthItem] => {
  const startIndex = MONTH_NAMES.indexOf(startMonth);
  const safeStartIndex = startIndex === -1 ? 0 : startIndex;
  const nextIndex = (safeStartIndex + 1) % MONTH_NAMES.length;

  return [
    { month: MONTH_NAMES[safeStartIndex], isNextYear: false },
    {
      month: MONTH_NAMES[nextIndex],
      isNextYear: safeStartIndex === MONTH_NAMES.length - 1,
    },
  ];
};
