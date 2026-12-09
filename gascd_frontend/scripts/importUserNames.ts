// The name columns of an import CSV row. A row gives either name, or both
// first_name and last_name (which win over name when given).
export type NameColumns = {
  name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
};

export type RowNames = {
  // Saved as both name and registeredName
  name: string;
  firstName: string | null;
  lastName: string | null;
};

export type RowNamesResult =
  | { ok: true; names: RowNames }
  | { ok: false; error: string };

export function namesForRow(row: NameColumns): RowNamesResult {
  const first = (row.first_name ?? '').trim();
  const last = (row.last_name ?? '').trim();
  const name = (row.name ?? '').trim();

  if (first && last) {
    return {
      ok: true,
      names: { name: `${first} ${last}`, firstName: first, lastName: last },
    };
  }
  if (first || last) {
    return { ok: false, error: 'first_name and last_name must both be given' };
  }
  if (name) {
    return { ok: true, names: { name, firstName: null, lastName: null } };
  }
  return { ok: false, error: 'missing name (or first_name and last_name)' };
}
