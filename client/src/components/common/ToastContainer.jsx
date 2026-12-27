import { useToast } from '../../context/ToastContext.jsx';

/**
 * ToastContainer Component (Premium Light SaaS Theme)
 * Renders floating toast notifications across all screen sizes (mobile, tablet, desktop).
 * Supports 4 notification types: success, error, warning, info.
 * Includes manual dismissal, entrance transitions, and accessible ARIA markup.
 */
export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (!toasts || toasts.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Notification Alerts"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] sm:w-96 pointer-events-none"
    >
      {toasts.map((toast) => {
        const { id, type = 'info', title, message } = toast;

        let badgeStyle = 'bg-[#EAF2FF] text-[#2563EB] border-[#BFDBFE]';
        let accentBar = 'bg-[#2563EB]';
        let cardBorder = 'border-[#E2E8F0] hover:border-[#BFDBFE]';
        let iconSvg = (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );

        if (type === 'success') {
          badgeStyle = 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]';
          accentBar = 'bg-[#0F9F79]';
          cardBorder = 'border-[#E2E8F0] hover:border-[#A7F3D0]';
          iconSvg = (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          );
        } else if (type === 'error') {
          badgeStyle = 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
          accentBar = 'bg-[#DC2626]';
          cardBorder = 'border-[#E2E8F0] hover:border-[#FECACA]';
          iconSvg = (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          );
        } else if (type === 'warning') {
          badgeStyle = 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]';
          accentBar = 'bg-[#F59E0B]';
          cardBorder = 'border-[#E2E8F0] hover:border-[#FDE68A]';
          iconSvg = (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          );
        }

        return (
          <div
            key={id}
            role="alert"
            aria-live="polite"
            className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 p-4 pl-4.5 rounded-xl bg-white border ${cardBorder} shadow-lg shadow-slate-900/8 transition-all duration-200 dt-toast-enter`}
          >
            {/* Subtle Left Accent Stripe */}
            <span className={`absolute left-0 top-0 bottom-0 w-1 ${accentBar}`} aria-hidden="true" />

            {/* Type Icon Badge */}
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${badgeStyle}`}>
              {iconSvg}
            </div>

            {/* Notification Content */}
            <div className="flex-1 min-w-0 pr-1">
              {title && (
                <h4 className="text-sm font-semibold text-[#172033] leading-tight truncate">
                  {title}
                </h4>
              )}
              <p className="text-xs text-[#64748B] leading-relaxed break-words mt-0.5">
                {message}
              </p>
            </div>

            {/* Dismissal Close Button */}
            <button
              type="button"
              onClick={() => removeToast(id)}
              aria-label="Dismiss notification"
              className="text-[#64748B] hover:text-[#172033] transition p-1 -mr-1 -mt-1 rounded-lg hover:bg-[#F1F5F9] shrink-0"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        );
      })}
    </aside>
  );
}
