/**
 * Labels, formats and sources for each metric, so every table, chart and
 * download names a metric the same way. Pages are moved onto this one at a
 * time (GASCD-350); the screenshot tests in visual_tests check nothing changes.
 */

export const SOURCES = {
  pansi:
    'Projected Adult Needs and Service Information (PANSI) v15 August 2025 from the Institute of Public Care',
  cqcCareDirectory: 'Care Directory from the Care Quality Commission (CQC)',
  census2021: 'Census 2021 from the Office for National Statistics (ONS)',
  capacityTracker:
    'Capacity Tracker from the Department of Health and Social Care (DHSC)',
  fingertips: 'Fingertips from the Department of Health and Social Care (DHSC)',
  fingertipsPublicHealth:
    'Fingertips public health profiles from the Department of Health and Social Care (DHSC)',
  ascActivityReport:
    'Adult Social Care Activity Report from Department of Health and Social Care (DHSC)',
  ascActivityFinanceWithOnsPopulation:
    'Adult Social Care Activity and Finance Report from NHS England & population estimates from ONS',
  ascFinanceReport:
    'Adult Social Care Finance Report from the Department of Health and Social Care',
  ascFinanceReportWithOnsPopulation:
    'Adult Social Care Finance Report from the Department of Health and Social Care (DHSC) and population estimates from ONS',
  dfeSen:
    'Special educational needs in England, Department for Education (DfE)',
  dfeEhcp:
    'Education, Health and Care Plans in England, Department for Education (DfE)',
  dfeChildrenInNeed:
    'Children in need in England, Department for Education (DfE)',
  capacityTrackerWithOnsPopulationEstimates:
    'Capacity Tracker from the Department of Health and Social Care (DHSC), population estimates from the Office for National Statistics (ONS)',
  onsPopulationEstimates:
    'Population estimates from the Office for National Statistics (ONS)',
  capacityTrackerWithOnsPopulation:
    'Capacity Tracker from the Department of Health and Social Care (DHSC) & population estimates from ONS',
} as const;

const ACTIVITY_DATA_NOTE =
  'There are errors affecting data submitted by some local authorities published in the 2024 to 2025 activity report. Some local authorities have resubmitted their 2024 to 2025 data to correct these errors. These corrections may affect all metrics, primarily at local authority level. The impact on England-level aggregates is minimal. We intend to update this metric with the corrected figures once published.';

const FINANCE_DATA_NOTE =
  'Errors have been identified in Nottinghamshire’s 2025 to 2026 ASC-FR data. The full extent of these errors is still under investigation, but they are known to affect some England-level totals. Users should treat affected figures with caution until corrected data are published, expected in the first quarter of 2027. A full statement providing further details is available on the ASC-FR publication page.';

// Notes on known errors in a source's data, shown under its source line. The
// same wording is in the "Limitations" of the data indicator pages (content/).
export const SOURCE_NOTES: Record<string, string> = {
  [SOURCES.ascActivityReport]: ACTIVITY_DATA_NOTE,
  [SOURCES.ascActivityFinanceWithOnsPopulation]: ACTIVITY_DATA_NOTE,
  [SOURCES.ascFinanceReport]: FINANCE_DATA_NOTE,
  [SOURCES.ascFinanceReportWithOnsPopulation]: FINANCE_DATA_NOTE,
};

export type MetricFormat = 'number' | 'percentage' | 'currency';

export type MetricConfig = {
  label: string;
  format: MetricFormat;
  source: string;
  helpUrl?: string;
};

const EARLY_ONSET_DEMENTIA =
  'Total population aged 30-64 predicted to have early onset dementia';
const CHALLENGING_BEHAVIOUR =
  'Total population aged 18-64 with a learning disability, predicted to display challenging behaviour';
const AUTISTIC_SPECTRUM =
  'Total population aged 18-64 predicted to have autistic spectrum disorders';

