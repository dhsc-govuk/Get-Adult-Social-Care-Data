import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import TimeSeriesChart from '@/components/charts/TimeSeriesChart';
import React from 'react';

// Mock Plotly
vi.mock('react-plotly.js', () => ({
  default: ({ data, layout }: { data: any[]; layout: any }) => (
    <div data-testid="plotly-mock">
      <div data-testid="chart-data">{JSON.stringify(data)}</div>
      <div data-testid="chart-layout">{JSON.stringify(layout)}</div>
    </div>
  ),
}));

describe('TimeSeriesChart Component', () => {
  const mockSeries = [
    {
      name: 'Series A',
      data: [
        { date: '2024-01-01', value: 10 },
        { date: '2024-01-02', value: 20 },
      ],
    },
    {
      name: 'Series B',
      data: [
        { date: '2024-01-01', value: 5 },
        { date: '2024-01-02', value: 15 },
      ],
    },
  ];

  it('renders one trace per series', async () => {
    render(<TimeSeriesChart series={mockSeries} metric="total_population" />);

    const chartdata = await screen.findByTestId('chart-data');
    const dataString = chartdata?.textContent;
    const data = JSON.parse(dataString || '[]');

    expect(data).toHaveLength(2);
    expect(data[0].name).toBe('Series A');
    expect(data[1].name).toBe('Series B');
  });

  it('correctly maps date and value to x and y', () => {
    render(<TimeSeriesChart series={mockSeries} metric="total_population" />);

    const dataString = screen.getByTestId('chart-data').textContent;
    const data = JSON.parse(dataString || '[]');
    const traceA = data[0];

    // Check X mapping
    expect(traceA.x).toEqual(['2024-01-01', '2024-01-02']);
    // Check Y mapping
    expect(traceA.y).toEqual([10, 20]);
  });

  it('configures layout with vertical legend and correct grid settings', () => {
    render(<TimeSeriesChart series={mockSeries} metric="total_population" />);

    const layoutString = screen.getByTestId('chart-layout').textContent;
    const layout = JSON.parse(layoutString || '{}');

    // Verify Legend (Top vertical)
    expect(layout.legend.orientation).toBe('v');
    expect(layout.legend.y).toBeGreaterThan(1);

    // Verify Grid (Only Y axis has grid lines)
    expect(layout.xaxis.showgrid).toBe(false);
    expect(layout.yaxis.showgrid).toBe(true);
  });
});

describe('TimeSeriesChart comparator series', () => {
  const series = [
    { name: 'Test LA 1', data: [{ date: '2024-01-01', value: 10 }] },
    {
      name: 'Test Region 1 (regional average)',
      data: [{ date: '2024-01-01', value: 8 }],
      comparator: true,
    },
  ];

  it('draws comparator series dashed and the LA solid', () => {
    render(<TimeSeriesChart series={series} metric="total_population" />);

    const data = JSON.parse(
      screen.getByTestId('chart-data').textContent || '[]'
    );

    expect(data[0].line.dash).toBe('solid');
    expect(data[1].line.dash).toBe('dash');
  });

  it.each([
    ['total_population', '', ''],
    ['perc_sen_support_14plus', '', '%'],
    ['elss_all_types_of_adult_social_care_all_ages', '£', ''],
  ])('formats the y axis for %s', (metric, prefix, suffix) => {
    const series = [
      { name: 'Test LA', data: [{ date: '2024-01-01', value: 10 }] },
    ];
    render(<TimeSeriesChart series={series} metric={metric} />);
    const layout = JSON.parse(screen.getByTestId('chart-layout').textContent!);
    expect(layout.yaxis.tickprefix).toBe(prefix);
    expect(layout.yaxis.ticksuffix).toBe(suffix);
  });
});

