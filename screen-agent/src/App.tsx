import { NavLink, Route, Routes } from 'react-router-dom';
import CandidatesPage from './pages/CandidatesPage';
import PlaygroundPage from './pages/PlaygroundPage';

function TabLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          'rounded-full px-3 py-1.5 text-sm font-medium transition',
          isActive
            ? 'bg-white/10 text-white'
            : 'text-neutral-300 hover:bg-white/5 hover:text-white',
        ].join(' ')
      }
    >
      {label}
    </NavLink>
  );
}

export default function App() {
  return (
    <div className="min-h-screen w-screen">
      <header className="fixed inset-x-0 top-0 z-10 border-b border-white/10 bg-black/40 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-3">
          <div className="text-xs font-semibold tracking-widest text-neutral-400">
            TURNSTILE
          </div>
          <nav className="flex items-center gap-2">
            <TabLink to="/" label="Playground" />
            <TabLink to="/candidates" label="Candidates" />
          </nav>
        </div>
      </header>

      <main className="pt-16">
        <Routes>
          <Route path="/" element={<PlaygroundPage />} />
          <Route path="/playground" element={<PlaygroundPage />} />
          <Route path="/candidates" element={<CandidatesPage />} />
        </Routes>
      </main>
    </div>
  );
}