// Primary support reasons, each with a count and a per 100,000 adults twin
const SUPPORT_REASONS = {
  learning_disability_support_18_and_over: 'Learning disability support',
  mental_health_support_18_and_over: 'Mental health support',
  access_and_mobility_only_physical_support_18_and_over:
    'Physical support: Access and mobility only',
  personal_care_support_physical_support_18_and_over:
    'Physical support: Personal care support',
  support_for_dual_impairment_sensory_support_18_and_over:
    'Sensory support: Support for dual impairment',
  support_for_hearing_impairment_sensory_support_18_and_over:
    'Sensory support: Support for hearing impairment',
  support_for_visual_impairment_sensory_support_18_and_over:
    'Sensory support: Support for visual impairment',
  asylum_seeker_support_social_support_18_and_over:
    'Social support: Asylum seeker support',
  substance_misuse_support_social_support_18_and_over:
    'Social support: Substance misuse support',
  support_for_social_isolation_other_social_support_18_and_over:
    'Social support: Support for social isolation or other reason',
  support_with_memory_and_cognition_18_and_over:
    'Support with memory and cognition',
} as const;

type SupportReasonId = keyof typeof SUPPORT_REASONS;

const supportReasonMetrics = Object.fromEntries(
  Object.entries(SUPPORT_REASONS).flatMap(([id, label]) => [
    [
      id,
      {
        label,
        format: 'number',
        source: SOURCES.ascActivityReport,
        helpUrl:
          '/help/primary-reason-for-accessing-long-term-adult-social-care',
      },
    ],
    [
      `${id}_per100k_adults`,
      {
        label,
        format: 'number',
        source: SOURCES.ascActivityFinanceWithOnsPopulation,
        helpUrl:
          '/help/primary-reason-for-accessing-long-term-adult-social-care-per-100000-adults',
      },
    ],
  ])
) as Record<
  SupportReasonId | `${SupportReasonId}_per100k_adults`,
  MetricConfig & { helpUrl: string }
>;

// LA spending (thousands of pounds) by duration of care and primary support
// reason (edpsr_), and long-term spending by support setting (elss_). Each has
// a per 100,000 adults twin.
const SPENDING = {
  edpsr_stlt_total_all_ages: 'Both short-term and long-term',
  edpsr_lt_total_all_ages: 'Long-term',
  edpsr_lt_learning_disability_support_all_ages: 'Learning disability support',
  edpsr_lt_mental_health_support_all_ages: 'Mental health support',
  edpsr_lt_physical_support_all_ages: 'Physical support',
  edpsr_lt_sensory_support_all_ages: 'Sensory support',
  edpsr_lt_support_with_memory_and_cognition_all_ages:
    'Support with memory and cognition',
  edpsr_st_total_all_ages: 'Short-term',
  edpsr_st_learning_disability_support_all_ages: 'Learning disability support',
  edpsr_st_mental_health_support_all_ages: 'Mental health support',
  edpsr_st_physical_support_all_ages: 'Physical support',
  edpsr_st_sensory_support_all_ages: 'Sensory support',
  edpsr_st_support_with_memory_and_cognition_all_ages:
    'Support with memory and cognition',
  elss_all_types_of_adult_social_care_all_ages:
    'All types of adult social care',
  elss_all_types_of_care_home_all_ages:
    'All types of care home, including residential and nursing',
  elss_nursing_all_ages: 'Nursing',
  elss_residential_all_ages: 'Residential',
  elss_all_types_of_community_social_care_all_ages:
    'All types of community social care, including home care, supported living, community direct payments and other schemes',
  elss_community_home_care_all_ages: 'Home care',
  elss_community_supported_living_all_ages: 'Supported living',
  elss_community_direct_payments_all_ages: 'Community direct payments',
  elss_community_other_long_term_care_all_ages: 'Other',
  elss_supported_accommodation_all_ages: 'Supported accommodation',
} as const;

type SpendingId = keyof typeof SPENDING;

const spendingHelpUrls = (id: string) =>
  id.startsWith('edpsr_')
    ? {
        count:
          '/help/percentages-financial-spend-long-term-and-short-term-care',
        per100k:
          '/help/financial-spend-long-term-and-short-term-care-per-100000-adults',
      }
    : {
        count:
          '/help/total-financial-spend-long-term-community-adult-social-care',
        per100k: '/help/financial-spend-long-term-care-per-100000-adults',
      };

