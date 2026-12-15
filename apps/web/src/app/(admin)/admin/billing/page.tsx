'use client';
import { DollarSign, Users, TrendingUp, Smartphone, Check, X, History } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/features/admin/api/admin-api';
import { billingApi } from '@/features/billing/api/billing-api';
import { queryKeys } from '@/lib/query/keys';
import { PageHeader } from '@/components/common/page-header';
import { QueryBoundary } from '@/components/common/query-boundary';
import { StatCard } from '@/components/common/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { formatMoney, timeAgo } from '@/lib/utils';

/**
 * Pending direct-GCash payments queue. The admin checks the transfer in
 * their GCash app (match the reference number + amount) and approves —
 * approval activates the buyer's plan through the normal payment pipeline.
 */
function ManualGcashQueue() {
  const qc = useQueryClient();
  const pending = useQuery({ queryKey: ['admin', 'manual-gcash-pending'], queryFn: billingApi.manualPending, refetchInterval: 60_000 });
  const settle = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' }) =>
      action === 'approve' ? billingApi.manualApprove(id) : billingApi.manualReject(id),
    onSuccess: (_d, v) => {
      toast.success(v.action === 'approve' ? 'Payment approved — plan activated' : 'Payment rejected');
      qc.invalidateQueries({ queryKey: ['admin', 'manual-gcash-pending'] });
    },
    onError: (err) => toast.fromError(err, 'Could not settle payment'),
  });
  const rows = pending.data ?? [];

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-primary" /> GCash payments awaiting verification
          {rows.length > 0 ? <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-600">{rows.length}</span> : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <QueryBoundary isLoading={pending.isLoading} isError={pending.isError} isEmpty={rows.length === 0} emptyTitle="Walang pending" emptyDescription="Lalabas dito ang mga GCash payment na naghihintay ng approval.">
          <div className="divide-y">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm">
                <div>
                  <p className="font-medium">{r.email}</p>
                  <p className="text-muted-foreground">
                    {r.plan} · <span className="font-mono font-semibold text-foreground">{formatMoney(r.amountMinor)}</span> ·
                    Ref <span className="font-mono">{r.referenceNo}</span> · {timeAgo(r.submittedAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" disabled={settle.isPending} onClick={() => settle.mutate({ id: r.id, action: 'approve' })}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" disabled={settle.isPending} onClick={() => settle.mutate({ id: r.id, action: 'reject' })}>
                    <X className="h-4 w-4" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

const STATUS_STYLES: Record<string, string> = {
  succeeded: 'bg-emerald-500/15 text-emerald-600',
  processing: 'bg-amber-500/15 text-amber-600',
  failed: 'bg-rose-500/15 text-rose-600',
  refunded: 'bg-slate-500/15 text-slate-600',
};
const STATUS_LABEL: Record<string, string> = {
  succeeded: 'Approved', processing: 'Pending', failed: 'Rejected', refunded: 'Refunded',
};

/**
 * Full GCash payment history — pending, approved AND rejected. The pending-only
 * queue above hides a payment the moment it is settled; this view keeps every
 * approved payer on record with their reference number, sender mobile, amount,
 * and who approved it and when.
 */
function ManualGcashHistory() {
  const all = useQuery({ queryKey: ['admin', 'manual-gcash-all'], queryFn: () => billingApi.manualAll(), refetchInterval: 120_000 });
  const rows = all.data ?? [];

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" /> All GCash payments
          {rows.length > 0 ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{rows.length}</span> : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <QueryBoundary isLoading={all.isLoading} isError={all.isError} isEmpty={rows.length === 0} emptyTitle="Wala pang record" emptyDescription="Lalabas dito ang lahat ng GCash payment — pending, approved, at rejected.">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="px-6 py-3 font-medium">Payer</th>
                  <th className="px-4 py-3 font-medium">Plan / Amount</th>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Sender mobile</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Approved by / when</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-6 py-4 font-medium">{r.email}</td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {r.plan} · <span className="font-mono font-semibold text-foreground">{formatMoney(r.amountMinor)}</span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs">{r.referenceNo}</td>
                    <td className="px-4 py-4 font-mono text-xs">{r.payerMobile ?? '—'}</td>
                    <td className="px-4 py-4">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[r.status] ?? 'bg-muted text-muted-foreground'}`}>
                        {STATUS_LABEL[r.status] ?? r.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-muted-foreground">
                      {r.settledBy ? <>{r.settledBy}<br /></> : null}
                      {r.settledAt ? timeAgo(r.settledAt) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryBoundary>
      </CardContent>
    </Card>
  );
}

export default function AdminBillingPage() {
  const query = useQuery({ queryKey: [...queryKeys.admin.analytics, 'billing'], queryFn: adminApi.billingOverview });
  const o = (query.data as { mrrMinor?: number; activeSubscribers?: number; churnRate?: number } | undefined) ?? {};
  return (
    <div>
      <PageHeader title="Billing" description="Revenue, subscriptions, and GCash payment approvals." />
      <QueryBoundary isLoading={query.isLoading} isError={query.isError}>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="MRR" value={o.mrrMinor != null ? formatMoney(o.mrrMinor) : '—'} icon={DollarSign} accent="success" />
          <StatCard label="Active subscribers" value={o.activeSubscribers ?? '—'} icon={Users} accent="primary" />
          <StatCard label="Churn" value={o.churnRate != null ? `${o.churnRate}%` : '—'} icon={TrendingUp} accent="warning" />
        </div>
      </QueryBoundary>
      <ManualGcashQueue />
      <ManualGcashHistory />
    </div>
  );
}
