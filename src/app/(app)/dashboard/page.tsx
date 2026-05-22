"use client";

import { PageHeader } from '@/components/layout/page-header';
import { useAuth } from '@/hooks/use-auth';
import { QuoteWidget } from '@/components/dashboard/quote-widget';
import { CompletedTasksWidget } from '@/components/dashboard/completed-tasks-widget';

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.displayName?.trim().split(/\s+/)[0];
  const greetingName = firstName || 'there';

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back ${greetingName}`}
        description="Live updates and quick actions for your day."
      />

      <QuoteWidget />
      <CompletedTasksWidget />
    </div>
  );
}