const spendingMetrics = Object.fromEntries(
  Object.entries(SPENDING).flatMap(([id, label]) => [
    [
      id,
      {
        label,
        format: 'currency',
        source: SOURCES.ascFinanceReport,
        helpUrl: spendingHelpUrls(id).count,
      },
    ],
    [
      `${id}_per100k_adults`,
      {
        label,
        format: 'currency',
        source: SOURCES.ascFinanceReportWithOnsPopulation,
        helpUrl: spendingHelpUrls(id).per100k,
      },
    ],
  ])
) as Record<
  SpendingId | `${SpendingId}_per100k_adults`,
  MetricConfig & { helpUrl: string }
>;

// Care home beds per 100,000 adults by bed type, and the grouped categories.
// Other populations swap 'adults' in the id for the same labels.
const BED_TYPES = {
  bedcount_per_hundred_thousand_adults_total: 'All bed types',
  bedcount_per_hundred_thousand_adults_community_care: 'Community care bed',
  bedcount_per_hundred_thousand_adults_dementia_nursing: 'Dementia nursing',
  bedcount_per_hundred_thousand_adults_dementia_residential:
    'Dementia residential',
  bedcount_per_hundred_thousand_adults_general_nursing: 'General nursing',
  bedcount_per_hundred_thousand_adults_general_residential:
    'General residential',
  bedcount_per_hundred_thousand_adults_learning_disability_nursing:
    'Learning disability nursing',
  bedcount_per_hundred_thousand_adults_learning_disability_residential:
    'Learning disability residential',
  bedcount_per_hundred_thousand_adults_mental_health_nursing:
    'Mental health nursing',
  bedcount_per_hundred_thousand_adults_mental_health_residential:
    'Mental health residential',
  bedcount_per_hundred_thousand_adults_transitional: 'Transitional',
  bedcount_per_hundred_thousand_adults_ypd_young_physically_disabled:
    'Young physically disabled',
  bedcount_per_hundred_thousand_adults_grp_older_people_and_dementia:
    'Older people and dementia',
  bedcount_per_hundred_thousand_adults_grp_learning_disability:
    'Learning disability',
  bedcount_per_hundred_thousand_adults_grp_mental_health: 'Mental health',
  bedcount_per_hundred_thousand_adults_grp_young_physically_disabled:
    'Young physically disabled',
  bedcount_per_hundred_thousand_adults_grp_community_care_and_transitional:
    'Community care and transitional',
} as const;

const bedTypeMetrics = Object.fromEntries(
  Object.entries(BED_TYPES).map(([id, label]) => [
    id,
    {
      label,
      format: 'number',
      source: SOURCES.capacityTrackerWithOnsPopulationEstimates,
      helpUrl: '/help/beds-per-100000-adult-population',
    },
  ])
) as Record<keyof typeof BED_TYPES, MetricConfig & { helpUrl: string }>;

// CQC ratings of adult social care locations, in the order the ratings are
// shown. Each has a count and a percentage of inspected locations twin.
export const CQC_RATINGS = {
  outstanding: 'Outstanding',
  good: 'Good',
  requires_improvement: 'Requires improvement',
  inadequate: 'Inadequate',
  insufficient_evidence: 'Insufficient evidence to rate',
} as const;

export type CqcRatingId = keyof typeof CQC_RATINGS;

// The service types the CQC ratings can be filtered by, keyed by the API's
// name for each. The first is every service type together.
export const CQC_SERVICE_TYPES = {
  adult_social_care: 'All service types',
  domiciliary_care: 'Domiciliary care service',
  care_home_residential: 'Care home service without nursing',
  supported_living: 'Supported living service',
  care_home_nursing: 'Care home service with nursing',
} as const;

export type CqcServiceTypeId = keyof typeof CQC_SERVICE_TYPES;

export const ALL_CQC_SERVICE_TYPES = 'adult_social_care';

// The API's ids, from its `cqc_ratings` and `cqc_inspection_status` groups.

/** The number of locations of a service type with each rating */
export const cqcRatingCountMetricId = <S extends CqcServiceTypeId>(
  rating: CqcRatingId,
  serviceType: S
) => `cqcr_num_${rating}_${serviceType}` as const;

