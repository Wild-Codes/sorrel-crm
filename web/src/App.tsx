import { Link, NavLink, Route, Routes } from 'react-router';
import { Options } from './components/Options';
import { setCurrentUserId } from './currentUser';
import { useCurrentUser, useUsers } from './hooks';
import { DealPage } from './pages/DealPage';
import { DealsPage } from './pages/DealsPage';
import { NewDealPage } from './pages/NewDealPage';
import { PipelinePage } from './pages/PipelinePage';
import { ReportsPage } from './pages/ReportsPage';

function TopBar() {
  const users = useUsers();
  const currentUser = useCurrentUser();

  return (
    <header className="topbar row">
      <Link to="/" className="brand">
        Sorrel CRM
      </Link>
      <nav className="row grow">
        <NavLink to="/" end>
          Pipeline
        </NavLink>
        <NavLink to="/deals">Deals</NavLink>
        <NavLink to="/reports">Reports</NavLink>
      </nav>
      <Link to="/deals/new" className="button button-primary">
        New deal
      </Link>
      <label className="row muted">
        Signed in as
        <select
          value={currentUser?.id ?? ''}
          onChange={(event) => setCurrentUserId(Number(event.target.value))}
        >
          <Options items={users.data ?? []} />
        </select>
      </label>
    </header>
  );
}

export function App() {
  return (
    <>
      <TopBar />
      <main className="page">
        <Routes>
          <Route path="/" element={<PipelinePage />} />
          <Route path="/deals" element={<DealsPage />} />
          <Route path="/deals/new" element={<NewDealPage />} />
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="*" element={<p className="muted">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
