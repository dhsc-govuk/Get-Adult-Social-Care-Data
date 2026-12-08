import { Indicator } from '@/data/interfaces/Indicator';
import IndicatorService from '@/services/indicator/IndicatorService';

export interface SeriesPoint {
  date: string;
  value: number;
}

export const transformSeriesData = (
  series_start_date: string,
  series_end_date: string,
  series_frequency: string,
  values: number[]
): SeriesPoint[] => {
  if (series_frequency === 'Daily') {
    const start = new Date(series_start_date + 'T00:00:00');
    const end = new Date(series_end_date + 'T00:00:00');

    // Calculate difference in days: (End - Start) / (ms * sec * min * hr) + 1
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const expectedLength = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (values.length !== expectedLength) {
      throw new Error(
        `Data mismatch: Expected ${expectedLength} values for the date range, but received ${values.length}.`
      );
    }

    return values.map((val, index) => {
      const date = new Date(start);

      // Add 'index' number of days to the start date
      date.setDate(date.getDate() + index);

      return {
        date: date.toISOString().split('T')[0], // Returns 'YYYY-MM-DD'
        value: val,
      };
    });
  } else if (series_frequency === 'Yearly') {
    const startYear = parseInt(series_start_date);
    const endYear = parseInt(series_end_date);

    const expectedLength = endYear - startYear + 1;

    if (values.length !== expectedLength) {
      throw new Error(
        `Data mismatch: Expected ${expectedLength} values for the year range, but received ${values.length}.`
      );
    }

    return values.reverse().map((val, index) => {
      const year = endYear - index;
      return {
        date: year.toString(),
        value: val,
      };
    });
  } else if (series_frequency === '5 years') {
    const startYear = parseInt(series_start_date);
    const endYear = parseInt(series_end_date);

    const expectedLength = (endYear - startYear) / 5 + 1;

    if (values.length !== expectedLength) {
      throw new Error(
        `Data mismatch: Expected ${expectedLength} values for the year range, but received ${values.length}.`
      );
    }

    return values.reverse().map((val, index) => {
      const year = endYear - index * 5;
      return {
        date: year.toString(),
        value: val,
      };
    });
  } else {
    throw new Error('Unknown series frequency: ' + series_frequency);
  }
};

/**
 * Finds the runs of missing values inside a series, returning the points with
 * data either side of each one. Missing values before the first point or after
 * the last are not gaps: the series simply starts later or ends earlier.
 */
export const findDataGaps = <T extends { value: number | null }>(
  points: T[]
): [T, T][] => {
  const gaps: [T, T][] = [];
  let lastWithData: T | undefined;
  let missingSinceLast = false;
  for (const point of points) {
    if (point.value === null) {
      missingSinceLast = true;
      continue;
    }
    if (missingSinceLast && lastWithData) gaps.push([lastWithData, point]);
    lastWithData = point;
    missingSinceLast = false;
  }
  return gaps;
};

/** Says between which dates a series has no data, or '' if it has no gaps */
export const missingDataNote = (
  points: { date: string; value: number | null }[]
): string =>
  findDataGaps(points)
    .map(
      ([from, to]) =>
        `Data is not available between ${IndicatorService.formatDate(from.date)} and ${IndicatorService.formatDate(to.date)}.`
    )
    .join(' ');

/**
 * Keeps the points in the last `months` months, counted back from the latest
 * date in the series rather than today, as the data can lag behind. Expects
 * points sorted by date.
 */
export const lastMonths = <T extends { date: string }>(
  points: T[],
  months: number
): T[] => {
  if (!points.length) return points;
  const cutoff = new Date(points[points.length - 1].date);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return points.filter((point) => new Date(point.date) > cutoff);
};