/** The inspected locations of a service type: the total the percentages are of */
export const cqcInspectedCountMetricId = <S extends CqcServiceTypeId>(
  serviceType: S
) => `cqci_num_inspected_${serviceType}` as const;

/** The number of locations with each rating, for all service types */
export const numCqcRatingMetricId = (rating: CqcRatingId) =>
  cqcRatingCountMetricId(rating, ALL_CQC_SERVICE_TYPES);

/** The percentage of inspected locations with each rating, for all service types */
export const percCqcRatingMetricId = (rating: CqcRatingId) =>
  `cqcr_pct_inspected_${rating}_adult_social_care` as const;

/** All inspected locations: the total the percentages are of */
export const NUM_CQC_INSPECTED_LOCATIONS = cqcInspectedCountMetricId(
  ALL_CQC_SERVICE_TYPES
);

/** The locations of a service type not yet inspected */
export const cqcUninspectedCountMetricId = <S extends CqcServiceTypeId>(
  serviceType: S
) => `cqci_num_uninspected_${serviceType}` as const;

/**
 * All locations of a service type, inspected or not: the total the inspection
 * status percentages are of
 */
export const cqcLocationCountMetricId = <S extends CqcServiceTypeId>(
  serviceType: S
) => `cqci_num_total_${serviceType}` as const;

/** The locations not yet inspected, for all service types */
export const NUM_CQC_UNINSPECTED_LOCATIONS = cqcUninspectedCountMetricId(
  ALL_CQC_SERVICE_TYPES
);

/** All locations, for all service types */
export const NUM_CQC_LOCATIONS = cqcLocationCountMetricId(
  ALL_CQC_SERVICE_TYPES
);

export const PERC_CQC_INSPECTED_LOCATIONS =
  `cqci_pct_inspected_${ALL_CQC_SERVICE_TYPES}` as const;

export const PERC_CQC_UNINSPECTED_LOCATIONS =
  `cqci_pct_uninspected_${ALL_CQC_SERVICE_TYPES}` as const;

const CQC_RATINGS_HELP_URL = '/help/cqc-ratings-of-adult-social-care-locations';
const CQC_INSPECTION_STATUS_HELP_URL =
  '/help/inspection-status-of-adult-social-care-locations';

const cqcRatingMetrics = Object.fromEntries(
  (Object.keys(CQC_RATINGS) as CqcRatingId[]).flatMap((id) => [
    [
      numCqcRatingMetricId(id),
      {
        label: CQC_RATINGS[id],
        format: 'number',
        source: SOURCES.cqcCareDirectory,
        helpUrl: CQC_RATINGS_HELP_URL,
      },
    ],
    [
      percCqcRatingMetricId(id),
      {
        label: CQC_RATINGS[id],
        format: 'percentage',
        source: SOURCES.cqcCareDirectory,
        helpUrl: CQC_RATINGS_HELP_URL,
      },
    ],
  ])
) as Record<
  | ReturnType<typeof numCqcRatingMetricId>
  | ReturnType<typeof percCqcRatingMetricId>,
  MetricConfig & { helpUrl: string }
>;

