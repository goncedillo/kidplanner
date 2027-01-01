import { Route, Routes } from 'react-router-dom';
import '../i18n';
import { AuthRoute } from '../features/auth/auth-route';
import AdminPage from '../pages/admin/admin-page';
import GroupChildrenPage from '../pages/admin/group-children-page';
import GroupTasksPage from '../pages/admin/group-tasks-page';
import SignInPage from '../pages/admin/sign-in-page';
import HomePage from '../pages/home-page';
import KidPage from '../pages/kid/kid-page';
import NotFoundPage from '../pages/not-found-page';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin/sign-in" element={<SignInPage />} />
      <Route
        path="/admin"
        element={
          <AuthRoute>
            <AdminPage />
          </AuthRoute>
        }
      />
      <Route
        path="/admin/groups/:groupId/children"
        element={
          <AuthRoute>
            <GroupChildrenPage />
          </AuthRoute>
        }
      />
      <Route
        path="/admin/groups/:groupId/tasks"
        element={
          <AuthRoute>
            <GroupTasksPage />
          </AuthRoute>
        }
      />
      <Route path="/kid/*" element={<KidPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
