const SORTS = [
  { value: 'new', label: 'New' },
  { value: 'top', label: 'Top' }
];

export function SortTabs({ sort, onChange }) {
  return (
    <div className="card tab-bar">
      {SORTS.map(({ value, label }) => (
        <button
          key={value}
          className={`tab ${sort === value ? 'tab-active' : ''}`}
          aria-pressed={sort === value}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button className="btn-secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}