export const METRICS = {
  ...supportReasonMetrics,
  ...bedTypeMetrics,
  ...spendingMetrics,
  ...cqcRatingMetrics,
  [NUM_CQC_INSPECTED_LOCATIONS]: {
    label: 'All inspected locations',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: CQC_RATINGS_HELP_URL,
  },
  [PERC_CQC_INSPECTED_LOCATIONS]: {
    label: 'Inspected',
    format: 'percentage',
    source: SOURCES.cqcCareDirectory,
    helpUrl: CQC_INSPECTION_STATUS_HELP_URL,
  },
  [NUM_CQC_UNINSPECTED_LOCATIONS]: {
    label: 'Not yet inspected',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: CQC_INSPECTION_STATUS_HELP_URL,
  },
  [PERC_CQC_UNINSPECTED_LOCATIONS]: {
    label: 'Not yet inspected',
    format: 'percentage',
    source: SOURCES.cqcCareDirectory,
    helpUrl: CQC_INSPECTION_STATUS_HELP_URL,
  },
  [NUM_CQC_LOCATIONS]: {
    label: 'All locations',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: CQC_INSPECTION_STATUS_HELP_URL,
  },

  pansi_pred_pop_early_dem_aged_30_64: {
    label: EARLY_ONSET_DEMENTIA,
    format: 'number',
    source: SOURCES.pansi,
    helpUrl: '/help/estimated-population-early-onset-dementia',
  },
  pansi_pred_pop_challenging_behaviour_aged_18_64: {
    label: CHALLENGING_BEHAVIOUR,
    format: 'number',
    source: SOURCES.pansi,
    helpUrl: '/help/estimated-population-learning-disability',
  },
  pansi_pred_pop_asd_aged_18_64: {
    label: AUTISTIC_SPECTRUM,
    format: 'number',
    source: SOURCES.pansi,
    helpUrl: '/help/estimated-population-asd',
  },
  pansi_pred_pop_early_dem_aged_30_64_perc_change: {
    label: EARLY_ONSET_DEMENTIA,
    format: 'percentage',
    source: SOURCES.pansi,
    helpUrl: '/help/estimated-population-early-onset-dementia',
  },
  pansi_pred_pop_challenging_behaviour_aged_18_64_perc_change: {
    label: CHALLENGING_BEHAVIOUR,
    format: 'percentage',
    source: SOURCES.pansi,
    helpUrl: '/help/estimated-population-learning-disability',
  },
  pansi_pred_pop_asd_aged_18_64_perc_change: {
    label: AUTISTIC_SPECTRUM,
    format: 'percentage',
    source: SOURCES.pansi,
    helpUrl: '/help/estimated-population-asd',
  },

  // Residential care providers: labels are the rows of a sub-category table
  npl_adult_social_care: {
    label: 'Total adult social care providers',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_care_home: {
    label: 'Care home providers',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_care_home_nursing: {
    label: 'Nursing',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_care_home_residential: {
    label: 'Residential',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_community_care: {
    label: 'Community social care providers',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_domiciliary_care: {
    label: 'Home care providers',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_supported_living: {
    label: 'Supported living providers',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_extra_care_housing: {
    label: 'Extra care housing providers',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },
  npl_other_community_care: {
    label: 'Other community based care provider',
    format: 'number',
    source: SOURCES.cqcCareDirectory,
    helpUrl: '/help/total-number-community-social-care-providers',
  },

  perc_unpaid_care_provider: {
    label: 'Percentage of people aged 5 or over who provide unpaid care',
    format: 'percentage',
    source: SOURCES.census2021,
    helpUrl: '/help/percentage-people-aged-5-and-over-who-provide-unpaid-care',
  },

  nccc_num_clients_comm_care: {
    label: 'People receiving community social care',
    format: 'number',
    source: SOURCES.capacityTracker,
    helpUrl:
      '/help/number-people-receiving-care-from-community-social-care-provider',
  },
  nccc_num_clients_comm_care_per100k_adults: {
    label: 'People receiving community social care, per 100,000 adults',
    format: 'number',
    source: SOURCES.capacityTrackerWithOnsPopulation,
    helpUrl:
      '/help/number-people-receiving-care-from-community-social-care-provider-per-100000-adults',
  },

  dementia_qof_prevalence: {
    label:
      'Dementia prevalence – all ages, as a proportion of people registered at GP practices',
    format: 'percentage',
    source: SOURCES.fingertips,
    helpUrl: '/help/dementia-prevalence',
  },

  total_population: {
    label: 'Total adult population',
    format: 'number',
    source: SOURCES.onsPopulationEstimates,
    helpUrl: '/help/population-size',
  },
  perc_18_64: {
    label: 'Aged 18 to 64',
    format: 'percentage',
    source: SOURCES.onsPopulationEstimates,
    helpUrl: '/help/population-age',
  },
  perc_65over: {
    label: 'Aged 65 and over',
    format: 'percentage',
    source: SOURCES.onsPopulationEstimates,
    helpUrl: '/help/population-age',
  },
  perc_75over: {
    label: 'Aged 75 and over',
    format: 'percentage',
    source: SOURCES.onsPopulationEstimates,
    helpUrl: '/help/population-age',
  },
  perc_85over: {
    label: 'Aged 85 and over',
    format: 'percentage',
    source: SOURCES.onsPopulationEstimates,
    helpUrl: '/help/population-age',
  },

  perc_households_deprivation_deprived: {
    label:
      'Percentage of households deprived in 4 dimensions: education, employment, health and housing',
    format: 'percentage',
    source: SOURCES.census2021,
    helpUrl: '/help/household-deprivation',
  },
  perc_household_ownership: {
    label: 'Percentage of households where the property is owned outright',
    format: 'percentage',
    source: SOURCES.census2021,
    helpUrl: '/help/households-where-property-is-owned-outright',
  },
  perc_households_one_person: {
    label:
      'Percentage of one-person households where the person is aged 65 or over',
    format: 'percentage',
    source: SOURCES.census2021,
    helpUrl: '/help/one-person-households-where-person-aged-65-or-over',
  },

  perc_general_health: {
    label: 'People who reported bad or very bad health',
    format: 'percentage',
    source: SOURCES.census2021,
    helpUrl: '/help/people-who-reported-bad-or-very-bad-health',
  },
  perc_population_disability: {
    label:
      'Disability prevalence – people who reported a long-term physical or mental health condition, or illness that limits day-to-day activities',
    format: 'percentage',
    source: SOURCES.census2021,
    helpUrl: '/help/disability-prevalence',
  },
  learning_disability_prevalence: {
    label: 'Learning disability prevalence',
    format: 'percentage',
    source: SOURCES.fingertipsPublicHealth,
    helpUrl: '/help/learning-disability-prevalence',
  },

  num_sen_support_14plus: {
    label: 'Pupils with SEN support, aged 14 and over',
    format: 'number',
    source: SOURCES.dfeSen,
    helpUrl: '/help/pupils-with-sen-support-aged-14-and-over',
  },
  perc_sen_support_14plus: {
    label: 'Percentage of pupils with SEN support, aged 14 and over',
    format: 'percentage',
    source: SOURCES.dfeSen,
    helpUrl: '/help/percentage-of-pupils-with-sen-support-aged-14-and-over',
  },
  num_ehcp_14plus: {
    label: 'Children and young people with an EHCP, aged 14 and over',
    format: 'number',
    source: SOURCES.dfeEhcp,
    helpUrl: '/help/children-and-young-people-with-an-ehcp-aged-14-and-over',
  },
  num_children_in_need: {
    label: 'Children in need',
    format: 'number',
    source: SOURCES.dfeChildrenInNeed,
    helpUrl: '/help/children-in-need',
  },
  cin_per_10000_children: {
    label: 'Children in need per 10,000 children',
    format: 'number',
    source: SOURCES.dfeChildrenInNeed,
    helpUrl: '/help/children-in-need-per-10000-children',
  },
  num_cin_transfer_asc: {
    label:
      'Children in need episodes ending due to transfer to adult social care',
    format: 'number',
    source: SOURCES.dfeChildrenInNeed,
    helpUrl:
      '/help/children-in-need-episodes-ending-due-to-transfer-to-adult-social-care',
  },

  median_bed_count_total: {
    label: 'Beds per care home',
    format: 'number',
    source: SOURCES.capacityTracker,
    helpUrl: '/help/beds-care-provider-location',
  },
  median_occupancy_total: {
    label: 'Occupancy level per care home',
    format: 'percentage',
    source: SOURCES.capacityTracker,
    helpUrl: '/help/percentage-beds-occupied',
  },
} as const satisfies Record<string, MetricConfig>;

export type MetricId = keyof typeof METRICS;

/** Metric id to label, in the order given, for a table's `rowHeaders` */
export const metricLabels = (
  ids: readonly MetricId[]
): Record<string, string> =>
  Object.fromEntries(ids.map((id) => [id, METRICS[id].label]));

/** The ids shown as percentages, for a table's `percentageRows` */
export const percentageMetrics = (ids: readonly MetricId[]): MetricId[] =>
  ids.filter((id) => METRICS[id].format === 'percentage');

export const isMetricId = (id: string): id is MetricId => id in METRICS;

/** The format of a metric id that may only be known at runtime */
export const metricFormat = (id: string): MetricFormat => {
  if (!isMetricId(id)) {
    throw new Error(`No metric config for ${id}`);
  }
  return METRICS[id].format;
};
