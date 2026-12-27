import React, { useState, useEffect, useRef } from 'react';
import { fetchNotificationsApi, markNotificationReadApi, markAllNotificationsReadApi } from '../../services/api';
import { BellIcon } from '../common/Icons.jsx';

export default function NotificationDrawer({ token }) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (token) {
      loadNotifications();
    }
  }, [token]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  async function loadNotifications() {
    setLoading(true);
    try {
      const res = await fetchNotificationsApi(token, { page: 1 });
      setNotifications(res.notifications || []);
      setUnreadCount(res.unread_count || 0);
    } catch (err) {
      console.warn('Failed to fetch notifications:', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkRead(id) {
    try {
      await markNotificationReadApi(id, token);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true, status: 'read' } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsReadApi(token);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true, status: 'read' })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) loadNotifications();
        }}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={isOpen}
        className="relative p-2 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] border border-transparent hover:border-[#E2E8F0] transition"
        title="Notifications"
      >
        <BellIcon className="w-5 h-5" />

        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-[18px] px-1 items-center justify-center rounded-full bg-[#DC2626] text-[10px] font-bold text-white ring-2 ring-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[calc(100vw-2rem)] sm:w-96 rounded-2xl bg-white shadow-xl shadow-slate-900/10 border border-[#E2E8F0] z-50 overflow-hidden dt-modal-enter">
          <div className="px-4 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex justify-between items-center gap-3">
            <div>
              <h3 className="font-display font-bold text-sm text-[#172033]">Notifications</h3>
              <p className="text-xs text-[#64748B]">
                {unreadCount} unread message{unreadCount === 1 ? '' : 's'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs text-[#2563EB] hover:text-[#1D4ED8] font-semibold px-2.5 py-1 rounded-lg hover:bg-[#EAF2FF] transition"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5F9]">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                <div className="w-5 h-5 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <div className="w-10 h-10 rounded-full bg-[#F1F5F9] text-[#64748B] mx-auto flex items-center justify-center">
                  <BellIcon className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#172033]">All caught up</p>
                <p className="text-xs text-[#64748B]">No notifications yet.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 transition-colors ${
                    n.is_read ? 'bg-white hover:bg-[#F8FAFC]' : 'bg-[#EAF2FF]/45 hover:bg-[#EAF2FF]/70'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-semibold text-xs text-[#172033] flex items-center gap-1.5">
                      {!n.is_read && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                      )}
                      <span>{n.title}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-semibold tracking-wider bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0] shrink-0">
                      {n.channel}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                    {n.message}
                  </p>
                  <div className="mt-2.5 flex justify-between items-center text-[11px] text-[#64748B]">
                    <span>{new Date(n.created_at).toLocaleDateString()}</span>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="text-[#2563EB] hover:text-[#1D4ED8] font-semibold"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
