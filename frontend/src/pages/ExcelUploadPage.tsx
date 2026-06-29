import { useState } from 'react';
import { importSpreadsheet } from '@/services/website.service';
import { getApiErrorMessage } from '@/services/http';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { UploadBox } from '@/components/UploadBox';
import { ScoreBadge, StatusBadge } from '@/components/ui/Badge';
import type { ImportSummary } from '@/types/api';

export function ExcelUploadPage() {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const onValidate = async (): Promise<void> => {
    if (!file) {
      return;
    }
    setLoading(true);
    setSummary(null);
    try {
      const result = await importSpreadsheet(file);
      setSummary(result);
      toast.success(`Validated ${result.processed} website(s)`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Excel Import</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload an .xlsx or .csv file of URLs to validate them all in bulk.
        </p>
      </div>

      <Card className="space-y-4">
        <UploadBox onFileSelected={setFile} disabled={loading} />
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {file ? `Selected: ${file.name}` : 'No file selected'}
          </span>
          <Button onClick={onValidate} isLoading={loading} disabled={!file}>
            {loading ? 'Validating…' : 'Validate all'}
          </Button>
        </div>
      </Card>

      {summary && (
        <Card>
          <div className="mb-4 flex flex-wrap gap-4 text-sm">
            <span className="text-slate-600 dark:text-slate-300">
              Found <strong>{summary.totalFound}</strong>
            </span>
            <span className="text-emerald-600">Valid {summary.valid}</span>
            <span className="text-red-600">Invalid {summary.invalid}</span>
            <span className="text-amber-600">Unreachable {summary.unreachable}</span>
            {summary.skipped > 0 && (
              <span className="text-slate-400">Skipped {summary.skipped} (over limit)</span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">URL</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Score</th>
                </tr>
              </thead>
              <tbody>
                {summary.results.map((result) => (
                  <tr key={result.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="max-w-xs truncate py-2 pr-4 text-slate-700 dark:text-slate-200">
                      {result.analysis.finalUrl}
                    </td>
                    <td className="py-2 pr-4">
                      <StatusBadge status={result.analysis.status} />
                    </td>
                    <td className="py-2 pr-4">
                      <ScoreBadge score={result.analysis.score} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
