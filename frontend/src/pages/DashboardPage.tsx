import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchHistoryStats } from '@/services/history.service';
import { getApiErrorMessage } from '@/services/http';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Loader } from '@/components/ui/Loader';
import type { HistoryStats } from '@/types/api';

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </Card>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchHistoryStats()
      .then((data) => active && setStats(data))
      .catch((error) => active && toast.error(getApiErrorMessage(error)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) {
    return <Loader label="Loading dashboard…" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Here's an overview of your website validation activity.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total websites" value={stats?.totalWebsites ?? 0} />
        <StatCard label="Today's checks" value={stats?.todayChecks ?? 0} />
        <StatCard label="Average score" value={`${stats?.averageScore ?? 0}/100`} />
        <StatCard
          label="Valid"
          value={stats?.statusBreakdown.valid ?? 0}
          hint={`${stats?.statusBreakdown.invalid ?? 0} invalid · ${stats?.statusBreakdown.unreachable ?? 0} unreachable`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Validate a website</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Run a full SEO & tech audit.</p>
          </div>
          <Link
            to="/validator"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Open
          </Link>
        </Card>
        <Card className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Bulk import</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Validate many URLs from Excel/CSV.</p>
          </div>
          <Link
            to="/import"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Open
          </Link>
        </Card>
      </div>
    </div>
  );
}