describe('TimeSeriesChart missing data', () => {
  const seriesWithGap = {
    name: 'Test LA 1',
    data: [
      { date: '2026-07-31', value: 10 },
      { date: '2026-08-01', value: null },
      { date: '2026-08-02', value: null },
      { date: '2026-08-03', value: 12 },
    ],
  };

  const renderGap = () => {
    render(
      <TimeSeriesChart series={[seriesWithGap]} metric="total_population" />
    );
    return JSON.parse(screen.getByTestId('chart-data').textContent || '[]');
  };

  it('joins the dates either side of a gap with one dotted line', () => {
    const data = renderGap();

    // The series, then the gap
    expect(data).toHaveLength(2);
    expect(data[0].name).toBe('Test LA 1');
    expect(data[1].x).toEqual([
      '2026-07-31',
      '2026-08-01',
      '2026-08-02',
      '2026-08-03',
    ]);
    expect(data[1].y[0]).toBe(10);
    expect(data[1].y[1]).toBeCloseTo(10.667);
    expect(data[1].y[2]).toBeCloseTo(11.333);
    expect(data[1].y[3]).toBe(12);
    expect(data[1].mode).toBe('lines');
    expect(data[1].line.dash).toBe('dot');
  });

  it('says data is not available only on the missing dates', () => {
    const data = renderGap();

    expect(data[1].text[1]).toBe('Data not available');
    // The real dates at each end show only the series' value
    expect(data[1].hoverinfo).toEqual(['none', 'text', 'text', 'none']);
  });

  it('shows no value on the missing dates', () => {
    const [line] = renderGap();

    // Each missing day has a hidden point, between nulls so no line is drawn
    // to it, which stops the hover label showing the nearest real value
    expect(line.x).toEqual([
      '2026-07-31',
      '2026-08-01',
      '2026-08-01',
      '2026-08-01',
      '2026-08-02',
      '2026-08-02',
      '2026-08-02',
      '2026-08-03',
    ]);
    expect(line.y).toEqual([10, null, 10, null, null, 10, null, 12]);
    expect(line.hoverinfo).toEqual([
      'text',
      'text',
      'none',
      'text',
      'text',
      'none',
      'text',
      'text',
    ]);
    // One decimal place by default
    expect(line.text[0]).toBe('<b>10.0</b>');
  });

  it('adds the dotted line to the legend after the series', () => {
    const data = renderGap();
    const layout = JSON.parse(screen.getByTestId('chart-layout').textContent!);

    expect(data[1].name).toBe('Data not available');
    expect(data[1].showlegend).toBe(true);
    // In a row, like the other charts on the page, so it sits to the right
    expect(layout.legend.orientation).toBe('h');
  });
});

describe('TimeSeriesChart hover label', () => {
  const series = [
    { name: 'Test LA 1', data: [{ date: '2026-01-11', value: 1540 }] },
  ];

  it('heads the hover label with the date and shows only the value below', () => {
    render(
      <TimeSeriesChart
        series={series}
        metric="total_population"
        decimalPoints={0}
        hoverDateFormat="%-d %B %Y"
      />
    );

    const data = JSON.parse(screen.getByTestId('chart-data').textContent!);
    const layout = JSON.parse(screen.getByTestId('chart-layout').textContent!);

    expect(layout.xaxis.unifiedhovertitle.text).toBe('%{x|%-d %B %Y}');
    expect(data[0].text).toEqual(['<b>1,540</b>']);
    expect(data[0].hoverinfo).toEqual(['text']);
  });

  it.each([
    ['perc_sen_support_14plus', '<b>12.5%</b>'],
    ['elss_all_types_of_adult_social_care_all_ages', '<b>£12.5</b>'],
  ])('formats the hover value for %s', (metric, expected) => {
    render(
      <TimeSeriesChart
        series={[
          { name: 'Test LA', data: [{ date: '2024-01-01', value: 12.5 }] },
        ]}
        metric={metric}
      />
    );
    const data = JSON.parse(screen.getByTestId('chart-data').textContent!);
    expect(data[0].text).toEqual([expected]);
  });
});

describe('TimeSeriesChart date labels', () => {
  const series = [
    { name: 'Test LA', data: [{ date: '2026-01-11', value: 1540 }] },
  ];

  it('shows the day when labels are close together, else the month', () => {
    render(<TimeSeriesChart series={series} metric="total_population" />);
    const layout = JSON.parse(screen.getByTestId('chart-layout').textContent!);

    expect(layout.xaxis.nticks).toBeUndefined();
    expect(layout.xaxis.tickformatstops.map((stop: any) => stop.value)).toEqual(
      ['%-d %b %y', '%b %y']
    );
  });

  it('keeps one label per point for other date formats', () => {
    render(
      <TimeSeriesChart
        series={series}
        metric="total_population"
        dateFormat="%Y"
      />
    );
    const layout = JSON.parse(screen.getByTestId('chart-layout').textContent!);

    expect(layout.xaxis.tickformat).toBe('%Y');
    expect(layout.xaxis.nticks).toBe(1);
  });
});
