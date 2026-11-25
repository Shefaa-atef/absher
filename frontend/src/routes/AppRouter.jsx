import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import LandingPage from '../pages/LandingPage.jsx';
import HowItWorksPage from '../pages/HowItWorksPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import DiscoverPage from '../pages/DiscoverPage.jsx';
import PostBillPage from '../pages/PostBillPage.jsx';
import MyBillsPage from '../pages/MyBillsPage.jsx';
import ProfilePage from '../pages/ProfilePage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="bills/new" element={<PostBillPage />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="how" element={<HowItWorksPage />} />
          <Route path="login" element={<LoginPage />} />

          {/* Signed-in only */}
          <Route element={<ProtectedRoute />}>
            <Route path="discover" element={<DiscoverPage />} />
            <Route path="bills/mine" element={<MyBillsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
