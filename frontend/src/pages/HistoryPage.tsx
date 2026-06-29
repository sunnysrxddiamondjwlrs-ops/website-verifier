import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  deleteHistoryItem,
  exportHistory,
  fetchHistory,
  fetchHistoryItem,
} from '@/services/history.service';
import { getApiErrorMessage } from '@/services/http';
import { useToast } from '@/context/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import { downloadBlob } from '@/lib/download';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loader } from '@/components/ui/Loader';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { SearchInput } from '@/components/ui/SearchInput';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScoreBadge, StatusBadge } from '@/components/ui/Badge';
import { AnalysisDetail } from '@/components/AnalysisDetail';
import type { HistoryDetail, HistorySummary, WebsiteCheckStatus } from '@/types/api';

const PAGE_SIZE = 10;
const STATUS_OPTIONS: Array<{ value: '' | WebsiteCheckStatus; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'valid', label: 'Valid' },
  { value: 'invalid', label: 'Invalid' },
  { value: 'unreachable', label: 'Unreachable' },
];

const columnHelper = createColumnHelper<HistorySummary>();

export function HistoryPage() {
  const toast = useToast();
  const [rows, setRows] = useState<HistorySummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | WebsiteCheckStatus>('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [detail, setDetail] = useState<HistoryDetail | null>(null);

  const debouncedSearch = useDebounce(search);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchHistory({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: status || undefined,
      });
      setRows(result.items);
      setTotalPages(result.pagination.totalPages);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  // Reset to first page whenever filters change.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  const handleView = useCallback(
    async (id: string) => {
      try {
        setDetail(await fetchHistoryItem(id));
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [toast],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await deleteHistoryItem(id);
        toast.success('Record deleted');
        void load();
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [load, toast],
  );

  const handleExport = async (): Promise<void> => {
    setExporting(true);
    try {
      const blob = await exportHistory();
      downloadBlob(blob, 'srx-history.xlsx');
      toast.success('Export downloaded');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor('finalUrl', {
        header: 'URL',
        cell: (info) => (
          <span className="block max-w-xs truncate text-slate-700 dark:text-slate-200">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor('score', {
        header: 'Score',
        cell: (info) => <ScoreBadge score={info.getValue()} />,
      }),
      columnHelper.accessor('httpsEnabled', {
        header: 'HTTPS',
        cell: (info) => (info.getValue() ? 'Yes' : 'No'),
      }),
      columnHelper.accessor('createdAt', {
        header: 'Checked',
        cell: (info) => new Date(info.getValue()).toLocaleString(),
      }),
      columnHelper.display({
        id: 'actions',
        header: '',
        cell: (info) => (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => void handleView(info.row.original.id)}>
              View
            </Button>
            <Button variant="danger" size="sm" onClick={() => void handleDelete(info.row.original.id)}>
              Delete
            </Button>
          </div>
        ),
      }),
    ],
    [handleView, handleDelete],
  );

  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel() });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">History</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Every validation you've run, searchable and exportable.
          </p>
        </div>
        <Button variant="secondary" onClick={handleExport} isLoading={exporting}>
          Export to Excel
        </Button>
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by URL…" />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as '' | WebsiteCheckStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <Loader label="Loading history…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No records found" hint="Run a validation to populate your history." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-400 dark:border-slate-800">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="py-2 pr-4 font-medium">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="py-2.5 pr-4 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </Card>

      <Modal open={Boolean(detail)} title="Validation details" onClose={() => setDetail(null)}>
        {detail && <AnalysisDetail analysis={detail.analysis} />}
      </Modal>
    </div>
  );
}
