'use client';
import React, { useMemo } from 'react';
import { Layout, LayoutAxis, Data, ScatterData } from 'plotly.js';
import dynamic from 'next/dynamic';
import { usePlotlyResize } from './usePlotlyResize';
import { metricFormat } from '@/config/metrics';
import { findDataGaps } from '@/utils/timeseries';

// Skip any SSR compilation for plotly
const Plotly = dynamic(() => import('react-plotly.js'), { ssr: false });

// --- Types ---

export interface DataPoint {
  date: string; // ISO date string (e.g., '2025-01-01')
  value: number | null;
}

export interface Series {
  name: string;
  data: DataPoint[];
  color?: string;
  /**
   * Marks a comparator such as a regional or national average. Drawn dashed so
   * it can be told apart from the user's own location without relying on
   * colour alone (WCAG 1.4.1). The legend picks the dashing up automatically,
   * and the name should still say what the comparator is, since a dashed line
   * on its own can read as a forecast or provisional figure.
   */
  comparator?: boolean;
}

interface TimeSeriesChartProps {
  series: Series[];
  // Sets the y axis format: a £ prefix, a % suffix or a plain number
  metric: string;
  dateFormat?: string;
  decimalPoints?: number;
  /**
   * Explicit x axis ticks, for periods a date format cannot express. Pass the
   * ISO dates to label in `tickValues` and the label for each one in
   * `tickLabels` - for example an academic year shown as "2023/24". Both are
   * needed for either to apply; without them the ticks come from `dateFormat`.
   * Ignored when `financialYear` is set, which labels every point itself.
   */
  tickValues?: string[];
  tickLabels?: string[];
  /** Date at the top of the hover label, defaults to the full date */
  hoverDateFormat?: string;
  financialYear?: boolean;
}
// Under a fortnight between labels, they show the day as well as the month
const DAY_LABELS_MAX_GAP_MS = 15 * 24 * 60 * 60 * 1000;

const toFinancialYearLabel = (isoDate: string): string => {
  const yearEnd = new Date(isoDate).getUTCFullYear();
  return `${yearEnd - 1}-${yearEnd}`;
};

// --- Component ---

