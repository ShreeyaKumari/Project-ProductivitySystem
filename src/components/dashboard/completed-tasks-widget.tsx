'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getTasksFromLocalStorage } from '@/lib/task-storage';

export function CompletedTasksWidget() {
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const load = () => {
      const tasks = getTasksFromLocalStorage();
      setTotal(tasks.length);
      setDone(tasks.filter((t) => t.status === 'done').length);
    };

    load();
    window.addEventListener('deyweaver-tasks-updated', load);
    return () => window.removeEventListener('deyweaver-tasks-updated', load);
  }, []);

  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-primary" />
          Completed Tasks
        </CardTitle>
        <CardDescription>
          {total === 0
            ? 'No tasks yet. Add some to start tracking progress.'
            : `${done} of ${total} task${total === 1 ? '' : 's'} completed`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Progress value={pct} />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{pct}% done</span>
          <span>{total - done} remaining</span>
        </div>
      </CardContent>
    </Card>
  );
}
