import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push('...');
    }
    result.push(sorted[i]);
  }
  return result;
}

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
  emptyAction = null,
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
  const currentPage = Math.min(page, totalPages);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const pageNumbers = useMemo(
    () => buildPageNumbers(currentPage, totalPages),
    [currentPage, totalPages],
  );

  function handleQueryChange(nextVal) {
    setQuery(nextVal);
    setPage(1);
  }

  return (
    <div className="card">
      {(searchable || toolbarExtra) && (
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            {searchable && (
              <div className="table-search">
                <Search size={15} className="table-search-icon" />
                <input
                  type="search"
                  className="table-search-input"
                  placeholder={searchPlaceholder}
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    className="table-search-clear"
                    onClick={() => handleQueryChange('')}
                    aria-label="Bersihkan pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}
            {toolbarExtra && <div className="flex-row">{toolbarExtra}</div>}
          </div>
          {!loading && (
            <span className="table-count-meta">
              {filteredData.length} dari {data.length} entri
            </span>
          )}
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : filteredData.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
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
              <span className="tabular-nums">
                Menampilkan {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filteredData.length)} dari {filteredData.length}{' '}
                data
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="pagination-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft size={14} />
                  <span>Sebelumnya</span>
                </button>

                {pageNumbers.map((item, idx) =>
                  item === '...' ? (
                    <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: 'var(--color-text-muted)' }}>
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      className={`pagination-btn tabular-nums ${currentPage === item ? 'active' : ''}`}
                      onClick={() => setPage(item)}
                      aria-current={currentPage === item ? 'page' : undefined}
                    >
                      {item}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  className="pagination-btn"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Halaman berikutnya"
                >
                  <span>Berikutnya</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
