import { Route, Routes } from 'react-router-dom';
import '../i18n';
import HomePage from '../pages/home-page';
import AdminPage from '../pages/admin/admin-page';
import KidPage from '../pages/kid/kid-page';
import NotFoundPage from '../pages/not-found-page';
import SignInPage from '../pages/admin/sign-in-page';
import { AuthRoute } from '../features/auth/auth-route';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin/sign-in" element={<SignInPage />} />
      <Route
        path="/admin/*"
        element={
          <AuthRoute>
            <AdminPage />
          </AuthRoute>
        }
      />
      <Route path="/kid/*" element={<KidPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
