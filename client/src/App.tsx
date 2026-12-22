import { useCallback, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from './lib/api';
import { LandlordDashboard } from './pages/LandlordDashboard';
import { LoginPage } from './pages/LoginPage';
import { TenantPortal } from './pages/TenantPortal';
import type { AuthUser } from './types';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [notice, setNotice] = useState('');

  const toast = useCallback((text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(''), 3200);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return;
    }
    apiFetch<AuthUser>('/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  if (checking) {
    return (
      <main className="login-page" style={{ placeItems: 'center' }}>
        <p>Đang kiểm tra phiên đăng nhập...</p>
      </main>
    );
  }

  return (
    <>
      {!user ? (
        <LoginPage onSuccess={setUser} />
      ) : user.role === 'TENANT' ? (
        <TenantPortal user={user} onLogout={logout} toast={toast} />
      ) : (
        <LandlordDashboard user={user} onLogout={logout} toast={toast} />
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
