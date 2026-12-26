'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FolderLock, Upload, Download, Trash2, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';

interface DocItem {
  id: string;
  title: string;
  category: string;
  file_name: string;
  file_path: string;
  uploaded_at: string;
}

export default function DocumentsPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('marksheet');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  async function load() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);
    const { data } = await supabase
      .from('documents')
      .select('*')
      .eq('user_id', user.id)
      .order('uploaded_at', { ascending: false });
    setDocs((data as DocItem[]) || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !userId) return;
    setUploading(true);
    const supabase = createClient();
    const path = `${userId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('polyconnect-documents').upload(path, file);
    if (!error) {
      await supabase.from('documents').insert({
        user_id: userId,
        title: title || file.name,
        category,
        file_name: file.name,
        file_path: path,
        mime_type: file.type || 'application/pdf',
        file_size_bytes: file.size,
      });
    }
    setTitle('');
    setFile(null);
    setUploading(false);
    await load();
  }

  async function handleDownload(doc: DocItem) {
    const supabase = createClient();
    const { data } = await supabase.storage
      .from('polyconnect-documents')
      .createSignedUrl(doc.file_path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }

  async function handleDelete(doc: DocItem) {
    const supabase = createClient();
    await supabase.storage.from('polyconnect-documents').remove([doc.file_path]);
    await supabase.from('documents').delete().eq('id', doc.id);
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FolderLock className="h-6 w-6 text-indigo-600" />
            Cloud Document Locker
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Private encrypted storage for marksheets, POLYCET rank cards, and hall tickets.
          </p>
        </div>

        {!userId ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
            <p className="text-sm font-semibold">
              Optional Cloud Sign-In Required for Private File Storage
            </p>
            <p className="text-xs text-slate-500">
              All other features (SBTET Results, Attendance, POLYCET, Materials) work without login.
            </p>
            <Link
              href="/login"
              className="inline-block rounded-xl bg-indigo-600 text-white px-4 py-2 text-xs font-semibold"
            >
              Sign In for Cloud Locker
            </Link>
          </div>
        ) : (
          <>
            <form
              onSubmit={handleUpload}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                placeholder="Document Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="marksheet">SBTET Marksheet</option>
                <option value="hall_ticket">Hall Ticket</option>
                <option value="certificate">Certificate / Fee Receipt</option>
                <option value="academic">Other Document</option>
              </select>
              <input
                type="file"
                required
                accept=".pdf,image/png,image/jpeg,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={uploading}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold py-2"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Upload
              </button>
            </form>

            <div className="space-y-2.5">
              {docs.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-bold">{d.title}</p>
                    <p className="text-xs text-slate-500">
                      {d.category} • {formatDate(d.uploaded_at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleDownload(d)} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                      <Download className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => handleDelete(d)} className="p-2 rounded-lg text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
