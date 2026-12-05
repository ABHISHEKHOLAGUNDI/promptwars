import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import { BookOpen, PhoneCall, ShieldCheck } from 'lucide-react';
import { HomePage } from './pages/HomePage';
import { PlaybookPage } from './pages/PlaybookPage';
import { VerifyFamilyPage } from './pages/VerifyFamilyPage';

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-slate-900">PauseFirst</div>
                <div className="text-[11px] font-medium text-slate-500">Real-Time Scam Interrupter</div>
              </div>
            </Link>

            <nav className="flex items-center gap-1.5 sm:gap-2">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-xs font-bold transition ${
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                Scam Shield
              </NavLink>
              <NavLink
                to="/playbook"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Family Safe-Word</span>
                <span className="sm:hidden">Safe-Word</span>
              </NavLink>
              <a
                href="tel:1930"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700 transition"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                1930
              </a>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/playbook" element={<PlaybookPage />} />
            <Route path="/verify/:id" element={<VerifyFamilyPage />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-200/80 bg-white">
          <div className="mx-auto flex max-w-4xl flex-col gap-1.5 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>PauseFirst — Spot and stop Digital Arrest, KYC, Courier, Job &amp; Voice-Clone scams before money or OTPs are lost.</span>
            <span className="font-semibold text-slate-700">India Cyber Crime Helpline: 1930 • cybercrime.gov.in</span>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
