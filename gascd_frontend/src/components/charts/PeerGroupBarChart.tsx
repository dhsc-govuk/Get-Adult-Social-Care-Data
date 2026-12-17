'use client';
import React from 'react';
import PeerGroupChartContent from './peer-group/PeerGroupChartContent';
import PeerGroupChartHeader from './peer-group/PeerGroupChartHeader';
import { PeerGroupBarChartProps } from './peer-group/types';
import { METRICS, metricFormat, MetricId } from '@/config/metrics';
import SourceNote from '@/components/common/source-note/SourceNote';

// Presentational: peer/custom-group data is fetched once at page level (see
// peer-group/usePeerGroupData.ts) and shared with the Table and Download tabs.
const PeerGroupBarChart: React.FC<PeerGroupBarChartProps> = ({
  laCode,
  laName,
  metric,
  currentLaValue,
  nationalAverageValue,
  regionalAverageValue,
  peerData,
  loading,
  error,
  metricDescription,
  figureTitle,
  figureNumber = 1,
  comparatorControl,
  comparatorLabel,
  dateLabel,
  comparisonSummary,
  comparatorAverageLabel,
  comparatorIsRegion,
  regionalAverageLabel,
  nationalAverageLabel,
  nhsPeerGroupAverageLabel,
  sourceText,
  barDetails,
  xAxisRange,
}) => {
  const format = metricFormat(metric);

  if (!laCode || laCode === 'Loading...' || laCode === 'undefined') {
    return <p className="govuk-body">Loading...</p>;
  }

  return (
    <div>
      <PeerGroupChartHeader
        laName={laName}
        metricDescription={metricDescription}
        figureTitle={figureTitle}
        figureNumber={figureNumber}
        comparatorControl={comparatorControl}
        comparatorLabel={comparatorLabel}
        dateLabel={dateLabel}
        comparisonSummary={comparisonSummary}
      />
      {loading && <p className="govuk-body">Loading...</p>}
      {/* The chart benchmarks the user's own LA against the comparator group,
          so it is only complete once both the comparator data and the LA's
          own value have resolved. The LA value can be missing for a single
          metric even when the page-level request succeeded (the metric-data
          route skips metrics whose upstream call failed, and the API omits
          locations with no data), so this is checked per chart. */}
      {!loading && (error || !peerData || currentLaValue === null) && (
        <p className="govuk-body">Data not available</p>
      )}
      {!loading && !error && peerData && currentLaValue !== null && (
        <PeerGroupChartContent
          laName={laName}
          currentLaValue={currentLaValue}
          nationalAverageValue={nationalAverageValue}
          regionalAverageValue={regionalAverageValue}
          peerData={peerData}
          ownLaCode={laCode}
          comparatorAverageLabel={comparatorAverageLabel}
          comparatorIsRegion={comparatorIsRegion}
          regionalAverageLabel={regionalAverageLabel}
          nationalAverageLabel={nationalAverageLabel}
          nhsPeerGroupAverageLabel={nhsPeerGroupAverageLabel}
          valueSuffix={format === 'percentage' ? '%' : ''}
          currency={format === 'currency'}
          sourceText={
            sourceText ?? (
              <>
                Source: {METRICS[metric as MetricId].source}
                <SourceNote source={METRICS[metric as MetricId].source} />
              </>
            )
          }
          barDetails={barDetails}
          xAxisRange={xAxisRange}
        />
      )}
    </div>
  );
};

export default PeerGroupBarChart;
