'use client';

import { TOPICS, topicBreadcrumbs } from '@/config/topics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User, useSession } from '@/lib/auth-client';
import { withBasePath } from '@/lib/basePath';
import Layout from '@/components/common/layout/Layout';
import DataBox from '@/components/data-components/DataBox';
import DataTabs from '@/components/data-components/DataTabs';
import DataIndicatorDetailsList from '@/components/data-components/DataIndicatorDetailsList';
import DataLinkCard from '@/components/data-components/DataLinkCard';
import LocalMarketInformation from '@/components/data-components/LocalMarketInformation';
import BackToTop from '@/components/data-components/BackToTop';
import RelatedDataList from '@/components/data-components/RelatedDataList';
import DataTable from '@/components/tables/table';
import PeerGroupTable from '@/components/tables/PeerGroupTable';
import ConditionalText from '@/components/common/conditional-text/ConditionalText';
import DownloadTableDataCSVLink from '@/components/metric-components/download-table-data-csv-link/DownloadTableDataCSVLink';
import TimeSeriesChart, {
  DataPoint,
  Series,
} from '@/components/charts/TimeSeriesChart';
import { lastMonths, missingDataNote } from '@/utils/timeseries';
import FilterRadioGroup from '@/components/filters/FilterRadioGroup';
import { useFilterSync } from '@/components/filters/useFilterSync';
import SectionControls from '@/components/data-components/SectionControls';
import NhsPeerGroupDetails from '@/components/data-components/NhsPeerGroupDetails';
import { IndicatorQuery } from '@/data/interfaces/IndicatorQuery';
import { LocationNames } from '@/data/interfaces/LocationNames';
import { Indicator } from '@/data/interfaces/Indicator';
import TableService from '@/services/Table/TableService';
import IndicatorService from '@/services/indicator/IndicatorService';
import AnalyticsService from '@/services/analytics/analyticsService';
import PeerGroupBarChart from '@/components/charts/PeerGroupBarChart';
import ComparatorGroupSelect from '@/components/charts/peer-group/ComparatorGroupSelect';
import ComparatorGroupBuilder from '@/components/charts/peer-group/ComparatorGroupBuilder';
import {
  isRegionSelection,
  useComparatorGroups,
} from '@/components/charts/peer-group/useComparatorGroups';
import { usePeerGroupData } from '@/components/charts/peer-group/usePeerGroupData';
import { useAllLocalAuthorities } from '@/components/charts/peer-group/useAllLocalAuthorities';
import { NHS_PEER_GROUP_AVERAGE_LABEL } from '@/components/charts/peer-group/constants';
import { ComparatorSelection } from '@/components/charts/peer-group/types';
import { mergeComparatorAverage } from '@/components/charts/peer-group/mergeComparatorAverage';
import LocationService from '@/services/location/locationService';
import IndicatorFetchService from '@/services/indicator/IndicatorFetchService';
import { ALLOWED_CP_USER_TYPES } from '@/constants';
import { METRICS, MetricId, metricLabels, SOURCES } from '@/config/metrics';
import { locationValues } from '@/helpers/locationComparison';

const BED_TYPE_ROWS: MetricId[] = [
  'bedcount_per_hundred_thousand_adults_total',
  'bedcount_per_hundred_thousand_adults_community_care',
  'bedcount_per_hundred_thousand_adults_dementia_nursing',
  'bedcount_per_hundred_thousand_adults_dementia_residential',
  'bedcount_per_hundred_thousand_adults_general_nursing',
  'bedcount_per_hundred_thousand_adults_general_residential',
  'bedcount_per_hundred_thousand_adults_learning_disability_nursing',
  'bedcount_per_hundred_thousand_adults_learning_disability_residential',
  'bedcount_per_hundred_thousand_adults_mental_health_nursing',
  'bedcount_per_hundred_thousand_adults_mental_health_residential',
  'bedcount_per_hundred_thousand_adults_transitional',
  'bedcount_per_hundred_thousand_adults_ypd_young_physically_disabled',
];
// The six grouped categories from the design
const GROUPED_BED_TYPE_ROWS: MetricId[] = [
  'bedcount_per_hundred_thousand_adults_total',
  'bedcount_per_hundred_thousand_adults_grp_older_people_and_dementia',
  'bedcount_per_hundred_thousand_adults_grp_learning_disability',
  'bedcount_per_hundred_thousand_adults_grp_mental_health',
  'bedcount_per_hundred_thousand_adults_grp_young_physically_disabled',
  'bedcount_per_hundred_thousand_adults_grp_community_care_and_transitional',
];

const CARE_HOME_RESIDENTIAL_CATEGORY = 'residential';

// Time period options for the bed numbers over time chart, by number of months
const TREND_PERIOD_OPTIONS: Record<string, string> = {
  '3': '3 months',
  '6': '6 months',
  '12': '12 months',
  '24': '24 months',
  all: 'All available data',
};
const DEFAULT_TREND_PERIOD = '12';

const showCPLevelData = (user: User | null | undefined) => {
  return (
    (user &&
      ALLOWED_CP_USER_TYPES.includes(user.locationType || '') &&
      // Case-insensitive: the data API returns categories like 'Residential'
      user.selectedLocationCategory?.toLowerCase() ===
        CARE_HOME_RESIDENTIAL_CATEGORY) ||
    false
  );
};

