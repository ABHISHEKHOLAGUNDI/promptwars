import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { HomePage } from './pages/HomePage';
import { PlaybookPage } from './pages/PlaybookPage';
import { VerifyFamilyPage } from './pages/VerifyFamilyPage';

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-slate-900">PauseFirst AI</div>
                <div className="text-[11px] font-semibold text-slate-500">Fraud Shield • PromptWars X Quad</div>
              </div>
            </Link>

            <nav className="flex items-center gap-2">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                Scam Shield
              </NavLink>
              <NavLink
                to="/playbook"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                <BookOpen className="h-3.5 w-3.5" />
                Safe-Word & Guide
              </NavLink>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/playbook" element={<PlaybookPage />} />
            <Route path="/verify/:id" element={<VerifyFamilyPage />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>PauseFirst AI — Built on Cloudflare Workers, D1 & Workers AI for Fraud Shield.</span>
            <span>Emergency India Cyber Crime Helpline: 1930 • cybercrime.gov.in</span>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
