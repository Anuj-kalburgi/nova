import { MotionConfig } from 'framer-motion';
import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ExpenseModal } from './components/expenses/ExpenseModal';
import { HabitModal } from './components/habits/HabitModal';
import { AppShell } from './components/layout/AppShell';
import { ensureDatabaseSeeded } from './database/db';
import { usePreferences } from './hooks/useNovaData';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { HabitsPage } from './pages/HabitsPage';
import { HomePage } from './pages/HomePage';
import { PlannerPage } from './pages/PlannerPage';
import { SettingsPage } from './pages/SettingsPage';
import { useAppStore } from './store/useAppStore';

function NovaRouterApp() {
  const prefs = usePreferences();
  const setIsOnline = useAppStore((s) => s.setIsOnline);

  const theme = prefs?.theme ?? 'dark';
  const comfortMode = prefs?.comfortMode ?? false;

  // Apply theme & Comfort Mode attributes cleanly on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-comfort', comfortMode ? 'true' : 'false');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0C14' : '#F5F4FB');
    }
  }, [theme, comfortMode]);

  // Listen to browser online/offline events
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setIsOnline]);

  return (
    <MotionConfig reducedMotion={comfortMode ? 'always' : 'user'}>
      <BrowserRouter>
        <AppShell theme={theme} comfortMode={comfortMode}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/habits" element={<HabitsPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
        {/* Global Quick Action Modals usable from Home and every page */}
        <ExpenseModal />
        <HabitModal />
      </BrowserRouter>
    </MotionConfig>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    ensureDatabaseSeeded()
      .then(() => setReady(true))
      .catch(() =>
        setInitError(
          'NØVA could not initialize local browser storage. Please make sure IndexedDB is enabled (not blocked by private browsing settings) and reload.'
        )
      );
  }, []);

  if (initError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0C14] p-6 text-center text-[#F5F6FA]">
        <div className="nova-glass max-w-md p-8">
          <h1 className="font-display text-2xl font-extrabold">Storage unavailable</h1>
          <p className="mt-3 text-sm text-[#B8BDD0]">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return null;
  }

  return <NovaRouterApp />;
}
