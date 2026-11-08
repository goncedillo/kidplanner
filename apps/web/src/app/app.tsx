import { Route, Routes } from 'react-router-dom';
import '../i18n';
import HomePage from '../pages/home-page';
import AdminPage from '../pages/admin/admin-page';
import KidPage from '../pages/kid/kid-page';
import NotFoundPage from '../pages/not-found-page';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin/*" element={<AdminPage />} />
      <Route path="/kid/*" element={<KidPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
