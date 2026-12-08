import hashlib
import random
from configs.metric_config import METRIC_DEFINITIONS, LOCATIONS, DATE_RANGES, DAILY_GAP, LOCATION_ORDER, LOCATION_DATA, LOCATION_BOUNDS
from datetime import timedelta

def generate_sql(table_name, records):
    column_names = sorted(records[0].keys())
    column_names_string = ', '.join(column_names)

    record_strings = []
    for record in records:
        record_string = ', '.join([str(record[column_name]) for column_name in column_names])
        record_strings.append(record_string)

    values = ',\n'.join([f"({rs})" for rs in record_strings])
    return f"INSERT INTO {table_name} ({column_names_string})\n VALUES {values};"

def format_date(date_obj):
    return date_obj.strftime('%Y-%m-%d')

def format_string(s):
    return f"'{s}'"

def get_id_for_table_sql(table_name):
    return f"with {table_name}_id as (select coalesce(max(id),0) as id from {table_name})"

def get_id_by_code_sql(table, code):
    return f"(select id from {table} where code = '{code}')"

def get_id_field_sql(table, idx):
    return f"(select id + {idx} from {table}_id)"

def get_max_id_plus_one_sql(tn):
    return f"(select max(id)+1 from {tn})"

def get_insert_if_not_exists_sql(condition, insert_sql):
    return f"do $$ begin if not exists {condition} then {insert_sql} end if; end $$;"

def get_geo_data_count():
    return sum(len(v) for k,v in LOCATIONS.items() if k != 'Care provider')

