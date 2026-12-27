import { useState } from 'react';
import { ClinicProvider, useClinic } from './context/AppContext';
import { SetupPage } from './pages/SetupPage';
import { SchedulePage } from './pages/SchedulePage';
import { RecallsPage } from './pages/RecallsPage';
import { BookingForm } from './components/BookingForm';
import { AuthGate } from './components/AuthGate';
import { isCloudMode } from './lib/repository';

type Tab = 'book' | 'schedule' | 'recalls' | 'setup';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'book', label: 'Book', icon: '📝' },
  { id: 'schedule', label: 'Schedule', icon: '🗓️' },
  { id: 'recalls', label: 'Recalls', icon: '🔔' },
  { id: 'setup', label: 'Setup', icon: '⚙️' },
];

function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 backdrop-blur pb-safe">
      <div className="mx-auto flex max-w-3xl items-stretch justify-around">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-semibold transition ${
              active === t.id ? 'text-brand-700' : 'text-slate-400 hover:text-slate-600'
            }`}
            aria-current={active === t.id ? 'page' : undefined}
          >
            <span className="text-xl leading-none">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

function Header() {
  const { settings, mode } = useClinic();
  return (
    <header className="pt-safe sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🦷</span>
          <div>
            <h1 className="text-base font-extrabold leading-tight text-slate-800">
              {settings.clinicName}
            </h1>
            <p className="text-[11px] font-medium text-slate-400">SmileSlot · Dental PWA</p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            mode === 'local'
              ? 'bg-slate-100 text-slate-600'
              : 'bg-brand-100 text-brand-700'
          }`}
          title={mode === 'local' ? 'LocalStorage demo mode' : 'Supabase cloud mode'}
        >
          {mode === 'local' ? 'Demo' : 'Cloud'}
        </span>
      </div>
    </header>
  );
}

function Shell() {
  const [tab, setTab] = useState<Tab>('book');

  return (
    <div className="flex min-h-full flex-col bg-brand-50">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 pb-24">
        {tab === 'book' && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-slate-800">Fast Receptionist Booking</h2>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
              <BookingForm />
            </div>
          </div>
        )}
        {tab === 'schedule' && <SchedulePage />}
        {tab === 'recalls' && <RecallsPage />}
        {tab === 'setup' && (
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
            <SetupPage />
          </div>
        )}
      </main>
      <TabBar active={tab} onChange={setTab} />
    </div>
  );
}

export default function App() {
  const content = (
    <ClinicProvider>
      <Shell />
    </ClinicProvider>
  );
  return isCloudMode() ? <AuthGate>{content}</AuthGate> : content;
}
