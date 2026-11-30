import React, { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../context/I18nContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { NotificationItem } from '../types/index.ts';
import { EmptyState } from './ui/FeedbackStates.tsx';

interface Props {
  onOpenSubmission?: (submissionId: number) => void;
  onNotificationsChanged?: () => void;
}

export function NotificationsView({ onOpenSubmission, onNotificationsChanged }: Props) {
  const { apiFetch } = useAuth();
  const { lang, t } = useI18n();
  const toast = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  const load = () => {
    apiFetch<{ notifications: NotificationItem[] }>('/api/notifications').then((d) => setItems(d.notifications));
  };

  useEffect(() => {
    load();
  }, []);

  const unreadCount = useMemo(() => items.filter((n) => !n.is_read).length, [items]);
  const visibleItems = useMemo(
    () => (filter === 'unread' ? items.filter((n) => !n.is_read) : items),
    [items, filter]
  );

  const markOneRead = async (id: number) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'POST' });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    onNotificationsChanged?.();
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    onNotificationsChanged?.();
    toast.success(t('सबै सूचना पढिएको चिन्ह लगाइयो।', 'All notifications marked as read.'));
  };

  const handleChangePass = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPassMsg(res.message);
      toast.success(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed';
      setPassErr(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#0F294D]" />
            <h2 className="text-base font-bold text-[#0F294D]">{t('सूचना तथा सन्देशहरू', 'Notifications & Alerts')}</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex bg-slate-100 p-0.5 rounded-md text-xs">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-2.5 py-1 rounded font-semibold ${
                  filter === 'all' ? 'bg-white text-[#0F294D] shadow-sm' : 'text-slate-600'
                }`}
              >
                {t('सबै', 'All')} ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`px-2.5 py-1 rounded font-semibold ${
                  filter === 'unread' ? 'bg-white text-[#0F294D] shadow-sm' : 'text-slate-600'
                }`}
              >
                {t('नपढिएका', 'Unread')} ({unreadCount})
              </button>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {t('सबै पढिएको चिन्ह लगाउनुहोस्', 'Mark All Read')}
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {visibleItems.length === 0 ? (
            <EmptyState
              title={filter === 'unread' ? t('नपढिएको सूचना छैन।', 'No unread notifications.') : t('कुनै सूचना छैन।', 'No notifications.')}
              description={t('नयाँ प्रतिवेदन वा समीक्षासम्बन्धी सन्देशहरू यहाँ देखिनेछन्।', 'New submission or review alerts will appear here.')}
            />
          ) : (
            visibleItems.map((n) => (
              <div
                key={n.id}
                className={`py-3.5 px-3 flex items-start justify-between gap-4 rounded ${
                  n.is_read ? 'opacity-75' : 'bg-blue-50/40'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      n.is_read ? 'bg-slate-300' : 'bg-[#B91C1C]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F294D]">{lang === 'ne' ? n.title_np : n.title_en}</p>
                    <p className="text-xs text-slate-700 mt-1">{lang === 'ne' ? n.message_np : n.message_en}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{n.created_at}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markOneRead(n.id)}
                      className="text-[11px] font-medium text-slate-500 hover:text-[#0F294D]"
                    >
                      {t('पढिएको', 'Mark read')}
                    </button>
                  )}
                  {n.link_submission_id && onOpenSubmission && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.is_read) void markOneRead(n.id);
                        onOpenSubmission(n.link_submission_id!);
                      }}
                      className="text-xs font-semibold text-[#0F294D] hover:underline"
                    >
                      {t('खोल्नुहोस्', 'Open')}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Password Change Panel */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="w-4 h-4 text-[#0F294D]" />
          <h3 className="text-sm font-bold text-[#0F294D]">{t('पासवर्ड परिवर्तन', 'Change Password')}</h3>
        </div>
        {passErr && <div className="mb-3 p-2.5 rounded bg-red-50 border border-red-200 text-xs text-red-800">{passErr}</div>}
        {passMsg && <div className="mb-3 p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{passMsg}</div>}
        <form onSubmit={handleChangePass} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">{t('हालको पासवर्ड', 'Current Password')}</label>
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">{t('नयाँ पासवर्ड (कम्तीमा ६ अक्षर)', 'New Password (min 6 chars)')}</label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 pr-10 py-2 border border-slate-300 rounded"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label={showNewPassword ? t('पासवर्ड लुकाउनुहोस्', 'Hide password') : t('पासवर्ड देखाउनुहोस्', 'Show password')}
                aria-pressed={showNewPassword}
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button type="submit" className="w-full py-2 bg-[#0F294D] text-white font-semibold rounded hover:bg-[#173a6b]">
            {t('पासवर्ड अद्यावधिक गर्नुहोस्', 'Update Password')}
          </button>
        </form>
      </div>
    </div>
  );
}
