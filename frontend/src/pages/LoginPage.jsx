import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../lib/AuthContext.jsx';

export const homeFor = (user) => (user.role === 'ADMIN' ? '/admin' : '/profile');

export default function LoginPage({ googleConfigured }) {
  const { user, loginWithCredential, sessionNotice } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  const onSuccess = async ({ credential }) => {
    setBusy(true);
    setError('');
    try {
      await loginWithCredential(credential);
    } catch (err) {
      setError(err.message || 'Sign-in failed. Please try again.');
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <div className="login-panel">
        <p className="brand-mark" aria-hidden="true">A</p>
        <h1>Keep your alumni profile current</h1>
        <p className="login-lead">
          Update your phone number, further education and the organisations you have worked for.
          Sign in with the Google account the Outreach office has on record for you.
        </p>

        {sessionNotice && <p className="notice" role="status">{sessionNotice}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}

        {googleConfigured ? (
          <div className="login-button" aria-busy={busy}>
            <GoogleLogin
              onSuccess={onSuccess}
              onError={() => setError('Google sign-in was cancelled or failed. Please try again.')}
              text="signin_with"
              shape="rectangular"
              theme="outline"
              size="large"
            />
            {busy && <p className="muted" role="status">Signing you in…</p>}
          </div>
        ) : (
          <p className="form-error" role="alert">
            Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID in frontend/.env and restart the app.
          </p>
        )}

        <p className="login-foot">Outreach office staff use the same button; the portal shows the right tools for your account.</p>
      </div>
    </main>
  );
}
