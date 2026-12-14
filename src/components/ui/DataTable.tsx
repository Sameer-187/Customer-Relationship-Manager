import React, { useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  label: string;
  type?: 'text' | 'number';
  sortable?: boolean;
  align?: 'left' | 'right';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  isRowHeader?: boolean;
}

interface DataTableProps<T extends { id: string }> {
  caption: string;
  columns: TableColumn<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  responsiveStack?: boolean;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function DataTable<T extends { id: string }>({
  caption,
  columns,
  rows,
  onRowClick,
  emptyMessage = 'No records match the current filters.',
  responsiveStack = true,
}: DataTableProps<T>) {
  const captionId = useId();
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('ascending');
  const [announcement, setAnnouncement] = useState('');

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return rows;
    const factor = sortDir === 'ascending' ? 1 : -1;
    const getVal = col.sortValue;
    return [...rows].sort((a, b) => {
      const va = getVal(a);
      const vb = getVal(b);
      if (col.type === 'number') {
        return factor * (Number(va) - Number(vb));
      }
      return factor * collator.compare(String(va), String(vb));
    });
  }, [rows, columns, sortKey, sortDir]);

  const handleSort = (col: TableColumn<T>) => {
    if (!col.sortable || !col.sortValue) return;
    const nextDir: 'ascending' | 'descending' =
      sortKey === col.key && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortKey(col.key);
    setSortDir(nextDir);
    setAnnouncement(`Sorted by ${col.label}, ${nextDir}, ${rows.length} rows`);
  };

  return (
    <div className="relative rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div role="status" className="sr-only-live">
        {announcement}
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className={`table-wrapper max-h-[640px] rounded-xl ${responsiveStack ? 'crm-table-responsive' : ''}`}
      >
        <table className="crm-table min-w-[680px] text-left text-sm">
          <caption id={captionId} className="sr-only">
            {caption}
          </caption>
          <thead className="bg-[#F8FAFC] text-xs uppercase tracking-wider text-[#64748B]">
            <tr>
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const alignRight = col.align === 'right';
                return (
                  <th
                    key={col.key}
                    scope="col"
                    data-type={col.type ?? 'text'}
                    aria-sort={isSorted ? sortDir : undefined}
                    className={`border-b border-[#E2E8F0] bg-[#F8FAFC] font-semibold ${
                      col.sortable ? '' : 'px-4 py-2.5'
                    } ${alignRight ? 'text-right' : ''}`}
                  >
                    {col.sortable && col.sortValue ? (
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort(col)}
                        className={alignRight ? 'justify-end' : 'justify-start'}
                      >
                        <span>{col.label}</span>
                        <span aria-hidden="true" className="sort-icon-idle inline-flex text-[#94A3B8]">
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </span>
                        <span aria-hidden="true" className="sort-icon-asc inline-flex">
                          <ArrowUp className="h-3.5 w-3.5" />
                        </span>
                        <span aria-hidden="true" className="sort-icon-desc inline-flex">
                          <ArrowDown className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    ) : (
                      <span>{col.label}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {sortedRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-[#64748B]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sortedRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors ${
                    onRowClick ? 'cursor-pointer hover:bg-[#F8FAFC]' : 'hover:bg-[#F8FAFC]/60'
                  }`}
                >
                  {columns.map((col, idx) => {
                    const isRowHeader = col.isRowHeader ?? idx === 0;
                    const rawVal = col.sortValue ? String(col.sortValue(row)) : undefined;
                    if (isRowHeader) {
                      return (
                        <th
                          key={col.key}
                          scope="row"
                          data-value={rawVal}
                          className="bg-white px-4 py-3 font-medium text-[#0F172A] lg:sticky lg:inset-inline-start-0"
                        >
                          {col.render(row)}
                        </th>
                      );
                    }
                    return (
                      <td
                        key={col.key}
                        data-label={col.label}
                        data-value={rawVal}
                        className={`px-4 py-3 text-[#0F172A] ${col.align === 'right' ? 'text-right tabular-nums' : ''}`}
                      >
                        {col.render(row)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
