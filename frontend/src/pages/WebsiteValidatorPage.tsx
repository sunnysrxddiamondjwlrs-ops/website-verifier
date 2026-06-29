import { useState, type FormEvent } from 'react';
import { checkWebsite } from '@/services/website.service';
import { getApiErrorMessage } from '@/services/http';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AnalysisDetail } from '@/components/AnalysisDetail';
import type { WebsiteAnalysis } from '@/types/api';

export function WebsiteValidatorPage() {
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<WebsiteAnalysis | null>(null);

  const onSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!url.trim()) {
      return;
    }
    setLoading(true);
    try {
      const result = await checkWebsite(url.trim());
      setAnalysis(result.analysis);
      toast.success('Website analyzed');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Website Validator</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Enter a URL to audit HTTPS, SEO, contact details, social profiles, and technologies.
        </p>
      </div>

      <Card>
        <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="example.com"
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <Button type="submit" isLoading={loading} disabled={!url.trim()}>
            Validate
          </Button>
        </form>
      </Card>

      {analysis && (
        <Card>
          <AnalysisDetail analysis={analysis} />
        </Card>
      )}
    </div>
  );
}
