import { COMPARATOR_AVERAGE_LOCATION_TYPE } from '@/components/charts/peer-group/constants';
import React, { Ref } from 'react';
import { Indicator } from '@/data/interfaces/Indicator';
import TableService from '@/services/Table/TableService';
import { MetricRowProps, resolveMetricRows } from './metricRows';
import SourceNote from '@/components/common/source-note/SourceNote';

type DataTableProps = MetricRowProps & {
  caption?: React.ReactNode;
  columnHeaders: Object;
  metricColumnName?: string;
  data: Indicator[];
  showCareProvider: boolean;
  careProviderMedianMetrics?: Record<string, string>;
  totalsRows?: string[];
  last_updated?: string;
  children?: React.ReactNode;
  showAverageLabel?: boolean;
  tableref?: Ref<HTMLTableElement>;
};

const getCareProviderKey = (
  key: string,
  careProviderMedianMetrics?: Record<string, string>
): string => {
  return careProviderMedianMetrics ? careProviderMedianMetrics[key] : ' ';
};

const getFormattedDataPoint = (
  data: Indicator[],
  metricId: string,
  locationType: string,
  isPercentage: boolean = false,
  isCurrency: boolean = false,
  showAverageLabel?: boolean
): string => {
  const foundMetric = data.find(
    (metric) =>
      metric.metric_id === metricId && metric.location_type === locationType
  );

  if (
    foundMetric &&
    foundMetric.data_point !== null &&
    !isNaN(Number(foundMetric.data_point))
  ) {
    return TableService.formatDataPoint(Number(foundMetric.data_point), {
      isPercentage,
      isCurrency,
      showAverageLabel,
    });
  } else if (data && data.length) {
    // data exists but we couldn't find a matching value
    return '--';
  } else {
    // Data is not actually available, so we assume we're loading
    return 'Loading...';
  }
};

const SubCatergoryTable: React.FC<DataTableProps> = ({
  caption,
  columnHeaders,
  metricColumnName,
  metrics,
  rowHeaders: rowHeadersProp,
  data,
  showCareProvider,
  careProviderMedianMetrics,
  percentageRows: percentageRowsProp,
  currency: currencyProp = false,
  totalsRows,
  children,
  source: sourceProp,
  showAverageLabel = false,
  tableref = undefined,
}) => {
  const { rowHeaders, percentageRows, currency, source } = resolveMetricRows({
    metrics,
    rowHeaders: rowHeadersProp,
    percentageRows: percentageRowsProp,
    currency: currencyProp,
    source: sourceProp,
  });
  const comparatorLabel = (columnHeaders as { ComparatorLabel?: string | null })
    .ComparatorLabel;
  const showComparatorAverage =
    comparatorLabel !== undefined &&
    comparatorLabel !== null &&
    comparatorLabel !== '';

  const columnClass = (columnIndex: number) => {
    if (columnIndex === 0) {
      return 'govuk-table__header govuk-!-width-one-third scrollable-table__header';
    } else {
      return 'govuk-table__header govuk-table__cell--numeric scrollable-table__header';
    }
  };
  return (
    <div>
      <div className="moj-scrollable-pane" role="region">
        <table className="govuk-table" ref={tableref}>
          {caption && (
            <caption className="govuk-table__caption govuk-table__caption--s">
              {caption}
            </caption>
          )}
          <thead className="govuk-table__head">
            <tr className="govuk-table__row">
              <th key="0" scope="col" className={columnClass(0)}>
                {metricColumnName}
              </th>
              {[
                ...(showCareProvider ? ['CPLabel'] : []),
                'LALabel',
                ...(showComparatorAverage
                  ? ['ComparatorLabel']
                  : ['RegionLabel']),
                'CountryLabel',
              ]
                .filter(
                  (key) =>
                    (
                      columnHeaders as Record<string, string | null | undefined>
                    )[key] !== undefined &&
                    (
                      columnHeaders as Record<string, string | null | undefined>
                    )[key] !== null &&
                    (
                      columnHeaders as Record<string, string | null | undefined>
                    )[key] !== ''
                )
                .map((columnKey, columnIndex) => (
                  <th
                    key={columnKey + 1}
                    scope="col"
                    className={columnClass(columnIndex + 1)}
                  >
                    {
                      (
                        columnHeaders as Record<
                          string,
                          string | null | undefined
                        >
                      )[columnKey]
                    }
                  </th>
                ))}
            </tr>
          </thead>
          <tbody className="govuk-table__body">
            {Object.entries(rowHeaders).map(([key, value]) => (
              <tr
                key={key}
                className={
                  totalsRows?.includes(key) && totalsRows[0] !== key
                    ? 'table_totals-row'
                    : ''
                }
              >
                {totalsRows?.includes(key) ? (
                  <th
                    scope="row"
                    className="govuk-table__cell govuk-!-font-weight-bold scrollable-table__header"
                  >
                    {totalsRows?.includes(key) && totalsRows[0] !== key && (
                      <br />
                    )}
                    {value}
                  </th>
                ) : (
                  <th
                    scope="row"
                    className="govuk-table__cell table-indent govuk-!-font-weight-regular"
                  >
                    {value}
                  </th>
                )}
                {showCareProvider && (
                  <td className="govuk-table__cell govuk-table__cell--numeric">
                    {totalsRows?.includes(key) && totalsRows[0] !== key && (
                      <br />
                    )}
                    {getFormattedDataPoint(
                      data,
                      getCareProviderKey(key, careProviderMedianMetrics),
                      'CareProviderLocation',
                      percentageRows?.some((item) => item === key) ?? false,
                      currency
                    )}
                  </td>
                )}
                <td className="govuk-table__cell govuk-table__cell--numeric">
                  {totalsRows?.includes(key) && totalsRows[0] !== key && <br />}
                  {getFormattedDataPoint(
                    data,
                    key,
                    'LA',
                    percentageRows?.some((item) => item === key) ?? false,
                    currency,
                    showAverageLabel
                  )}
                </td>
                {showComparatorAverage && (
                  <td className="govuk-table__cell govuk-table__cell--numeric">
                    {totalsRows?.includes(key) && totalsRows[0] !== key && (
                      <br />
                    )}
                    {getFormattedDataPoint(
                      data,
                      key,
                      COMPARATOR_AVERAGE_LOCATION_TYPE,
                      percentageRows?.some((item) => item === key) ?? false,
                      currency,
                      showAverageLabel
                    )}
                  </td>
                )}
                {!showComparatorAverage && (
                  <td className="govuk-table__cell govuk-table__cell--numeric">
                    {totalsRows?.includes(key) && totalsRows[0] !== key && (
                      <br />
                    )}
                    {getFormattedDataPoint(
                      data,
                      key,
                      'Regional',
                      percentageRows?.some((item) => item === key) ?? false,
                      currency,
                      showAverageLabel
                    )}
                  </td>
                )}
                <td className="govuk-table__cell govuk-table__cell--numeric">
                  {totalsRows?.includes(key) && totalsRows[0] !== key && <br />}
                  {getFormattedDataPoint(
                    data,
                    key,
                    'National',
                    percentageRows?.some((item) => item === key) ?? false,
                    currency,
                    showAverageLabel
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {children}
      <p className="govuk-body govuk-!-margin-bottom-0">
        Source: {source}
        <SourceNote source={source} />
      </p>
    </div>
  );
};

export default SubCatergoryTable;
