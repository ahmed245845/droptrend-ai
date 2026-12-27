import { createContext, useContext, useState, useCallback, useRef } from 'react';

const ToastContext = createContext(null);

let toastIdCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    // Clear timer if active
    if (timersRef.current.has(id)) {
      clearTimeout(timersRef.current.get(id));
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ type = 'info', title = null, message = '', duration = 4000 }) => {
      if (!message) return null;

      // Prevent immediate duplicate notifications within active toasts
      const isDuplicate = toasts.some(
        (t) => t.type === type && t.message === message
      );
      if (isDuplicate) return null;

      toastIdCounter += 1;
      const id = `toast-${toastIdCounter}-${Date.now()}`;

      const newToast = {
        id,
        type, // 'success' | 'error' | 'warning' | 'info'
        title,
        message,
        duration: Math.max(1000, duration)
      };

      setToasts((prev) => [...prev, newToast]);

      // Configure auto-dismissal timeout
      if (duration > 0) {
        const timerId = setTimeout(() => {
          removeToast(id);
        }, duration);
        timersRef.current.set(id, timerId);
      }

      return id;
    },
    [toasts, removeToast]
  );

  // Convenient typed helpers
  const success = useCallback(
    (message, title = 'Success', duration = 3500) => {
      return addToast({ type: 'success', title, message, duration });
    },
    [addToast]
  );

  const error = useCallback(
    (message, title = 'Error', duration = 5000) => {
      return addToast({ type: 'error', title, message, duration });
    },
    [addToast]
  );

  const warning = useCallback(
    (message, title = 'Attention', duration = 4000) => {
      return addToast({ type: 'warning', title, message, duration });
    },
    [addToast]
  );

  const info = useCallback(
    (message, title = 'Information', duration = 3500) => {
      return addToast({ type: 'info', title, message, duration });
    },
    [addToast]
  );

  const clearAll = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const value = {
    toasts,
    addToast,
    removeToast,
    clearAll,
    success,
    error,
    warning,
    info
  };

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
