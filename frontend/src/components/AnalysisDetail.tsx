import type { ReactNode } from 'react';
import { ScoreBadge, StatusBadge } from '@/components/ui/Badge';
import type { TechnologyFlags, WebsiteAnalysis } from '@/types/api';

const techLabels: Record<keyof TechnologyFlags, string> = {
  shopify: 'Shopify',
  wordpress: 'WordPress',
  googleAnalytics: 'Google Analytics',
  googleTagManager: 'Google Tag Manager',
  facebookPixel: 'Facebook Pixel',
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-700 dark:text-slate-200">{children}</dd>
    </div>
  );
}

function Chip({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span
      className={
        active
          ? 'rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
          : 'rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-400 dark:bg-slate-800'
      }
    >
      {children} {active ? '✓' : '—'}
    </span>
  );
}

export function AnalysisDetail({ analysis }: { analysis: WebsiteAnalysis }) {
  const socials = Object.entries(analysis.social);
  const pages = Object.entries(analysis.pages);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={analysis.finalUrl}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-brand-600 hover:underline dark:text-brand-400"
        >
          {analysis.finalUrl}
        </a>
        <StatusBadge status={analysis.status} />
        <ScoreBadge score={analysis.score} />
      </div>

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Field label="HTTPS">{analysis.httpsEnabled ? 'Yes' : 'No'}</Field>
        <Field label="HTTP code">{analysis.statusCode || '—'}</Field>
        <Field label="Response">{analysis.responseTimeMs} ms</Field>
        <Field label="Meta tags">{analysis.seo.metaTagCount}</Field>
      </dl>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">SEO</h4>
        <dl className="grid gap-3 sm:grid-cols-2">
          <Field label="Title">{analysis.seo.title ?? '—'}</Field>
          <Field label="Description">{analysis.seo.description ?? '—'}</Field>
          <Field label="Canonical">{analysis.seo.canonical ?? '—'}</Field>
          <Field label="Robots meta">{analysis.seo.robots ?? '—'}</Field>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Chip active={analysis.seo.hasSitemap}>sitemap.xml</Chip>
          <Chip active={analysis.seo.hasRobotsTxt}>robots.txt</Chip>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Technologies</h4>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(techLabels) as Array<keyof TechnologyFlags>).map((key) => (
            <Chip key={key} active={analysis.technologies[key]}>
              {techLabels[key]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Emails">
          {analysis.emails.length ? analysis.emails.join(', ') : '—'}
        </Field>
        <Field label="Phones">
          {analysis.phones.length ? analysis.phones.join(', ') : '—'}
        </Field>
      </div>

      {socials.length > 0 && (
        <Field label="Social profiles">
          <div className="flex flex-wrap gap-2">
            {socials.map(([name, url]) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium capitalize text-brand-700 hover:underline dark:bg-brand-950/60 dark:text-brand-300"
              >
                {name}
              </a>
            ))}
          </div>
        </Field>
      )}

      {pages.length > 0 && (
        <Field label="Key pages">
          <div className="flex flex-wrap gap-2">
            {pages.map(([name, url]) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600 hover:underline dark:bg-slate-800 dark:text-slate-300"
              >
                {name}
              </a>
            ))}
          </div>
        </Field>
      )}
    </div>
  );
}
