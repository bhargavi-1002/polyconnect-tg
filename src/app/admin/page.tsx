import { redirect } from 'next/navigation';
import { Shield } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { createClient } from '@/lib/supabase/server';

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('student_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || profile.role !== 'admin') {
    redirect('/dashboard');
  }

  const [{ count: collegesCount }, { count: notifCount }, { data: integrations }] =
    await Promise.all([
      supabase.from('colleges').select('*', { count: 'exact', head: true }),
      supabase.from('notifications').select('*', { count: 'exact', head: true }),
      supabase.from('integration_configurations').select('*'),
    ]);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6 text-violet-600" />
          POLYCONNECT TG Admin Console
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Polytechnic Colleges</p>
            <p className="text-2xl font-bold mt-1">{collegesCount ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Published Circulars</p>
            <p className="text-2xl font-bold mt-1">{notifCount ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">Integration Adapters</p>
            <p className="text-2xl font-bold mt-1">{integrations?.length ?? 0}</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
