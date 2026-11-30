import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import LandingPage from '../pages/LandingPage.jsx';
import HowItWorksPage from '../pages/HowItWorksPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import DiscoverPage from '../pages/DiscoverPage.jsx';
import SavedPage from '../pages/SavedPage.jsx';
import BillDetailsPage from '../pages/BillDetailsPage.jsx';
import PostBillPage from '../pages/PostBillPage.jsx';
import AccountPage from '../pages/AccountPage.jsx';
import AdminPage from '../pages/AdminPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

// The GitHub Pages demo uses hash routes so static hosting can serve refreshed links.
const Router = import.meta.env.BASE_URL === '/' ? BrowserRouter : HashRouter;

export default function AppRouter() {
  return (
    <Router>
      <Routes>
        {/* Full-screen flows without the site header */}
        <Route element={<ProtectedRoute />}>
          <Route path="bills/new" element={<PostBillPage />} />
          <Route path="bills/:id/edit" element={<PostBillPage />} />
        </Route>
        <Route path="admin" element={<AdminPage />} />
        <Route path="admin/:tab" element={<AdminPage />} />

        <Route element={<AppLayout />}>
          {/* Open to everyone: helping doesn't need an account */}
          <Route index element={<LandingPage />} />
          <Route path="discover" element={<DiscoverPage />} />
          <Route path="how" element={<HowItWorksPage />} />
          <Route path="saved" element={<SavedPage />} />
          <Route path="bill/:id" element={<BillDetailsPage />} />
          <Route path="login" element={<LoginPage />} />

          {/* Bill owners */}
          <Route element={<ProtectedRoute />}>
            <Route path="me" element={<AccountPage />} />
            <Route path="me/:tab" element={<AccountPage />} />
            <Route path="bills/mine" element={<Navigate to="/me" replace />} />
            <Route path="profile" element={<Navigate to="/me/settings" replace />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Router>
  );
}
