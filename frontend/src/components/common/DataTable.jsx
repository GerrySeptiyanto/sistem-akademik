import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';

export function DataTable({
  columns,
  data = [],
  rowKey,
  loading = false,
  searchable = true,
  searchPlaceholder = 'Cari data...',
  searchKeys = [],
  toolbarExtra = null,
  emptyTitle = 'Tidak ada data',
  emptyDescription = 'Data belum tersedia atau tidak sesuai pencarian.',
  pageSize = 10,
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) => {
      const keys = searchKeys.length > 0 ? searchKeys : Object.keys(row);
      return keys.some((k) => {
        const val = row[k];
        return val !== null && val !== undefined && String(val).toLowerCase().includes(q);
      });
    });
  }, [data, query, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [query, data.length]);

  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  return (
    <div className="card">
      {(searchable || toolbarExtra) && (
        <div className="table-toolbar">
          {searchable ? (
            <div className="table-search">
              <Search size={16} className="table-search-icon" />
              <input
                type="search"
                className="table-search-input"
                placeholder={searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          ) : (
            <div />
          )}
          {toolbarExtra && <div className="flex-row">{toolbarExtra}</div>}
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : filteredData.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className={col.align === 'right' ? 'text-right' : ''}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((row, idx) => (
                  <tr key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? idx}>
                    {columns.map((col) => (
                      <td key={col.key} className={col.align === 'right' ? 'text-right' : ''}>
                        {col.render ? col.render(row) : row[col.key] ?? '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredData.length > pageSize && (
            <div className="table-pagination">
              <span>
                Menampilkan {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filteredData.length)} dari {filteredData.length}{' '}
                data
              </span>
              <div className="flex-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Sebelumnya
                </button>
                <span>
                  Halaman {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