const TimeSeriesChart: React.FC<TimeSeriesChartProps> = ({
  series = [],
  metric,
  dateFormat = '%b %y',
  decimalPoints = 1,
  tickValues,
  tickLabels,
  hoverDateFormat = '%d %b %Y',
  financialYear = false,
}) => {
  const { containerRef, onGraphReady } = usePlotlyResize();
  const format = metricFormat(metric);
  const yPrefix = format === 'currency' ? '£' : '';
  const ySuffix = format === 'percentage' ? '%' : '';
  const useExplicitTicks =
    !financialYear &&
    !!tickValues?.length &&
    tickValues.length === tickLabels?.length;
  const DEFAULT_COLORS = [
    // Colour pallete from
    // https://service-manual.ons.gov.uk/data-visualisation/colours/using-colours-in-charts#multiple-colours
    '#206095',
    '#a8bd3a',
    '#871a5b',
    '#f66068',
    '#05341a',
    '#27a0cc',
  ];

  const toX = (date: string) =>
    financialYear ? toFinancialYearLabel(date) : date;
  const gapsBySeries = series.map((s) => findDataGaps(s.data));
  const hasGaps = gapsBySeries.some((gaps) => gaps.length > 0);
  const formatValue = (value: number) =>
    `<b>${yPrefix}${value.toLocaleString('en-GB', {
      minimumFractionDigits: decimalPoints,
      maximumFractionDigits: decimalPoints,
    })}${ySuffix}</b>`;

  // 1. Transform props into Plotly Data Traces
  const chartData: Data[] = useMemo(() => {
    const traces = series.map((s, index) => {
      // Hovering in a gap would show the nearest real value. Each missing day
      // gets a hidden point instead, between two nulls so no line reaches it.
      const points = s.data.flatMap((d): (DataPoint & { hidden?: true })[] => {
        const gap = gapsBySeries[index].find(
          ([from, to]) => d.date > from.date && d.date < to.date
        );
        return gap
          ? [d, { date: d.date, value: gap[0].value, hidden: true }, d]
          : [d];
      });
      // Create separate arrays for X and Y as Plotly expects
      const xValues = points.map((d) => toX(d.date));
      const yValues = points.map((d) => d.value);

      const trace: Partial<ScatterData> = {
        type: 'scatter',
        mode: 'lines',
        name: s.name,
        x: xValues,
        y: yValues,
        line: {
          // Use provided color or fallback to the palette
          color: s.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
          width: s.comparator ? 4 : 5,
          dash: s.comparator ? 'dash' : 'solid',
        },
        // The date is the hover label's heading (unifiedhovertitle), not
        // repeated here. Text, as a hovertemplate cannot hide single points.
        text: points.map((d) => (d.value === null ? '' : formatValue(d.value))),
        // Plotly takes one value per point here, which its types do not allow
        hoverinfo: points.map((d) =>
          d.hidden ? 'none' : 'text'
        ) as unknown as ScatterData['hoverinfo'],
      };

      return trace as Data;
    });

    // Each gap is one dotted line from the last date with data to the next, so
    // the gap does not look like a fault. Pages explain it with missingDataNote.
    // One line, not several, as overlapping dots look thicker.
    const gapTraces = series.flatMap((s, index) =>
      gapsBySeries[index].map(([from, to], gapIndex): Data => {
        const points = s.data.filter(
          (d) => d.date >= from.date && d.date <= to.date
        );
        const last = points.length - 1;
        const step = (to.value! - from.value!) / last;
        return {
          type: 'scatter',
          // A line, not markers, so the hover label shows a dotted line
          mode: 'lines',
          x: points.map((d) => toX(d.date)),
          y: points.map((_, i) => from.value! + step * i),
          // The missing dates say the data is not available on hover. The real
          // dates at each end show only their value, from the series' own line.
          text: points.map(() => 'Data not available'),
          hoverinfo: points.map((_, i) =>
            i === 0 || i === last ? 'none' : 'text'
          ) as unknown as ScatterData['hoverinfo'],
          name:
            series.length > 1
              ? `${s.name}: data not available`
              : 'Data not available',
          // One legend entry per series, which shows or hides all its gaps
          legendgroup: `missing-data-${index}`,
          showlegend: gapIndex === 0,
          line: {
            color: s.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
            width: 3,
            dash: 'dot',
          },
        };
      })
    );

    return [...traces, ...gapTraces];
  }, [series, financialYear]);

  const layout: Partial<Layout> = {
    // Legend positioned above the chart, horizontal
    showlegend: true,
    legend: {
      // In a row when there is a gap, so its entry sits beside the series'
      orientation: series.length < 6 && !hasGaps ? 'v' : 'h',
      yanchor: 'bottom',
      y: 1.05, // Push slightly above the plot area
      xanchor: 'left',
      x: 0,
      font: {
        family: '"GDS Transport", Arial, sans-serif',
        size: 20,
        color: '#000',
      },
    },
    xaxis: {
      type: financialYear ? 'category' : 'date',
      showgrid: false, // No vertical grid lines
      ...(useExplicitTicks
        ? {
            tickmode: 'array' as const,
            tickvals: tickValues,
            ticktext: tickLabels,
          }
        : !financialYear && dateFormat === '%b %y'
          ? {
              // Plotly spaces the labels to fit the width, so they do not
              // overlap, and they show the day when close together
              tickformatstops: [
                {
                  dtickrange: [null, DAY_LABELS_MAX_GAP_MS],
                  value: '%-d %b %y',
                },
                {
                  dtickrange: [DAY_LABELS_MAX_GAP_MS, null],
                  value: dateFormat,
                },
              ],
            }
          : {
              tickformat: financialYear ? undefined : `${dateFormat}`, // Shows "Jan", "Feb", etc.
              nticks: series[series.length - 1].data.length, // uses last item in series which is usually national
            }),
      tickfont: {
        family: '"GDS Transport", Arial, sans-serif',
        size: 14,
        color: '#000',
      },
      tickangle: financialYear ? 45 : undefined,
      automargin: financialYear,
      fixedrange: true, // prevents zooming
      // Heading of the hover label, set here as Plotly otherwise takes it from
      // the first point hovered, which can be a hidden one. Financial years
      // are already labels. Plotly's types do not include it yet.
      ...({
        unifiedhovertitle: {
          text: financialYear ? '%{x}' : `%{x|${hoverDateFormat}}`,
        },
      } as Partial<LayoutAxis>),
    },
    yaxis: {
      showgrid: true, // Keep horizontal grid lines
      gridcolor: '#e1e1e1',
      zeroline: true, // We use the X-axis zeroline instead
      zerolinecolor: '#333',
      zerolinewidth: 2,
      tickfont: {
        family: '"GDS Transport", Arial, sans-serif',
        size: 14,
        color: '#000',
      },
      rangemode: 'tozero', // Ensures 0 is always visible
      fixedrange: true, // prevents zooming
      automargin: true,
      tickprefix: yPrefix,
      ticksuffix: ySuffix,
    },
    margin: { l: 60, t: 50, r: 20, b: 50 }, // Adjust margins for axis labels
    hovermode: 'x unified', // Shows all values for a specific month on hover
    autosize: true,
  };

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Plotly
        onInitialized={onGraphReady}
        onUpdate={onGraphReady}
        style={{ width: '100%', height: '100%' }}
        useResizeHandler={true}
        data={chartData}
        layout={layout}
        config={{ displayModeBar: false }}
      />
    </div>
  );
};

export default TimeSeriesChart;
