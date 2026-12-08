import {
  findDataGaps,
  lastMonths,
  missingDataNote,
  transformSeriesData,
} from '@/utils/timeseries';

describe('transformSeriesData', () => {
  it('should correctly map daily values to consecutive dates', () => {
    const series_start_date = '2025-01-01';
    const series_end_date = '2025-01-03';
    const series_frequency = 'Daily';
    const values = [10, 20, 30];

    const result = transformSeriesData(
      series_start_date,
      series_end_date,
      series_frequency,
      values
    );

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ date: '2025-01-01', value: 10 });
    expect(result[1]).toEqual({ date: '2025-01-02', value: 20 });
    expect(result[2]).toEqual({ date: '2025-01-03', value: 30 });
  });

  it('should handle month and year rollovers correctly', () => {
    const input = {
      series_start_date: '2025-12-31',
      series_end_date: '2026-01-02',
      series_frequency: 'Daily',
      values: [100, 200, 300],
    };

    const result = transformSeriesData(
      input.series_start_date,
      input.series_end_date,
      input.series_frequency,
      input.values
    );

    expect(result[0].date).toBe('2025-12-31');
    expect(result[1].date).toBe('2026-01-01'); // Happy New Year!
  });

  it('should handle leap years correctly', () => {
    const input = {
      series_start_date: '2024-02-28', // 2024 was a leap year
      series_end_date: '2024-03-01',
      series_frequency: 'Daily',
      values: [1, 2, 3],
    };

    const result = transformSeriesData(
      input.series_start_date,
      input.series_end_date,
      input.series_frequency,
      input.values
    );

    expect(result[1].date).toBe('2024-02-29');
    expect(result[2].date).toBe('2024-03-01');
  });

  it('should throw an error if the values do not match the series start/end', () => {
    const input = {
      series_start_date: '2025-01-01',
      series_end_date: '2025-01-07',
      series_frequency: 'Daily',
      values: [1],
    };

    const error_func = () => {
      transformSeriesData(
        input.series_start_date,
        input.series_end_date,
        input.series_frequency,
        input.values
      );
    };
    expect(error_func).toThrow(
      'Data mismatch: Expected 7 values for the date range, but received 1.'
    );
  });

  it('should return an empty array if frequency is not daily', () => {
    const input = {
      series_start_date: '2025-01-01',
      series_end_date: '2025-01-01',
      series_frequency: 'Monthly',
      values: [1, 2, 3],
    };

    const error_func = () => {
      transformSeriesData(
        input.series_start_date,
        input.series_end_date,
        input.series_frequency,
        input.values
      );
    };
    expect(error_func).toThrow('Unknown series frequency: Monthly');
  });
});

describe('findDataGaps', () => {
  const point = (date: string, value: number | null) => ({ date, value });

  it('returns the points either side of each run of missing values', () => {
    const points = [
      point('2026-07-30', 1),
      point('2026-07-31', 2),
      point('2026-08-01', null),
      point('2026-08-02', null),
      point('2026-08-03', 3),
      point('2026-08-04', null),
      point('2026-08-05', 4),
    ];

    expect(findDataGaps(points)).toEqual([
      [point('2026-07-31', 2), point('2026-08-03', 3)],
      [point('2026-08-03', 3), point('2026-08-05', 4)],
    ]);
  });

  it('ignores missing values at the start and end of the series', () => {
    const points = [
      point('2026-04-29', null),
      point('2026-04-30', 1),
      point('2026-05-01', 2),
      point('2026-05-02', null),
    ];

    expect(findDataGaps(points)).toEqual([]);
  });

  it('treats zero as data, not a gap', () => {
    const points = [point('2026-05-01', 1), point('2026-05-02', 0)];

    expect(findDataGaps(points)).toEqual([]);
  });
});

describe('missingDataNote', () => {
  it('says between which dates data is not available', () => {
    const points = [
      { date: '2026-07-31', value: 10 },
      { date: '2026-08-01', value: null },
      { date: '2026-08-02', value: 12 },
      { date: '2026-08-03', value: null },
      { date: '2026-08-04', value: 14 },
    ];

    expect(missingDataNote(points)).toBe(
      'Data is not available between 31 July 2026 and 2 August 2026. Data is not available between 2 August 2026 and 4 August 2026.'
    );
  });

  it('is empty when nothing is missing', () => {
    expect(missingDataNote([{ date: '2026-07-31', value: 10 }])).toBe('');
  });
});

describe('lastMonths', () => {
  const points = [
    { date: '2025-12-07', value: 1 },
    { date: '2025-12-08', value: 2 },
    { date: '2026-09-07', value: 3 },
    { date: '2026-09-08', value: 4 },
    { date: '2026-12-07', value: 5 },
  ];

  it('keeps the months up to the latest date, not today', () => {
    expect(lastMonths(points, 12).map((p) => p.value)).toEqual([2, 3, 4, 5]);
    expect(lastMonths(points, 3).map((p) => p.value)).toEqual([4, 5]);
  });

  it('keeps everything when the series is shorter than the period', () => {
    expect(lastMonths(points, 24)).toEqual(points);
  });

  it('handles an empty series', () => {
    expect(lastMonths([], 12)).toEqual([]);
  });
});
