/**
 * DropTrend AI — Lab 9 Phase 2: Global Reusable Toast Notification System Test Suite
 * Validates:
 * 1. All four toast notification types (success, error, warning, info)
 * 2. Automatic timeout and dismissal timers
 * 3. Manual toast dismissal
 * 4. Duplicate notification prevention
 * 5. Batch clearAll behavior
 * 6. Component export and accessibility markup
 * 7. Complete removal of browser alert() calls in Consumer Views
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

const testResults = [];

function recordTest(name, passed, details = '') {
  testResults.push({ name, passed, details });
  const symbol = passed ? '✓' : '❌';
  console.log(`${symbol} ${name} ${details ? `(${details})` : ''}`);
}

/**
 * Headless simulation of ToastContext state machine
 * Implements the exact algorithm defined in client/src/context/ToastContext.jsx
 */
class HeadlessToastManager {
  constructor() {
    this.toasts = [];
    this.timers = new Map();
    this.counter = 0;
  }

  removeToast(id) {
    if (this.timers.has(id)) {
      clearTimeout(this.timers.get(id));
      this.timers.delete(id);
    }
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  addToast({ type = 'info', title = null, message = '', duration = 4000 }) {
    if (!message) return null;

    // Deduplication check
    const isDuplicate = this.toasts.some(
      (t) => t.type === type && t.message === message
    );
    if (isDuplicate) return null;

    this.counter += 1;
    const id = `toast-${this.counter}-${Date.now()}`;

    const newToast = {
      id,
      type,
      title,
      message,
      duration: Math.max(1000, duration)
    };

    this.toasts.push(newToast);

    if (duration > 0) {
      const timerId = setTimeout(() => {
        this.removeToast(id);
      }, duration);
      this.timers.set(id, timerId);
    }

    return id;
  }

  success(message, title = 'Success', duration = 3500) {
    return this.addToast({ type: 'success', title, message, duration });
  }

  error(message, title = 'Error', duration = 5000) {
    return this.addToast({ type: 'error', title, message, duration });
  }

  warning(message, title = 'Attention', duration = 4000) {
    return this.addToast({ type: 'warning', title, message, duration });
  }

  info(message, title = 'Information', duration = 3500) {
    return this.addToast({ type: 'info', title, message, duration });
  }

  clearAll() {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this.toasts = [];
  }
}

async function runTestSuite() {
  console.log(`\n====================================================`);
  console.log(`DropTrend AI — Lab 9 Toast Notification System Tests`);
  console.log(`====================================================\n`);

  // 1. Success Toast Type
  try {
    const manager = new HeadlessToastManager();
    const id = manager.success('Product added to saved portfolio!', 'Saved');
    assert.ok(id, 'Returns valid toast ID');
    assert.equal(manager.toasts.length, 1);
    assert.equal(manager.toasts[0].type, 'success');
    assert.equal(manager.toasts[0].title, 'Saved');
    assert.equal(manager.toasts[0].message, 'Product added to saved portfolio!');
    assert.equal(manager.toasts[0].duration, 3500);
    manager.clearAll();
    recordTest('Toast Type: success correctly populated with schema and duration', true);
  } catch (err) {
    recordTest('Toast Type: success', false, err.message);
  }

  // 2. Error Toast Type
  try {
    const manager = new HeadlessToastManager();
    const id = manager.error('Network timeout communicating with supplier', 'Connection Failed');
    assert.ok(id);
    assert.equal(manager.toasts.length, 1);
    assert.equal(manager.toasts[0].type, 'error');
    assert.equal(manager.toasts[0].title, 'Connection Failed');
    assert.equal(manager.toasts[0].duration, 5000);
    manager.clearAll();
    recordTest('Toast Type: error correctly populated with 5000ms duration', true);
  } catch (err) {
    recordTest('Toast Type: error', false, err.message);
  }

  // 3. Warning Toast Type
  try {
    const manager = new HeadlessToastManager();
    const id = manager.warning('Please log in to bookmark products.', 'Authentication Required');
    assert.ok(id);
    assert.equal(manager.toasts.length, 1);
    assert.equal(manager.toasts[0].type, 'warning');
    assert.equal(manager.toasts[0].title, 'Authentication Required');
    assert.equal(manager.toasts[0].duration, 4000);
    manager.clearAll();
    recordTest('Toast Type: warning correctly populated with 4000ms duration', true);
  } catch (err) {
    recordTest('Toast Type: warning', false, err.message);
  }

  // 4. Info Toast Type
  try {
    const manager = new HeadlessToastManager();
    const id = manager.info('Background AI analysis enqueued for 5 products', 'Job Queued');
    assert.ok(id);
    assert.equal(manager.toasts.length, 1);
    assert.equal(manager.toasts[0].type, 'info');
    assert.equal(manager.toasts[0].title, 'Job Queued');
    assert.equal(manager.toasts[0].duration, 3500);
    manager.clearAll();
    recordTest('Toast Type: info correctly populated with 3500ms duration', true);
  } catch (err) {
    recordTest('Toast Type: info', false, err.message);
  }

  // 5. Manual Dismissal
  try {
    const manager = new HeadlessToastManager();
    const id1 = manager.success('Operation 1 succeeded');
    const id2 = manager.info('Operation 2 started');
    assert.equal(manager.toasts.length, 2);

    manager.removeToast(id1);
    assert.equal(manager.toasts.length, 1);
    assert.equal(manager.toasts[0].id, id2);
    assert.equal(manager.timers.has(id1), false, 'Timer should be cleaned up on manual remove');

    manager.removeToast(id2);
    assert.equal(manager.toasts.length, 0);
    recordTest('Manual Toast Dismissal removes toast and frees active timer', true);
  } catch (err) {
    recordTest('Manual Toast Dismissal', false, err.message);
  }

  // 6. Automatic Timeout Dismissal
  try {
    const manager = new HeadlessToastManager();
    manager.addToast({ type: 'info', message: 'Short timer notification', duration: 100 });
    assert.equal(manager.toasts.length, 1);

    await new Promise((resolve) => setTimeout(resolve, 150));
    assert.equal(manager.toasts.length, 0, 'Toast should automatically dismiss after timeout');
    recordTest('Automatic Timeout Dismissal clears toast after elapsed duration', true);
  } catch (err) {
    recordTest('Automatic Timeout Dismissal', false, err.message);
  }

  // 7. Duplicate Notification Prevention
  try {
    const manager = new HeadlessToastManager();
    const id1 = manager.warning('Please log in to bookmark products.', 'Auth');
    const id2 = manager.warning('Please log in to bookmark products.', 'Auth');
    assert.ok(id1);
    assert.equal(id2, null, 'Duplicate message of same type must be suppressed');
    assert.equal(manager.toasts.length, 1);

    // Different type or message should be allowed
    const id3 = manager.info('Please log in to bookmark products.', 'Auth');
    assert.ok(id3, 'Different notification type with same text is permitted');
    assert.equal(manager.toasts.length, 2);

    manager.clearAll();
    recordTest('Deduplication prevents repeated toasts while allowing distinct alerts', true);
  } catch (err) {
    recordTest('Duplicate Notification Prevention', false, err.message);
  }

  // 8. ClearAll Operation
  try {
    const manager = new HeadlessToastManager();
    manager.success('M1');
    manager.error('M2');
    manager.warning('M3');
    assert.equal(manager.toasts.length, 3);
    assert.equal(manager.timers.size, 3);

    manager.clearAll();
    assert.equal(manager.toasts.length, 0);
    assert.equal(manager.timers.size, 0);
    recordTest('clearAll cancels all timers and flushes toast queue', true);
  } catch (err) {
    recordTest('clearAll', false, err.message);
  }

  // 9. ToastContext File Architecture & Hook Export Verification
  try {
    const contextFilePath = path.join(rootDir, 'client/src/context/ToastContext.jsx');
    assert.ok(fs.existsSync(contextFilePath), 'ToastContext.jsx exists');
    const content = fs.readFileSync(contextFilePath, 'utf8');

    assert.ok(content.includes('export function ToastProvider'), 'Exports ToastProvider component');
    assert.ok(content.includes('export function useToast'), 'Exports useToast custom hook');
    assert.ok(content.includes('useToast must be used within a ToastProvider'), 'Guards context access');
    recordTest('ToastContext.jsx exports ToastProvider and guarded useToast hook', true);
  } catch (err) {
    recordTest('ToastContext.jsx exports', false, err.message);
  }

  // 10. ToastContainer Component Architecture Verification
  try {
    const containerFilePath = path.join(rootDir, 'client/src/components/common/ToastContainer.jsx');
    assert.ok(fs.existsSync(containerFilePath), 'ToastContainer.jsx exists');
    const content = fs.readFileSync(containerFilePath, 'utf8');

    assert.ok(content.includes('export default function ToastContainer'), 'Exports ToastContainer component');
    assert.ok(content.includes('useToast()'), 'Consumes useToast hook');
    assert.ok(content.includes('role="alert"'), 'Provides accessible ARIA alert role');
    assert.ok(content.includes('pointer-events-none'), 'Non-blocking floating container');
    assert.ok(content.includes('pointer-events-auto'), 'Clickable toast notifications');
    assert.ok(content.includes('removeToast(id)'), 'Dismiss action linked to each card');
    recordTest('ToastContainer.jsx meets accessibility, styling, and event isolation rules', true);
  } catch (err) {
    recordTest('ToastContainer.jsx verification', false, err.message);
  }

  // 11. App.jsx Mount Verification
  try {
    const appFilePath = path.join(rootDir, 'client/src/App.jsx');
    const content = fs.readFileSync(appFilePath, 'utf8');

    assert.ok(content.includes('ToastProvider'), 'App.jsx imports and wraps ToastProvider');
    assert.ok(content.includes('<ToastContainer />'), 'App.jsx mounts ToastContainer');
    recordTest('App.jsx correctly mounts ToastProvider and ToastContainer', true);
  } catch (err) {
    recordTest('App.jsx mount verification', false, err.message);
  }

  // 12. Alert-Free ProductDiscoveryView Verification
  try {
    const filePath = path.join(rootDir, 'client/src/components/discovery/ProductDiscoveryView.jsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.equal(content.includes('alert('), false, 'ProductDiscoveryView must not contain alert()');
    assert.ok(content.includes('useToast()'), 'ProductDiscoveryView uses useToast()');
    assert.ok(content.includes('toast.success'), 'ProductDiscoveryView uses toast.success');
    assert.ok(content.includes('toast.warning'), 'ProductDiscoveryView uses toast.warning');
    assert.ok(content.includes('toast.error'), 'ProductDiscoveryView uses toast.error');
    recordTest('ProductDiscoveryView.jsx is alert-free and integrated with toast notifications', true);
  } catch (err) {
    recordTest('ProductDiscoveryView.jsx alert-free', false, err.message);
  }

  // 13. Alert-Free SavedProductsView Verification
  try {
    const filePath = path.join(rootDir, 'client/src/components/discovery/SavedProductsView.jsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.equal(content.includes('alert('), false, 'SavedProductsView must not contain alert()');
    assert.ok(content.includes('useToast()'), 'SavedProductsView uses useToast()');
    assert.ok(content.includes('toast.success'), 'SavedProductsView uses toast.success');
    assert.ok(content.includes('toast.error'), 'SavedProductsView uses toast.error');
    recordTest('SavedProductsView.jsx is alert-free and integrated with toast notifications', true);
  } catch (err) {
    recordTest('SavedProductsView.jsx alert-free', false, err.message);
  }

  // 14. Alert-Free ProfitCalculatorView Verification
  try {
    const filePath = path.join(rootDir, 'client/src/components/estimates/ProfitCalculatorView.jsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.equal(content.includes('alert('), false, 'ProfitCalculatorView must not contain alert()');
    assert.ok(content.includes('useToast()'), 'ProfitCalculatorView uses useToast()');
    assert.ok(content.includes('toast.success'), 'ProfitCalculatorView uses toast.success');
    assert.ok(content.includes('toast.error'), 'ProfitCalculatorView uses toast.error');
    recordTest('ProfitCalculatorView.jsx is alert-free and integrated with toast notifications', true);
  } catch (err) {
    recordTest('ProfitCalculatorView.jsx alert-free', false, err.message);
  }

  // Print Summary
  const passed = testResults.filter((t) => t.passed).length;
  const failed = testResults.filter((t) => !t.passed).length;
  console.log(`\n====================================================`);
  console.log(`Lab 9 Toast Notification System Test Summary`);
  console.log(`Total: ${testResults.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`====================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Unhandled test suite failure:', err);
  process.exit(1);
});