def get_datapoint_count(start, end, frequency):
    delta = end - start
    if frequency == 'Daily':
        return delta.days + 1
    elif frequency == 'Monthly':
        return (delta.days // 30) + 1
    elif frequency in ('Yearly', 'Financial yearly'):
        return (delta.days // 365) + 1
    elif frequency == 'Census':
        return 1
    elif frequency == '5 years':
        return (delta.days // (365 * 5)) + 1
    else:
        raise Exception('unrecognised frequency')

def generate_deterministic_seed(*args):
    combined_string = f"GASCD_metrics|{'|'.join(args)}"
    hash_object = hashlib.sha256(combined_string.encode('utf-8'))

    return int(hash_object.hexdigest()[:8], 16)

def generate_time_series(metric_group, metric, location_code, count, data_range, frequency):
    min_val, max_val = data_range
    seed = generate_deterministic_seed(metric_group, metric, location_code)

    rng = random.Random(seed)
    if frequency == 'Daily':
        return generate_daily_series(rng, min_val, max_val, count)
    if max_val.is_integer():
        return [rng.randint(int(min_val), int(max_val)) for _ in range(count)]

    return [rng.randint(int(min_val*100), int(max_val*100))/100 for _ in range(count)]

def generate_daily_series(rng, min_val, max_val, count):
    is_integer = max_val.is_integer()
    spread = max_val - min_val
    unit = max(1, spread * 0.003) if is_integer else spread / 100
    start = rng.uniform(min_val + spread * 0.6, max_val - spread * 0.1)
    value = start
    bump_days = 0
    bump = 0
    series = []
    for _ in range(count):
        shown = value + (bump if bump_days > 0 else 0)
        shown = min(max(shown, min_val), max_val)
        series.append(round(shown) if is_integer else round(shown, 2))
        bump_days -= 1
        if bump_days <= 0 and rng.random() < 0.03:
            bump_days = 2
            bump = rng.choice([-1, 1]) * rng.randint(3, 6) * unit
        roll = rng.random()
        if roll < 0.4:
            step = 0
        elif roll < 0.9:
            step = rng.choice([-1, 1])
        else:
            step = rng.choice([-1, 1]) * rng.randint(2, 4)
        value += step * unit + (start - value) * 0.02
        value = min(max(value, min_val), max_val)
    return series

def add_daily_gap(time_series, start_date):
    return [None if DAILY_GAP['start'] <= start_date + timedelta(days=i) <= DAILY_GAP['end'] else value
            for i, value in enumerate(time_series)]

def generate_records_for_metric(metric_group, metric, data, idx):
    frequency = data['metric_date_type']
    location_types = data['location_types']
    start_date = DATE_RANGES[frequency]['start']
    end_date = DATE_RANGES[frequency]['end']
    datapoint_count = get_datapoint_count(start_date, end_date, frequency)

    records = []
    for location_type in location_types:
        for location_data in LOCATIONS[location_type]:
            time_series = generate_time_series(metric_group, metric, location_data['code'], datapoint_count, data['data_point_range'], frequency)
            if frequency == 'Daily':
                time_series = add_daily_gap(time_series, start_date)
            record = generate_time_series_record(metric_group, idx, metric, location_data['code'], location_type, start_date, end_date, time_series)
            records.append(record)
            idx += 1

    return records, idx

def generate_time_series_record(table_name, record_idx, metric_code, location_code, location_type, start_date, end_date, time_series):
    return  {
        "id": f"(select id + {record_idx} from {table_name}_id)",
        "metric_fk": get_id_by_code_sql('metrics', metric_code),
        "location_code": f"'{location_code}'",
        "location_type": f"'{location_type}'",
        "start_date": f"'{format_date(start_date)}'",
        "end_date": f"'{format_date(end_date)}'",
        "time_series": f"ARRAY [{', '.join('NULL' if x is None else str(x) for x in time_series)}]",
        "latest_value": time_series[-1],
        "loaded_datetime": "CURRENT_TIMESTAMP"
    }

def get_metric_group_record(mg):
    return {
        'id': get_max_id_plus_one_sql('metric_groups'),
        'code': format_string(mg),
        'display_name': format_string(mg),
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def get_metric_record(mg, m):
    frequency = METRIC_DEFINITIONS[mg][m]['metric_date_type']
    return {
        'id': get_max_id_plus_one_sql('metrics'),
        'code': format_string(m),
        'metric_group_fk': get_id_by_code_sql('metric_groups', mg),
        'filter_type': format_string('filter_type'),
        'numerator_description': format_string('numerator_description'),
        'denominator_description': format_string('demoninator_description'),
        'data_source': format_string('ONS'),
        'data_type': format_string('numbers'),
        'frequency': format_string(frequency),
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def generate_country_record(data, idx):
    return {
        'name': format_string(data['name']),
        'code': format_string(data['code']),
        'id': get_id_field_sql('countries', idx),
        'geo_data_fk': data['geo_data'],
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def generate_region_record(data, idx):
    return {
        'id': get_id_field_sql('regions', idx),
        'code': format_string(data['code']),
        'name': format_string(data['name']),
        'country_fk': get_id_by_code_sql('countries', data['country']),
        'geo_data_fk': data['geo_data'],
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def generate_la_record(data, idx):
    return {
        'id': get_id_field_sql('local_authorities', idx),
        'code': format_string(data['code']),
        'name': format_string(data['name']),
        'region_fk': get_id_by_code_sql('regions', data['region']),
        'geo_data_fk': data['geo_data'],
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def generate_care_provider_record(data, idx):
    return {
        'id': get_id_field_sql('care_providers', idx),
        'code': format_string(data['code']),
        'name': format_string(data['name']),
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def generate_cpl_record(data, idx):
    return {
        'id': get_id_field_sql('care_provider_locations', idx),
        'code': format_string(data['code']),
        'name': format_string(data['name']),
        'care_provider_fk': get_id_by_code_sql('care_providers', data['care_provider']),
        'address': format_string('address'),
        'nominated_individual': format_string('mr. ice cool'),
        'local_authority_fk': get_id_by_code_sql('local_authorities', data['la']),
        'category': format_string('category'),
        'geo_data_fk': data['geo_data'],
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def generate_geo_data_record(type, data, idx, gd_count):
    data['geo_data'] = f"(select max(id) - {gd_count} + {idx} from geo_data)"
    coord, polygon = generate_coord(type, data)
    return {
        'id': get_id_field_sql('geo_data', idx),
        'coordinate': coord,
        'bounding_polygon': polygon,
        'loaded_datetime': 'CURRENT_TIMESTAMP'
    }

def generate_coord(type, data):
    if data['code'] in LOCATION_BOUNDS:
        n,e,s,w = LOCATION_BOUNDS[data['code']]
        x = (n+s)/2
        y = (e+w)/2

    else:
        location_data = LOCATION_DATA[type]
        rad = location_data['radius']
        parent_key = data[location_data['parent_key']]
        bounds = LOCATION_BOUNDS[parent_key]
        seed = generate_deterministic_seed(data['code'], data['name'])
        r = random.Random(seed)
        x = get_random_in_range(r, bounds[3], bounds[1])
        y = get_random_in_range(r, bounds[2], bounds[0])
        n,e,s,w = y+rad,x+rad,y-rad,x-rad

    polys = ((w,n), (e,n), (e,s), (w,s), (w,n))
    LOCATION_BOUNDS[data['code']] = (n,e,s,w)
    coord = f"ST_Point({x}, {y}, 4326)::geography"
    polygon = f"ST_GeographyFromText('SRID=4326;POLYGON(({', '.join((f'{x} {y}' for x,y in polys))}))')"
    return coord, polygon

def get_create_metric_group_if_not_exists_sql(mg):
    mg_record = get_metric_group_record(mg)
    insert_mg_sql = generate_sql('metric_groups', [mg_record])
    return get_insert_if_not_exists_sql(get_id_by_code_sql('metric_groups', mg), insert_mg_sql)

def get_create_metric_if_not_exists_sql(mg, m):
    m_record = get_metric_record(mg, m)
    insert_m_sql = generate_sql('metrics', [m_record])
    return get_insert_if_not_exists_sql(get_id_by_code_sql('metrics', m), insert_m_sql)

def generate_metric_sql():
    sqls = []
    for metric_group, metric_data in METRIC_DEFINITIONS.items():
        mg_sql = get_create_metric_group_if_not_exists_sql(metric_group)
        sqls.append(mg_sql)
        table_sql = get_id_for_table_sql(metric_group)
        idx = 1

        for metric, data in metric_data.items():
            metric_sql = get_create_metric_if_not_exists_sql(metric_group, metric)
            sqls.append(metric_sql)
            records, idx = generate_records_for_metric(metric_group, metric, data, idx)
            sqls.append(table_sql)
            sql = generate_sql(metric_group, records)
            sqls.append(sql)

    return sqls

def generate_location_sql(table_name, location_type, generate_record_callable):
    table_sql = get_id_for_table_sql(table_name)

    idx = 1
    records = []
    for data in LOCATIONS[location_type]:
        record = generate_record_callable(data, idx)
        records.append(record)
        idx += 1

    sql = generate_sql(table_name, records)
    return [table_sql, sql]

def get_random_in_range(r, minimum, maximum):
    return r.randint(int(minimum)*100, int(maximum)*100) / 100

def generate_geo_data_sql():
    table_sql = get_id_for_table_sql('geo_data')
    gd_count = get_geo_data_count()
    
    idx = 1
    records = []
    for location_type in LOCATION_ORDER:
        if location_type == 'Care provider':
            continue
        
        for datum in LOCATIONS[location_type]:
                record = generate_geo_data_record(location_type, datum, idx, gd_count)
                records.append(record)
                idx += 1
    
    sql = generate_sql('geo_data', records)
    return [table_sql, sql]

def generate_reference_sql():
    geo_data_sql = generate_geo_data_sql()
    country_sql = generate_location_sql('countries', 'National', generate_country_record)
    region_sql = generate_location_sql('regions', 'Regional', generate_region_record)
    la_sql = generate_location_sql('local_authorities', 'LA', generate_la_record)
    la_peers_sql = generate_local_authority_peers_sql()
    cp_sql = generate_location_sql('care_providers', 'Care provider', generate_care_provider_record)
    cpl_sql = generate_location_sql('care_provider_locations', 'CareProviderLocation', generate_cpl_record)

    return geo_data_sql + country_sql + region_sql + la_sql + la_peers_sql + cp_sql + cpl_sql

def generate_local_authority_peers_sql():
    la_codes = [loc['code'] for loc in LOCATIONS['LA']]

    if len(la_codes) < 2:
        return []

    values = []
    for la_code in la_codes:
        peer_rank = 1
        for peer_code in la_codes:
            if la_code == peer_code:
                continue
            values.append(f"('{la_code}', '{peer_code}', {peer_rank})")
            peer_rank += 1

    values_sql = ',\n         '.join(values)

    sql = f"""WITH candidate_peers AS (
    SELECT la.id AS local_authority_fk, p.peer_rank, peer.id AS peer_local_authority_fk
    FROM (VALUES
                 {values_sql}
    ) AS p(la_code, peer_code, peer_rank)
    JOIN local_authorities la ON la.code = p.la_code
    JOIN local_authorities peer ON peer.code = p.peer_code
    WHERE NOT EXISTS (
            SELECT 1
            FROM local_authority_peers lap
            WHERE lap.local_authority_fk = la.id
                AND lap.peer_local_authority_fk = peer.id
    )
), base AS (
    SELECT coalesce(max(id), 0) AS max_id FROM local_authority_peers
)
INSERT INTO local_authority_peers (id, local_authority_fk, peer_rank, peer_local_authority_fk, loaded_datetime)
SELECT base.max_id + row_number() OVER (ORDER BY candidate_peers.local_authority_fk, candidate_peers.peer_rank),
             candidate_peers.local_authority_fk,
             candidate_peers.peer_rank,
             candidate_peers.peer_local_authority_fk,
             CURRENT_TIMESTAMP
FROM candidate_peers
CROSS JOIN base;"""

    return [sql]

def generate_all_sql():
    ref_sql = generate_reference_sql()
    metric_sql = generate_metric_sql()

    return ref_sql + metric_sql

if __name__ == "__main__":
    sql = generate_all_sql()

    with open('/output/2-supplementary-data.sql', 'w') as f:
        for line in sql:
            f.write(line)
