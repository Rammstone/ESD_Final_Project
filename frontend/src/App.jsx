import { Navigate, Route, Routes } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider, useAuth } from './lib/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import LoginPage, { homeFor } from './pages/LoginPage.jsx';
import AlumniHomePage from './pages/AlumniHomePage.jsx';
import AdminDirectoryPage from './pages/AdminDirectoryPage.jsx';
import AdminAlumniPage from './pages/AdminAlumniPage.jsx';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

/** Anyone who is not signed in is sent to the login page. */
function RequireAuth({ children }) {
  const { user, checking } = useAuth();
  if (checking) return <div className="state-block" role="status">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

/** Lets only the given role through; everyone else is sent to the right place. */
function RequireRole({ role, children }) {
  const { user, checking } = useAuth();
  if (checking) return <div className="state-block" role="status">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}

function Home() {
  const { user, checking } = useAuth();
  if (checking) return <div className="state-block" role="status">Checking your session…</div>;
  return <Navigate to={user ? homeFor(user) : '/login'} replace />;
}

export default function App() {
  const googleConfigured = Boolean(GOOGLE_CLIENT_ID);
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || 'not-configured'}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage googleConfigured={googleConfigured} />} />
          <Route element={<RequireAuth><Layout /></RequireAuth>}>
            <Route path="/profile" element={<RequireRole role="ALUMNI"><AlumniHomePage /></RequireRole>} />
            <Route path="/admin" element={<RequireRole role="ADMIN"><AdminDirectoryPage /></RequireRole>} />
            <Route path="/admin/alumni/:alumniId" element={<RequireRole role="ADMIN"><AdminAlumniPage /></RequireRole>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}