export default function ProvisionAndOccupancyPage() {
  const { data: session } = useSession();
  const tableref1 = useRef<HTMLTableElement>(null);
  const tableref2 = useRef<HTMLTableElement>(null);
  const tableref3 = useRef<HTMLTableElement>(null);
  const tableref4 = useRef<HTMLTableElement>(null);
  const tableref5 = useRef<HTMLTableElement>(null);
  const tableref6 = useRef<HTMLTableElement>(null);
  const tableref7 = useRef<HTMLTableElement>(null);

  const [visibleCareProviderMetricIds1, setVisibleCareProviderMetricIds1] =
    useState<string[]>([]);
  const [numbersTableMetricId, setNumbersTableMetricId] = useState<string>(
    'bedcount_per_hundred_thousand_adults_total'
  );
  const [numbersTableFilterName, setNumbersTableFilterName] =
    useState<string>('');
  const [typesChartFilterName, setTypesChartFilterName] = useState<string>('');
  // location variables
  const [locationNamesCP, setLocationNamesCP] = useState<LocationNames>({
    CPLabel: 'Loading...',
    LALabel: 'Loading...',
    RegionLabel: 'Loading...',
    CountryLabel: 'Loading...',
  } as LocationNames);
  const [locationNamesWithAverageLabels, setLocationNamesWithAverageLabels] =
    useState<LocationNames>({
      CPLabel: 'Loading...',
      LALabel: 'Loading...',
      RegionLabel: 'Loading...',
      CountryLabel: 'Loading...',
    } as LocationNames);
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [CPLocationId, setCPLocationId] = useState<string>();
  const [lasForRegion, setLasForRegion] = useState<string[]>();
  const [laIdsForRegion, setLaIdsForRegion] = useState<string[]>();

  // full data sets
  const [finalCpData, setFinalCpData] = useState<Indicator[]>([]);
  const [latestBedTypeData, setLatestBedTypeData] = useState<Indicator[]>([]);
  const [bedTypeOverTimeData, setBedTypeOverTimeData] = useState<Indicator[]>(
    []
  );
  const [bedNumbersData, setBedNumbersData] = useState<Indicator[]>([]);

  // data queries
  const [careProviderDataQuery1, setCareProviderData1Query] =
    useState<IndicatorQuery>({
      metric_ids: [],
      location_ids: [],
    });
  const [careProviderDataQuery2, setCareProviderData2Query] =
    useState<IndicatorQuery>({
      metric_ids: [],
      location_ids: [],
    });

  const [careHomeBedNumbersDataQuery, setCareHomeBedNumbersDataQuery] =
    useState<IndicatorQuery>({
      metric_ids: [],
      location_ids: [],
    });

  const [careHomeBedTypesDataQuery, setCareHomeBedTypesDataQuery] =
    useState<IndicatorQuery>({
      metric_ids: [],
      location_ids: [],
    });

  const [
    careHomeBedTypesOverTimeDataQuery,
    setCareHomeBedTypesOverTimeDataQuery,
  ] = useState<IndicatorQuery>({
    metric_ids: [],
    location_ids: [],
  });

  // Filters stay keyed by the 18+ code; each section swaps in its population
  type Population = 'adults' | '18_64' | '65over';
  const POPULATION_OPTIONS: Record<Population, string> = {
    adults: 'Total adult population (18+)',
    '18_64': 'Working Age Population (18\u201364)',
    '65over': '65+ Adult Population',
  };
  const POPULATION_DESCRIPTIONS: Record<Population, string> = {
    adults: 'adult population (18+)',
    '18_64': 'working age adult population (18\u201364)',
    '65over': 'adult population aged 65+',
  };
  const POPULATIONS = Object.keys(POPULATION_OPTIONS) as Population[];
  const withPopulation = (metricId: string, population: Population) =>
    metricId.replace(
      'bedcount_per_hundred_thousand_adults_',
      `bedcount_per_hundred_thousand_${population}_`
    );
  const inEveryPopulation = (metricIds: string[]) =>
    POPULATIONS.flatMap((population) =>
      metricIds.map((metricId) => withPopulation(metricId, population))
    );
  const [numbersPopulation, setNumbersPopulation] =
    useState<Population>('adults');
  const [typesPopulation, setTypesPopulation] = useState<Population>('adults');
  const [groupedPopulation, setGroupedPopulation] =
    useState<Population>('adults');
  const [groupedTablePopulation, setGroupedTablePopulation] =
    useState<Population>('adults');
  const [trendPeriod, setTrendPeriod] = useState(DEFAULT_TREND_PERIOD);
  const numbersMetricId = withPopulation(
    numbersTableMetricId,
    numbersPopulation
  );

  // headers for tables and charts
  const bedTypeRowHeadersDefault = metricLabels(BED_TYPE_ROWS);

  const groupedBedTypeRowHeadersDefault = metricLabels(GROUPED_BED_TYPE_ROWS);

  type BedTypeSelection = { metric_id: string; filter_bedtype: string };
  const ALL_BED_TYPES: BedTypeSelection = {
    metric_id: 'bedcount_per_hundred_thousand_adults_total',
    filter_bedtype: 'All bed types',
  };
  // "Care home bed types (grouped by bed type)" is a separate metric from
  // "Care home bed types" above it, so it keeps its own filter selection.
  const [groupedBedType, setGroupedBedType] =
    useState<BedTypeSelection>(ALL_BED_TYPES);

  const bedTypeRowHeaders = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(bedTypeRowHeadersDefault)
          .sort(([, a], [, b]) => a.localeCompare(b))
          .map(([metricId, label]) => [
            withPopulation(metricId, typesPopulation),
            label,
          ])
      ),
    [typesPopulation]
  );

  const bedTypesChartFilterName = groupedBedType.filter_bedtype;
  const bedTypesChartDisplayId = withPopulation(
    groupedBedType.metric_id,
    groupedPopulation
  );

  const bedTypeChartHeaderDefault = {
    metric_id: 'bedcount_per_hundred_thousand_adults_total',
    filter_bedtype: 'All bed types',
  };

  const GROUPED_TYPE_FILTER_KEY = 'grouped-type-table-metrics';

  const [bedNumberRowHeaders, setBedNumberRowHeaders] = useState<Object[]>([]);

  // metric ids
  // Beds per care home is benchmarked against the comparator group: the
  // group's average is added alongside the true regional value.
  const BEDS_PER_CARE_HOME_METRIC = 'median_bed_count_total';
  const OCCUPANCY_METRIC = 'median_occupancy_total';
  // This page resolves locations with careProvider: false, so the ids are
  // ['Indicator', la, region, country] - the local authority is at index 1.
  const laCode = locationIds[1];
  const metricPage = 'provision-and-occupancy';

  const {
    groups,
    selection,
    setSelection,
    saveGroup,
    updateGroup,
    deleteGroup,
  } = useComparatorGroups();
  const [builderState, setBuilderState] = useState<{
    idPrefix: string;
    editingGroupId?: string;
  } | null>(null);
  const [builderError, setBuilderError] = useState<string | null>(null);
  const {
    dataByMetric,
    loading: chartLoading,
    error: chartError,
  } = usePeerGroupData(
    laCode,
    [BEDS_PER_CARE_HOME_METRIC, OCCUPANCY_METRIC, numbersMetricId],
    selection,
    groups
  );
  // Both bed types sections benchmark several metrics at once (one per bed
  // type on show, plus whichever type the grouped chart is showing). They
  // share one deduped fetch - the two tables draw from the same twelve bed
  // type metrics - kept separate from the charts above so a change to a bed
  // type filter does not blank them while the new comparator values load.
  const groupedTableRowHeaders = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(groupedBedTypeRowHeadersDefault).map(
          ([metricId, label]) => [
            withPopulation(metricId, groupedTablePopulation),
            label,
          ]
        )
      ),
    [groupedTablePopulation]
  );

  const bedTypesComparatorMetricIds = useMemo(
    () =>
      Array.from(
        new Set([
          bedTypesChartDisplayId,
          ...Object.keys(bedTypeRowHeaders),
          ...Object.keys(groupedTableRowHeaders),
        ])
      ),
    [bedTypesChartDisplayId, bedTypeRowHeaders, groupedTableRowHeaders]
  );

  const {
    dataByMetric: bedTypesDataByMetric,
    loading: bedTypesChartLoading,
    error: bedTypesChartError,
  } = usePeerGroupData(laCode, bedTypesComparatorMetricIds, selection, groups);

  const { authorities, error: authoritiesError } = useAllLocalAuthorities(
    builderState !== null
  );

  const selectedGroup =
    selection.kind === 'custom'
      ? groups.find((group) => group.id === selection.groupId)
      : undefined;
  const comparatorIsRegion = isRegionSelection(selection);
  const comparatorLabel = selectedGroup
    ? (selectedGroup.comparisonLabel ?? selectedGroup.name)
    : undefined;
  const comparatorAverageLabel = selectedGroup
    ? (selectedGroup.averageLabel ?? `${selectedGroup.name} (average)`)
    : NHS_PEER_GROUP_AVERAGE_LABEL;

  const handleComparatorChange = (newSelection: ComparatorSelection) => {
    setSelection(newSelection);
    setBuilderState(null);
    setBuilderError(null);
    AnalyticsService.trackComparatorChange(newSelection.kind, metricPage);
  };

  const handleGroupSave = async (group: {
    name: string;
    laCodes: string[];
  }) => {
    setBuilderError(null);
    try {
      if (builderState?.editingGroupId) {
        await updateGroup(builderState.editingGroupId, group);
        AnalyticsService.trackComparatorGroupEdit(group.laCodes.length);
      } else {
        await saveGroup(group);
        AnalyticsService.trackComparatorGroupSave(group.laCodes.length);
        AnalyticsService.trackComparatorChange('custom', metricPage);
      }
      setBuilderState(null);
    } catch (error) {
      // Keep the builder open so nothing the user entered is lost
      setBuilderError(
        error instanceof Error
          ? error.message
          : 'Your comparator group could not be saved. Try again.'
      );
    }
  };

  const handleGroupDelete = async () => {
    setBuilderError(null);
    try {
      if (builderState?.editingGroupId) {
        await deleteGroup(builderState.editingGroupId);
        AnalyticsService.trackComparatorGroupDelete();
      }
      setBuilderState(null);
    } catch (error) {
      setBuilderError(
        error instanceof Error
          ? error.message
          : 'The comparator group could not be deleted. Try again.'
      );
    }
  };

  const handleEditToggle = (idPrefix: string) => {
    if (selection.kind !== 'custom') return;
    setBuilderError(null);
    setBuilderState((current) =>
      current?.idPrefix === idPrefix && current.editingGroupId
        ? null
        : { idPrefix, editingGroupId: selection.groupId }
    );
  };

  // Shared explanatory note shown alongside the comparator, matching the other
  // benchmarked pages
  // Each filter is shown in its section's chart and table tabs
  const numbersFilterSync = useFilterSync('numbers-table-metrics');
  const groupedFilterSync = useFilterSync(GROUPED_TYPE_FILTER_KEY);
  const trendsFilterSync = useFilterSync('single-type-chart-metric');

  const renderNumbersFilter = (idPrefix: string) => (
    <FilterRadioGroup
      key={numbersFilterSync.key}
      idPrefix={idPrefix}
      filterType="numbers-table-metrics"
      filterLabel="Bed type"
      filters={bedTypeRowHeadersDefault}
      updateMethod={() => {
        updateNumbersTableMetrics();
        numbersFilterSync.announce();
      }}
    />
  );
  const renderGroupedFilter = (idPrefix: string) => (
    <FilterRadioGroup
      key={groupedFilterSync.key}
      idPrefix={idPrefix}
      filterType={GROUPED_TYPE_FILTER_KEY}
      filterLabel="Bed type"
      filters={groupedBedTypeRowHeadersDefault}
      updateMethod={() => {
        updateGroupedTypesTableMetrics();
        groupedFilterSync.announce();
      }}
    />
  );

  const renderComparatorControl = (
    idPrefix: string,
    // An optional control shown to the right of the comparison group, e.g.
    // the bed type the chart is showing
    extraControl?: React.ReactNode
  ) => {
    const builderOpenHere = builderState?.idPrefix === idPrefix;
    const editingGroup = builderOpenHere
      ? groups.find((group) => group.id === builderState?.editingGroupId)
      : undefined;

    return (
      <>
        <div
          className="dhsc-control-row"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: '1.5rem',
            alignItems: 'flex-start',
          }}
        >
          <ComparatorGroupSelect
            idPrefix={idPrefix}
            selection={selection}
            groups={groups}
            onChange={handleComparatorChange}
            onCreateNew={() => setBuilderState({ idPrefix })}
            onEdit={() => handleEditToggle(idPrefix)}
            builderMode={
              builderOpenHere ? (editingGroup ? 'edit' : 'create') : null
            }
          />
          {extraControl}
        </div>
        {builderOpenHere && (
          <ComparatorGroupBuilder
            key={editingGroup?.id ?? 'create'}
            idPrefix={idPrefix}
            allAuthorities={authorities}
            authoritiesError={authoritiesError}
            ownLaCode={laCode}
            existingNames={groups
              .filter((group) => group.id !== editingGroup?.id)
              .map((group) => group.name)}
            onSave={handleGroupSave}
            onCancel={() => {
              setBuilderState(null);
              setBuilderError(null);
            }}
            mode={editingGroup ? 'edit' : 'create'}
            initialName={editingGroup?.name}
            initialCodes={editingGroup?.laCodes}
            onDelete={editingGroup ? handleGroupDelete : undefined}
            serverError={builderError ?? undefined}
          />
        )}
      </>
    );
  };

  // The bed numbers table keeps its regional LA rows and gains one row for
  // whichever comparator is selected - the NHS peer group or a custom group.
  const COMPARATOR_ROW_ID = 'comparator-average';

  const filteredCareHomeBedNumbersData = useMemo(
    () => bedNumbersData.filter((item) => item.metric_id === numbersMetricId),
    [bedNumbersData, numbersMetricId]
  );
  const filteredCareHomeBedTypesData = useMemo(
    () =>
      latestBedTypeData.filter((item) => item.metric_id in bedTypeRowHeaders),
    [latestBedTypeData, bedTypeRowHeaders]
  );

  const benchmarkedBedNumbersData = useMemo(
    () =>
      mergeComparatorAverage(
        filteredCareHomeBedNumbersData,
        [numbersMetricId],
        dataByMetric,
        COMPARATOR_ROW_ID,
        comparatorIsRegion
      ),
    [
      filteredCareHomeBedNumbersData,
      numbersMetricId,
      dataByMetric,
      comparatorIsRegion,
    ]
  );

  // The care home's own value, for the extra row
  const valueFor = (
    data: Indicator[],
    metricId: string,
    matches: (item: Indicator) => boolean
  ) =>
    data.find((item) => item.metric_id === metricId && matches(item))
      ?.data_point ?? null;
  // The bed numbers data covers every LA in the region, so match by code
  const bedNumbersValues = locationValues(
    benchmarkedBedNumbersData,
    numbersMetricId,
    (item) => item.location_id === laCode
  );

  // Care home bed types: the comparator group's average is added as an extra
  // column beside the region and country, for every bed type on show.
  const benchmarkedCareHomeBedTypesData = useMemo(
    () =>
      mergeComparatorAverage(
        filteredCareHomeBedTypesData,
        Object.keys(bedTypeRowHeaders),
        bedTypesDataByMetric,
        COMPARATOR_ROW_ID,
        comparatorIsRegion
      ),
    [
      filteredCareHomeBedTypesData,
      bedTypeRowHeaders,
      bedTypesDataByMetric,
      comparatorIsRegion,
    ]
  );

  const benchmarkedGroupedTypesData = useMemo(
    () =>
      mergeComparatorAverage(
        latestBedTypeData.filter(
          (item) => item.metric_id in groupedTableRowHeaders
        ),
        Object.keys(groupedTableRowHeaders),
        bedTypesDataByMetric,
        COMPARATOR_ROW_ID,
        comparatorIsRegion
      ),
    [
      latestBedTypeData,
      groupedTableRowHeaders,
      bedTypesDataByMetric,
      comparatorIsRegion,
    ]
  );

  const groupedBedTypesValues = locationValues(
    latestBedTypeData,
    bedTypesChartDisplayId
  );

  // Beside the comparison group, as it changes the rate rather than the rows
  const renderPopulationSelect = (
    idPrefix: string,
    value: Population,
    onChange: (population: Population) => void
  ) => (
    <div className="govuk-form-group">
      <label
        className="govuk-label govuk-!-font-weight-bold"
        htmlFor={`${idPrefix}-population-select`}
      >
        Population
      </label>
      <select
        id={`${idPrefix}-population-select`}
        className="govuk-select"
        value={value}
        onChange={(event) => onChange(event.target.value as Population)}
      >
        {POPULATIONS.map((population) => (
          <option key={population} value={population}>
            {POPULATION_OPTIONS[population]}
          </option>
        ))}
      </select>
    </div>
  );

  const benchmarkedCpData = useMemo(
    () =>
      mergeComparatorAverage(
        finalCpData,
        [BEDS_PER_CARE_HOME_METRIC, OCCUPANCY_METRIC],
        dataByMetric,
        locationIds[2],
        comparatorIsRegion
      ),
    [finalCpData, dataByMetric, locationIds, comparatorIsRegion]
  );
  const occupancyValues = locationValues(benchmarkedCpData, OCCUPANCY_METRIC);

  const careProviderMetricIds1 = ['bedcount_total', 'occupancy_rate_total'];

  useEffect(() => {
    // Set metric ids which are conditional on the user
    if (session?.user) {
      const _visible_ids = showCPLevelData(session?.user)
        ? careProviderMetricIds1
        : careProviderMetricIds1.filter(
            (metricId) => metricId !== 'bedcount_total'
          );
      setVisibleCareProviderMetricIds1(_visible_ids);
      _visible_ids.forEach((metric_id) => {
        AnalyticsService.trackMetricView(metric_id);
      });
    }
  }, [session]);

  const careProviderMetricIds2 = [
    'median_bed_count_total',
    'median_occupancy_total',
  ];
  const careProviderMedianMetrics: Record<string, string> = {
    median_bed_count_total: 'bedcount_total',
    median_occupancy_total: 'occupancy_rate_total',
  };

  const bedTypeMetricIds = [
    'bedcount_per_hundred_thousand_adults_total',
    'bedcount_per_hundred_thousand_adults_community_care',
    'bedcount_per_hundred_thousand_adults_dementia_nursing',
    'bedcount_per_hundred_thousand_adults_dementia_residential',
    'bedcount_per_hundred_thousand_adults_general_nursing',
    'bedcount_per_hundred_thousand_adults_general_residential',
    'bedcount_per_hundred_thousand_adults_learning_disability_nursing',
    'bedcount_per_hundred_thousand_adults_learning_disability_residential',
    'bedcount_per_hundred_thousand_adults_mental_health_nursing',
    'bedcount_per_hundred_thousand_adults_mental_health_residential',
    'bedcount_per_hundred_thousand_adults_transitional',
    'bedcount_per_hundred_thousand_adults_ypd_young_physically_disabled',
  ];

  const bedTypeLatestMetricIds = inEveryPopulation(
    Array.from(
      new Set([
        ...bedTypeMetricIds,
        ...Object.keys(groupedBedTypeRowHeadersDefault),
      ])
    )
  );

  const bedNumberMetricIds = ['bedcount_per_hundred_thousand_adults_total'];

  const breadcrumbs = topicBreadcrumbs(TOPICS.careProvision);

  const trackDefaultMetrics = () => {
    // Track all of the key metrics shown on this page
    // note - does not include filters, which are tracked as separate events
    careProviderMetricIds2.forEach((metric_id) => {
      AnalyticsService.trackMetricView(metric_id);
    });
    bedNumberMetricIds.forEach((metric_id) => {
      AnalyticsService.trackMetricView(metric_id);
    });
  };

  const [chartData, setChartData] = useState<{
    categories: string[];
    values: number[];
  }>({ categories: [], values: [] });

  const updateBarChartData = () => {
    if (!filteredCareHomeBedNumbersData.length) {
      return;
    }
    const data = Object.fromEntries(
      Object.entries(bedNumberRowHeaders).map((header: any) => {
        const datapoints = filteredCareHomeBedNumbersData.filter(
          (item) => item.location_id === header[0]
        );
        const value =
          datapoints.length && datapoints[0].data_point !== null
            ? datapoints[0].data_point
            : 0;
        return [header[1], value];
      })
    );

    const sorted = Object.entries(data).sort(
      (a, b) => (b[1] as number) - (a[1] as number)
    );
    const region = sorted.filter((location) =>
      [locationNamesWithAverageLabels.RegionLabel].includes(location[0])
    );
    const country = sorted.filter((location) =>
      [locationNamesWithAverageLabels.CountryLabel].includes(location[0])
    );
    const localAuthorities = sorted.filter(
      (location) =>
        ![
          locationNamesWithAverageLabels.CountryLabel,
          locationNamesWithAverageLabels.RegionLabel,
        ].includes(location[0])
    );

    const categories = [...country, ...region, ...localAuthorities].map(
      (location) => location[0]
    );
    const values = [...country, ...region, ...localAuthorities].map(
      (location) => location[1] as number
    );

    setChartData({
      categories: categories,
      values: values,
    });
  };

  useEffect(() => {
    updateBarChartData();
  }, [bedNumberRowHeaders, filteredCareHomeBedNumbersData]);

  // Location effects
  useEffect(() => {
    // Get Selected location from user
    const fetchSelectedLocation = async () => {
      const userLocationId = await LocationService.getSelectedLocation();
      if (!userLocationId) {
        // Can't load any data without a valid user location
        return;
      }
      setCPLocationId(userLocationId);
    };
    fetchSelectedLocation();
    trackDefaultMetrics();
  }, []);

  useEffect(() => {
    // Get the location names for the current location
    const fetchLocationNames = async () => {
      if (CPLocationId) {
        try {
          const locationNamesCP = await LocationService.getLocationNames(
            CPLocationId,
            true
          );
          setLocationNamesCP(locationNamesCP);
          setLocationNamesWithAverageLabels({
            CPLabel: locationNamesCP.CPLabel!,
            LALabel: locationNamesCP.LALabel,
            RegionLabel: `${locationNamesCP.RegionLabel} (regional average)`,
            CountryLabel: `${locationNamesCP.CountryLabel} (national average)`,
          });
        } catch (error) {
          console.error('Error fetching location names:', error);
        }
      }
    };
    fetchLocationNames();
  }, [CPLocationId]);

  useEffect(() => {
    // Get location IDs for the selected location
    const fetchLocationIds = async () => {
      if (CPLocationId) {
        try {
          const locationids = await LocationService.getLocationIds(
            CPLocationId,
            false
          );
          setLocationIds(locationids);
        } catch (error) {
          console.error('Error fetching location ids:', error);
        }
      }
    };
    fetchLocationIds();
  }, [CPLocationId]);

  useEffect(() => {
    // Get LA data for the current region
    const fetchLasForRegion = async () => {
      if (locationIds.length) {
        const las = await LocationService.getLasForRegion(locationIds[2]);
        let idArray: string[] = [];

        las.forEach((la: any) => {
          idArray.push(la.la_code);
        });

        setLasForRegion(las);
        setLaIdsForRegion(idArray);

        const map: any = {};
        map[locationIds[3]] = locationNamesWithAverageLabels.CountryLabel;
        map[locationIds[2]] = locationNamesWithAverageLabels.RegionLabel;
        las.map((item: any) => (map[item.la_code] = item.la_name));
        setBedNumberRowHeaders(map);
      }
    };
    fetchLasForRegion();
  }, [locationIds, locationNamesWithAverageLabels]);

  // Data fetching effects
  useEffect(() => {
    // Set up the basic metric queries
    if (CPLocationId && visibleCareProviderMetricIds1.length) {
      setCareProviderData1Query(() => ({
        metric_ids: visibleCareProviderMetricIds1,
        location_ids: [CPLocationId],
      }));
    }
    if (locationIds.length) {
      setCareProviderData2Query(() => ({
        metric_ids: careProviderMetricIds2,
        location_ids: locationIds,
      }));
      setCareHomeBedTypesDataQuery(() => ({
        metric_ids: bedTypeLatestMetricIds,
        location_ids: locationIds,
      }));
      setCareHomeBedTypesOverTimeDataQuery(() => ({
        metric_ids: bedTypeMetricIds,
        location_ids: [locationIds[1]],
        query_type: 'LATimeseriesQuery',
      }));
    }
    if (laIdsForRegion?.length) {
      setCareHomeBedNumbersDataQuery({
        metric_ids: inEveryPopulation(bedTypeMetricIds),
        location_ids: [locationIds[3], locationIds[2], ...laIdsForRegion],
        query_type: 'RegionQuery',
      });
    }
  }, [
    CPLocationId,
    locationIds,
    laIdsForRegion,
    visibleCareProviderMetricIds1,
  ]);

  useEffect(() => {
    // Fetch all metric data based on set queries
    const fetchCareProviderData = async () => {
      if (!CPLocationId || !locationIds) return;
      try {
        if (
          careProviderDataQuery1.location_ids.length &&
          careProviderDataQuery2.location_ids.length
        ) {
          const CPData: Indicator[] = await IndicatorFetchService.getData(
            careProviderDataQuery1
          );
          const CPData2: Indicator[] = await IndicatorFetchService.getData(
            careProviderDataQuery2
          );
          const comboData: Indicator[] = [...CPData, ...CPData2];
          const filteredCPData = TableService.filterDate(comboData);
          setFinalCpData(filteredCPData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchCareProviderData();
  }, [careProviderDataQuery1, careProviderDataQuery2]);

  useEffect(() => {
    const careHomeBedTypesData = async () => {
      if (!CPLocationId || !locationIds) return;
      try {
        if (careHomeBedTypesDataQuery.location_ids.length) {
          const bedTypeData: Indicator[] = await IndicatorFetchService.getData(
            careHomeBedTypesDataQuery
          );
          const filteredBedTypeData = TableService.filterDate(bedTypeData);
          setLatestBedTypeData(filteredBedTypeData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    careHomeBedTypesData();
  }, [careHomeBedTypesDataQuery]);

  useEffect(() => {
    const careHomeBedTypesOverTimeData = async () => {
      if (!CPLocationId || !locationIds) return;
      try {
        if (careHomeBedTypesOverTimeDataQuery.location_ids.length) {
          const bedTypeOverTimeData: Indicator[] =
            await IndicatorFetchService.getData(
              careHomeBedTypesOverTimeDataQuery
            );
          setBedTypeOverTimeData(bedTypeOverTimeData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    careHomeBedTypesOverTimeData();
  }, [careHomeBedTypesOverTimeDataQuery]);

  useEffect(() => {
    const careHomeBedNumbersData = async () => {
      if (!CPLocationId || !locationIds) return;
      try {
        if (careHomeBedNumbersDataQuery.location_ids.length) {
          const bedNumberData: Indicator[] =
            await IndicatorFetchService.getData(careHomeBedNumbersDataQuery);
          const bedNumbersData = TableService.filterDate(bedNumberData);
          setBedNumbersData(bedNumbersData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    careHomeBedNumbersData();
  }, [careHomeBedNumbersDataQuery]);

  // FilterRadioGroup stores one { metric_id, filter_bedtype }; anything else
  // (including a selection left over from when these were checkboxes) falls
  // back to the default.
  const readStoredBedTypeFilter = (
    key: string,
    options: Record<string, string>
  ): BedTypeSelection => {
    const fallback = ALL_BED_TYPES;
    const storedData = localStorage.getItem(key);
    if (!storedData) return fallback;
    try {
      const parsed = JSON.parse(storedData);
      return parsed && !Array.isArray(parsed) && parsed.metric_id in options
        ? (parsed as BedTypeSelection)
        : fallback;
    } catch (error) {
      console.error(error);
      return fallback;
    }
  };

  useEffect(() => {
    updateGroupedTypesTableMetrics();
  }, [latestBedTypeData]);

  const updateGroupedTypesTableMetrics = () => {
    setGroupedBedType(
      readStoredBedTypeFilter(
        GROUPED_TYPE_FILTER_KEY,
        groupedBedTypeRowHeadersDefault
      )
    );
  };

  useEffect(() => {
    updateNumbersTableMetrics();
  }, [bedNumbersData]);

  const updateNumbersTableMetrics = () => {
    // Set up filterable metric queries for the numbers table
    const storedData = localStorage.getItem('numbers-table-metrics');
    if (storedData) {
      const parsedData = JSON.parse(storedData);
      if (parsedData) {
        const id = parsedData.metric_id;
        const name = parsedData.filter_bedtype;
        setNumbersTableFilterName(name);
        setNumbersTableMetricId(id);
        AnalyticsService.trackMetricView(id);
      }
    } else {
      setNumbersTableFilterName('All bed types');
      setNumbersTableMetricId('bedcount_per_hundred_thousand_adults_total');
    }
  };

  useEffect(() => {
    updateTypesChartMetrics();
  }, [bedTypeOverTimeData, trendPeriod]);

  const [timeData, setTimedata] = useState<Series[]>([]);
  // The dates in the chosen time period, which the heading and note describe
  const shownBedTypeData = timeData[0]?.data ?? [];
  const bedTypesMissingDataNote = missingDataNote(shownBedTypeData);
  // Generate time series chart data
  const updateTypesChartMetrics = () => {
    if (!bedTypeOverTimeData.length) return;

    const storedData = localStorage.getItem('single-type-chart-metric');
    let header = bedTypeChartHeaderDefault;
    if (storedData) {
      const filter = JSON.parse(storedData);
      header = filter;
      setTypesChartFilterName(header.filter_bedtype);
    } else {
      setTypesChartFilterName('All bed types');
    }
    // Make some time series data based on the bed type row headers
    let series: Series[] = createTimeSeries(header);
    setTimedata(series);
  };

  const createTimeSeries = (header: any) => {
    let series: Series[] = [];

    const metric_id = header.metric_id;
    const name = header.filter_bedtype;
    // Filter to the current metric ID, for the LA only
    const metric_items = bedTypeOverTimeData.filter(
      (item) => item.metric_id === metric_id
    );

    // Turn into the correct time series format
    const values: DataPoint[] = metric_items.map((item) => {
      return {
        date: IndicatorService.parseDate(item).toISOString(),
        value: item.data_point,
      };
    });
    // Sort by date
    values.sort((a, b) => {
      if (a.date > b.date) {
        return 1;
      } else {
        return -1;
      }
    });
    series.push({
      name: name,
      data:
        trendPeriod === 'all'
          ? values
          : lastMonths(values, Number(trendPeriod)),
    });
    return series;
  };

  return (
    <Layout
      title="Provision and occupancy"
      autoSpaceMainContent={false}
      showLoginInformation={true}
      currentPage="provision-and-occupancy"
      breadcrumbs={breadcrumbs}
    >
      <div className="govuk-grid-row">
        <div className="govuk-grid-column-full">
          <h1 className="govuk-heading-xl">
            Care home beds and occupancy levels
          </h1>
          <p className="govuk-body-l">
            Provision and capacity data for care homes, including local,
            regional and national statistics.
          </p>
          <h2 className="govuk-heading-l govuk-!-margin-top-9">
            Data overview
          </h2>
        </div>
      </div>
      <DataBox
        dataTitle="Beds per care home"
        dataInfo={
          <p className="govuk-body-m">
            Find out{' '}
            <a
              href={withBasePath(METRICS.median_bed_count_total.helpUrl)}
              className="govuk-link"
            >
              how number of adult social care beds in a care provider location
              are calculated
            </a>
            .
          </p>
        }
      >
        <DataTabs
          id="3"
          sharingMetricIds={[
            ...careProviderMetricIds1,
            ...careProviderMetricIds2,
          ]}
          table={
            <>
              <SectionControls
                comparator={renderComparatorControl('comparator-table-3')}
              />
              <DataTable
                metrics={['median_bed_count_total']}
                tableref={tableref3}
                caption={
                  <>
                    Table 1: care home bed numbers –{' '}
                    {session && showCPLevelData(session.user)
                      ? locationNamesCP.CPLabel + ','
                      : ''}{' '}
                    {locationNamesCP.LALabel}{' '}
                    <abbr title="local authority">LA</abbr>,{' '}
                    {comparatorAverageLabel} and national average,{' '}
                    {IndicatorService.getMostRecentDate(finalCpData)}
                  </>
                }
                columnHeaders={{
                  ...locationNamesWithAverageLabels,
                  ComparatorLabel: comparatorAverageLabel,
                }}
                data={benchmarkedCpData}
                showCareProvider={showCPLevelData(session?.user)}
                careProviderMedianMetrics={careProviderMedianMetrics}
                showAverageLabel={true}
              ></DataTable>
            </>
          }
          download={
            <>
              <DownloadTableDataCSVLink
                tableref={tableref3}
                filename="care_home_bed_numbers_and_occupancy.csv"
                xLabel=""
                downloadType="care home bed numbers and occupancy levels"
              />
            </>
          }
        />
      </DataBox>
      <DataBox
        dataTitle="Care home bed numbers"
        dataInfo={
          <>
            Find out{' '}
            <a
              href={withBasePath(
                METRICS.bedcount_per_hundred_thousand_adults_total.helpUrl
              )}
              className="govuk-link"
            >
              how the number of adult social care beds per 100,000 adult
              population is calculated
            </a>
            .
            <NhsPeerGroupDetails />
          </>
        }
      >
        <DataTabs
          id="1"
          sharingMetricIds={bedTypeMetricIds}
          chart={
            <>
              <PeerGroupBarChart
                laCode={laCode}
                laName={locationNamesCP.LALabel}
                metric={numbersTableMetricId}
                currentLaValue={bedNumbersValues.la}
                nationalAverageValue={bedNumbersValues.national}
                regionalAverageValue={bedNumbersValues.regional}
                regionalAverageLabel={`${locationNamesCP.RegionLabel} (regional average)`}
                peerData={dataByMetric[numbersMetricId] ?? null}
                loading={chartLoading}
                error={chartError}
                comparatorControl={
                  <SectionControls
                    comparator={renderComparatorControl('comparator-chart-1')}
                    extraControls={renderPopulationSelect(
                      'comparator-chart-1',
                      numbersPopulation,
                      setNumbersPopulation
                    )}
                    filters={renderNumbersFilter('chart-1')}
                  />
                }
                comparatorLabel={comparatorLabel}
                comparatorAverageLabel={comparatorAverageLabel}
                comparatorIsRegion={comparatorIsRegion}
                metricDescription={`care home bed numbers per 100,000 ${POPULATION_DESCRIPTIONS[numbersPopulation]} (${numbersTableFilterName.toLowerCase()})`}
                figureTitle={`Care home bed numbers per 100,000 ${POPULATION_DESCRIPTIONS[numbersPopulation]} (${numbersTableFilterName.toLowerCase()})`}
                figureNumber={1}
                // Names every series, as the table caption does
                comparisonSummary={`${locationNamesCP.LALabel}, ${comparatorAverageLabel}${comparatorIsRegion ? '' : `, ${locationNamesCP.RegionLabel} regional average`} and national average`}
                dateLabel={IndicatorService.getMostRecentDate(bedNumbersData)}
              />
              <p className="govuk-body">
                Note: small numbers have been suppressed and will appear as zero
              </p>
            </>
          }
          table={
            <>
              <SectionControls
                comparator={renderComparatorControl('comparator-table-1')}
                extraControls={renderPopulationSelect(
                  'comparator-table-1',
                  numbersPopulation,
                  setNumbersPopulation
                )}
                filters={renderNumbersFilter('table-1')}
              />
              <PeerGroupTable
                tableref={tableref1}
                metric={numbersTableMetricId}
                caption={
                  <>
                    Table 2a: care home bed numbers per 100,000{' '}
                    {POPULATION_DESCRIPTIONS[numbersPopulation]} (
                    {numbersTableFilterName.toLowerCase()}) &ndash;{' '}
                    {locationNamesCP.LALabel}{' '}
                    <abbr title="local authority">LA</abbr> and its comparison
                    group, {comparatorAverageLabel}
                    {comparatorIsRegion
                      ? ' '
                      : `, ${locationNamesCP.RegionLabel} regional average `}
                    and national average,{' '}
                    {IndicatorService.getMostRecentDate(bedNumbersData)}
                  </>
                }
                valueHeader={`Care home beds per 100,000 ${POPULATION_DESCRIPTIONS[numbersPopulation]}`}
                laCode={laCode}
                laName={locationNamesCP.LALabel}
                currentLaValue={bedNumbersValues.la}
                regionalAverageLabel={`${locationNamesCP.RegionLabel} (regional average)`}
                regionalAverageValue={bedNumbersValues.regional}
                nationalAverageValue={bedNumbersValues.national}
                peerData={dataByMetric[numbersMetricId] ?? null}
                loading={chartLoading}
                comparatorAverageLabel={comparatorAverageLabel}
                comparatorIsRegion={comparatorIsRegion}
              />
            </>
          }
          download={
            <>
              <DownloadTableDataCSVLink
                tableref={tableref1}
                filename="care_home_bed_numbers.csv"
                xLabel=""
                downloadType="care home bed numbers per 100,000 adult population for regional local authorities"
              />
            </>
          }
        />
      </DataBox>
      <DataBox
        dataTitle="Care home bed types"
        dataInfo={
          <>
            Find out{' '}
            <a
              href={withBasePath(
                METRICS.bedcount_per_hundred_thousand_adults_total.helpUrl
              )}
              className="govuk-link"
            >
              how the number of adult social care beds per 100,000 adult
              population are calculated
            </a>
            .
            <NhsPeerGroupDetails />
          </>
        }
      >
        <DataTabs
          id="2"
          sharingMetricIds={bedTypeMetricIds}
          table={
            <>
              <SectionControls
                comparator={renderComparatorControl(
                  'comparator-table-2',
                  renderPopulationSelect(
                    'comparator-table-2',
                    typesPopulation,
                    setTypesPopulation
                  )
                )}
              />
              <DataTable
                tableref={tableref2}
                caption={
                  <>
                    Table 2b: care home bed numbers per 100,000{' '}
                    {POPULATION_DESCRIPTIONS[typesPopulation]} &ndash;{' '}
                    {locationNamesCP.LALabel}{' '}
                    <abbr title="local authority">LA</abbr>,{' '}
                    {comparatorAverageLabel} and national average,{' '}
                    {IndicatorService.getMostRecentDate(latestBedTypeData)}
                  </>
                }
                metricColumnName="Care home bed type"
                source={SOURCES.capacityTrackerWithOnsPopulationEstimates}
                columnHeaders={{
                  ...locationNamesWithAverageLabels,
                  ComparatorLabel: comparatorAverageLabel,
                }}
                rowHeaders={bedTypeRowHeaders}
                data={benchmarkedCareHomeBedTypesData}
                showCareProvider={false}
                percentageRows={[]}
              ></DataTable>
            </>
          }
          textSummary={
            <>
              <h4 className="govuk-heading-s">Text summary</h4>
              <p className="govuk-body">
                The number of adult social care beds per 100,000 adult
                population provides an indicator of current care capacity. A
                higher number suggests more sufficient capacity.
              </p>
              <p className="govuk-body">
                Care homes in {locationNamesCP.LALabel} have{' '}
                <strong>
                  {latestBedTypeData.find(
                    (metric) =>
                      metric.metric_id ===
                        'bedcount_per_hundred_thousand_adults_total' &&
                      metric.location_type === 'LA'
                  )?.data_point ?? 'Loading...'}{' '}
                  beds per 100,000 adult population
                </strong>
                , compared to the {locationNamesCP.RegionLabel} regional average
                of{' '}
                {latestBedTypeData.find(
                  (metric) =>
                    metric.metric_id ===
                      'bedcount_per_hundred_thousand_adults_total' &&
                    metric.location_type === 'Regional'
                )?.data_point ?? 'Loading...'}{' '}
                per 100,000.
              </p>
            </>
          }
          download={
            <>
              <DownloadTableDataCSVLink
                tableref={tableref2}
                filename="care_home_bed_types.csv"
                xLabel=""
                downloadType="care home bed numbers per 100,000 adult population"
              />
            </>
          }
        />
      </DataBox>
      <DataBox
        dataTitle="Care home bed types (grouped by bed type)"
        dataInfo={
          <>
            Find out{' '}
            <a
              href={withBasePath(
                METRICS.bedcount_per_hundred_thousand_adults_total.helpUrl
              )}
              className="govuk-link"
            >
              how the number of adult social care beds per 100,000 adult
              population are calculated
            </a>
            .
            <NhsPeerGroupDetails />
          </>
        }
      >
        <DataTabs
          id="5"
          sharingMetricIds={bedTypeMetricIds}
          chart={
            <>
              <PeerGroupBarChart
                laCode={laCode}
                laName={locationNamesCP.LALabel}
                metric={groupedBedType.metric_id}
                currentLaValue={groupedBedTypesValues.la}
                nationalAverageValue={groupedBedTypesValues.national}
                regionalAverageValue={groupedBedTypesValues.regional}
                regionalAverageLabel={`${locationNamesCP.RegionLabel} (regional average)`}
                peerData={bedTypesDataByMetric[bedTypesChartDisplayId] ?? null}
                loading={bedTypesChartLoading}
                error={bedTypesChartError}
                comparatorControl={
                  <SectionControls
                    comparator={renderComparatorControl('comparator-chart-2')}
                    extraControls={renderPopulationSelect(
                      'comparator-chart-2',
                      groupedPopulation,
                      setGroupedPopulation
                    )}
                    filters={renderGroupedFilter('chart-5')}
                  />
                }
                comparatorLabel={comparatorLabel}
                comparatorAverageLabel={comparatorAverageLabel}
                comparatorIsRegion={comparatorIsRegion}
                metricDescription={`care home bed numbers per 100,000 ${POPULATION_DESCRIPTIONS[groupedPopulation]} (${bedTypesChartFilterName.toLowerCase()})`}
                figureTitle={`Care home bed numbers per 100,000 ${POPULATION_DESCRIPTIONS[groupedPopulation]} (${bedTypesChartFilterName.toLowerCase()})`}
                figureNumber={2}
                comparisonSummary={`${locationNamesCP.LALabel}, ${comparatorAverageLabel}${comparatorIsRegion ? '' : `, ${locationNamesCP.RegionLabel} regional average`} and national average`}
                dateLabel={IndicatorService.getMostRecentDate(
                  latestBedTypeData
                )}
              />
              <p className="govuk-body">
                Note: small numbers have been suppressed and will appear as zero
              </p>
            </>
          }
          table={
            <>
              <SectionControls
                comparator={renderComparatorControl('comparator-table-4')}
                extraControls={renderPopulationSelect(
                  'comparator-table-4',
                  groupedPopulation,
                  setGroupedPopulation
                )}
                filters={renderGroupedFilter('table-5')}
              />
              <PeerGroupTable
                tableref={tableref4}
                metric={groupedBedType.metric_id}
                caption={
                  <>
                    Table 3a: care home bed numbers per 100,000{' '}
                    {POPULATION_DESCRIPTIONS[groupedPopulation]} (
                    {bedTypesChartFilterName.toLowerCase()}) &ndash;{' '}
                    {locationNamesCP.LALabel}{' '}
                    <abbr title="local authority">LA</abbr> and its comparison
                    group, {comparatorAverageLabel}
                    {comparatorIsRegion
                      ? ' '
                      : `, ${locationNamesCP.RegionLabel} regional average `}
                    and national average,{' '}
                    {IndicatorService.getMostRecentDate(latestBedTypeData)}
                  </>
                }
                valueHeader={`Care home beds per 100,000 ${POPULATION_DESCRIPTIONS[groupedPopulation]}`}
                laCode={laCode}
                laName={locationNamesCP.LALabel}
                currentLaValue={groupedBedTypesValues.la}
                regionalAverageLabel={`${locationNamesCP.RegionLabel} (regional average)`}
                regionalAverageValue={groupedBedTypesValues.regional}
                nationalAverageValue={groupedBedTypesValues.national}
                peerData={bedTypesDataByMetric[bedTypesChartDisplayId] ?? null}
                loading={bedTypesChartLoading}
                comparatorAverageLabel={comparatorAverageLabel}
                comparatorIsRegion={comparatorIsRegion}
              />
            </>
          }
          download={
            <>
              <DownloadTableDataCSVLink
                tableref={tableref4}
                filename="care_home_bed_types_grouped.csv"
                xLabel=""
                downloadType="care home bed numbers per 100,000 adult population grouped by bed type"
              />
            </>
          }
        />
      </DataBox>
      <DataBox
        dataTitle="Care home bed types by group"
        dataInfo={
          <>
            Find out{' '}
            <a
              href={withBasePath(
                METRICS.bedcount_per_hundred_thousand_adults_total.helpUrl
              )}
              className="govuk-link"
            >
              how the number of adult social care beds per 100,000 adult
              population are calculated
            </a>
            .
            <NhsPeerGroupDetails />
          </>
        }
      >
        <DataTabs
          id="7"
          sharingMetricIds={bedTypeMetricIds}
          table={
            <>
              <SectionControls
                comparator={renderComparatorControl(
                  'comparator-table-6',
                  renderPopulationSelect(
                    'comparator-table-6',
                    groupedTablePopulation,
                    setGroupedTablePopulation
                  )
                )}
              />
              <DataTable
                tableref={tableref6}
                caption={
                  <>
                    Table 3b: care home bed numbers per 100,000{' '}
                    {POPULATION_DESCRIPTIONS[groupedTablePopulation]} (grouped
                    by bed type) &ndash; {locationNamesCP.LALabel}{' '}
                    <abbr title="local authority">LA</abbr>,{' '}
                    {comparatorAverageLabel} and national average,{' '}
                    {IndicatorService.getMostRecentDate(latestBedTypeData)}
                  </>
                }
                metricColumnName="Care home bed type"
                source={SOURCES.capacityTrackerWithOnsPopulationEstimates}
                columnHeaders={{
                  ...locationNamesWithAverageLabels,
                  ComparatorLabel: comparatorAverageLabel,
                }}
                rowHeaders={groupedTableRowHeaders}
                data={benchmarkedGroupedTypesData}
                showCareProvider={false}
                percentageRows={[]}
              ></DataTable>
            </>
          }
          download={
            <>
              <DownloadTableDataCSVLink
                tableref={tableref6}
                filename="care_home_bed_types_grouped_by_area.csv"
                xLabel=""
                downloadType="care home bed numbers per 100,000 adult population for each bed type group"
              />
            </>
          }
        />
      </DataBox>
      <DataBox
        dataTitle="Care home bed numbers – trends over time"
        dataInfo={
          <p className="govuk-body">
            Find out{' '}
            <a
              href={withBasePath(
                '/help/beds-per-100000-adult-population-over-time'
              )}
              className="govuk-link"
            >
              how the total number of adult social care beds per 100,000 adults
              in the local authority area over time is calculated
            </a>
            .
          </p>
        }
      >
        <DataTabs
          id="4"
          sharingMetricIds={bedTypeMetricIds}
          graph={
            <>
              <SectionControls
                extraControls={
                  <div className="govuk-form-group">
                    <label
                      className="govuk-label govuk-!-font-weight-bold"
                      htmlFor="graph-4-period-select"
                    >
                      Time period
                    </label>
                    <select
                      id="graph-4-period-select"
                      className="govuk-select"
                      value={trendPeriod}
                      onChange={(event) => setTrendPeriod(event.target.value)}
                    >
                      {Object.entries(TREND_PERIOD_OPTIONS).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                }
                filters={
                  <FilterRadioGroup
                    key={trendsFilterSync.key}
                    idPrefix="graph-4"
                    filterType="single-type-chart-metric"
                    filterLabel="Bed type"
                    filters={bedTypeRowHeadersDefault}
                    updateMethod={() => {
                      updateTypesChartMetrics();
                      trendsFilterSync.announce();
                    }}
                  />
                }
              />
              <h3 className="govuk-heading-s">
                Figure 3: care home bed numbers per 100,000 adult population (
                {typesChartFilterName.toLowerCase()}) –{' '}
                {locationNamesCP.LALabel}{' '}
                <abbr title="local authority">LA</abbr>,{' '}
                {shownBedTypeData.length > 0 &&
                  `${IndicatorService.formatDate(shownBedTypeData[0].date)} to ${IndicatorService.formatDate(shownBedTypeData[shownBedTypeData.length - 1].date)}`}
              </h3>
              {(timeData.length > 0 && (
                <div style={{ width: '100%', height: `500px` }}>
                  <TimeSeriesChart
                    series={timeData}
                    // Every bed type option shares this format
                    metric={bedTypeChartHeaderDefault.metric_id}
                    decimalPoints={0}
                    hoverDateFormat="%-d %B %Y"
                  />
                </div>
              )) || <p>Loading graph</p>}
              <p className="govuk-body">
                Note: small numbers have been suppressed and will appear as zero
                {bedTypesMissingDataNote && `. ${bedTypesMissingDataNote}`}
              </p>
              <p className="govuk-body">
                {`Source: ${SOURCES.capacityTrackerWithOnsPopulationEstimates}`}
              </p>
            </>
          }
        />
      </DataBox>

      <DataBox
        dataTitle="Occupancy level per care home"
        dataInfo={
          <p className="govuk-body-m">
            Find out{' '}
            <a
              href={withBasePath(METRICS.median_occupancy_total.helpUrl)}
              className="govuk-link"
            >
              how occupancy level percentages are calculated
            </a>
            .
          </p>
        }
      >
        <DataTabs
          id="8"
          sharingMetricIds={['occupancy_rate_total', OCCUPANCY_METRIC]}
          table={
            <>
              <SectionControls
                comparator={renderComparatorControl('comparator-table-8')}
              />
              <DataTable
                metrics={['median_occupancy_total']}
                tableref={tableref7}
                caption={
                  <>
                    Table 4: care home occupancy level per care home –{' '}
                    {session && showCPLevelData(session.user)
                      ? locationNamesCP.CPLabel + ','
                      : ''}{' '}
                    {locationNamesCP.LALabel}{' '}
                    <abbr title="local authority">LA</abbr>,{' '}
                    {comparatorAverageLabel} and national average,{' '}
                    {IndicatorService.getMostRecentDate(finalCpData)}
                  </>
                }
                columnHeaders={{
                  ...locationNamesWithAverageLabels,
                  ComparatorLabel: comparatorAverageLabel,
                }}
                data={benchmarkedCpData}
                showCareProvider={showCPLevelData(session?.user)}
                careProviderMedianMetrics={careProviderMedianMetrics}
                showAverageLabel={true}
              ></DataTable>
            </>
          }
          download={
            <>
              <DownloadTableDataCSVLink
                tableref={tableref7}
                filename="care_home_occupancy_per_care_home.csv"
                xLabel=""
                downloadType="care home occupancy levels per care home"
              />
            </>
          }
        />
      </DataBox>
      <DataBox
        dataTitle="Occupancy levels"
        dataInfo={
          <>
            Find out{' '}
            <a
              href={withBasePath(METRICS.median_occupancy_total.helpUrl)}
              className="govuk-link"
            >
              how occupancy level percentages are calculated
            </a>
            .
            <NhsPeerGroupDetails />
          </>
        }
      >
        <DataTabs
          id="6"
          sharingMetricIds={['occupancy_rate_total', OCCUPANCY_METRIC]}
          chart={
            <PeerGroupBarChart
              laCode={laCode}
              laName={locationNamesCP.LALabel}
              metric={OCCUPANCY_METRIC}
              currentLaValue={occupancyValues.la}
              nationalAverageValue={occupancyValues.national}
              regionalAverageValue={occupancyValues.regional}
              regionalAverageLabel={`${locationNamesCP.RegionLabel} (regional average)`}
              peerData={dataByMetric[OCCUPANCY_METRIC] ?? null}
              loading={chartLoading}
              error={chartError}
              comparatorControl={renderComparatorControl('comparator-chart-3')}
              comparatorLabel={comparatorLabel}
              comparatorAverageLabel={comparatorAverageLabel}
              comparatorIsRegion={comparatorIsRegion}
              metricDescription="care home occupancy levels"
              figureTitle="Care home occupancy levels"
              figureNumber={4}
              comparisonSummary={`${locationNamesCP.LALabel}, ${comparatorAverageLabel}${comparatorIsRegion ? '' : `, ${locationNamesCP.RegionLabel} regional average`} and national average`}
              dateLabel={IndicatorService.getMostRecentDate(finalCpData)}
            />
          }
          table={
            <>
              <SectionControls
                comparator={renderComparatorControl('comparator-table-5')}
              />
              <PeerGroupTable
                tableref={tableref5}
                metric={OCCUPANCY_METRIC}
                caption={
                  <>
                    Table 5: care home occupancy levels &ndash;{' '}
                    {locationNamesCP.LALabel}{' '}
                    <abbr title="local authority">LA</abbr> and its comparison
                    group, {comparatorAverageLabel}
                    {comparatorIsRegion
                      ? ' '
                      : `, ${locationNamesCP.RegionLabel} regional average `}
                    and national average,{' '}
                    {IndicatorService.getMostRecentDate(finalCpData)}
                  </>
                }
                valueHeader="Occupancy level"
                // Care home users also see their own care home
                extraRows={
                  showCPLevelData(session?.user)
                    ? [
                        {
                          label: locationNamesCP.CPLabel ?? 'Your care home',
                          value: valueFor(
                            finalCpData,
                            'occupancy_rate_total',
                            () => true
                          ),
                        },
                      ]
                    : []
                }
                laCode={laCode}
                laName={locationNamesCP.LALabel}
                currentLaValue={occupancyValues.la}
                regionalAverageLabel={`${locationNamesCP.RegionLabel} (regional average)`}
                regionalAverageValue={occupancyValues.regional}
                nationalAverageValue={occupancyValues.national}
                peerData={dataByMetric[OCCUPANCY_METRIC] ?? null}
                loading={chartLoading}
                comparatorAverageLabel={comparatorAverageLabel}
                comparatorIsRegion={comparatorIsRegion}
              />
            </>
          }
          textSummary={
            <>
              <h4 className="govuk-heading-s">Text summary</h4>
              {session?.user.selectedLocationCategory?.toLowerCase() ===
                CARE_HOME_RESIDENTIAL_CATEGORY && (
                <ConditionalText
                  data={finalCpData}
                  ColumnHeaders={locationNamesCP}
                  section="CapacityCareProvider"
                  metric_Id={OCCUPANCY_METRIC}
                ></ConditionalText>
              )}
              <ConditionalText
                data={finalCpData}
                ColumnHeaders={locationNamesCP}
                section="CapacityLA"
                metric_Id={OCCUPANCY_METRIC}
              ></ConditionalText>
            </>
          }
          download={
            <>
              <DownloadTableDataCSVLink
                tableref={tableref5}
                filename="care_home_occupancy_levels.csv"
                xLabel=""
                downloadType="care home occupancy levels"
              />
            </>
          }
        />
      </DataBox>

      <DataIndicatorDetailsList>
        <DataLinkCard
          label="Adult social care beds per 100,000 adult population"
          sources="Capacity Tracker, Office for National Statistics"
          updateFrequency="Daily updates"
          limitations={true}
          url={METRICS.bedcount_per_hundred_thousand_adults_total.helpUrl}
        />
        <DataLinkCard
          label="Adult social care beds per 100,000 adult population – over time"
          sources="Capacity Tracker, Office for National Statistics"
          updateFrequency="Daily updates"
          limitations={true}
          url="/help/beds-per-100000-adult-population-over-time"
        />
        <DataLinkCard
          label="Occupancy level percentages for adult social care beds"
          sources="Capacity Tracker"
          updateFrequency="Daily updates"
          limitations={true}
          url={METRICS.median_occupancy_total.helpUrl}
        />
      </DataIndicatorDetailsList>

      <RelatedDataList>
        <DataLinkCard
          label="Care provider services"
          description="Data on residential care homes and nursing homes by service type."
          url="/topics/residential-care/residential-care-providers/data"
        />
        <DataLinkCard
          label="Number of adults receiving community social care"
          description="Data on the number of people supported through community social care, including trends over time."
          url="/topics/residential-care/number-of-people-receiving-care/data"
        />
        <DataLinkCard
          label="Unpaid care"
          description="Statistics on the people who provide unpaid care to family members, friends and neighbours."
          url="/topics/residential-care/unpaid-care/data"
        />
      </RelatedDataList>

      <LocalMarketInformation
        localAuthority={locationNamesCP.LALabel}
        localAuthorityId={locationIds[1]}
      />
      <BackToTop />
    </Layout>
  );
}
