import { GraduationCap, LogIn } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FormField } from '../../components/common/FormField';
import { env } from '../../config/env';
import { DEFAULT_ROUTE_BY_ROLE } from '../../config/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorHandler';
import { validateRequired } from '../../utils/validators';

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [form, setForm] = useState({ username: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={DEFAULT_ROUTE_BY_ROLE[user.role] || '/'} replace />;
  }

  function handleChange(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');

    const errors = validateRequired(
      [
        { name: 'username', label: 'Username' },
        { name: 'password', label: 'Password' },
      ],
      form,
    );
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login(form);
      toast.success(`Selamat datang, ${loggedUser.nama || loggedUser.username}.`);
      const target =
        location.state?.from?.pathname || DEFAULT_ROUTE_BY_ROLE[loggedUser.role] || '/';
      navigate(target, { replace: true });
    } catch (err) {
      const parsed = parseApiError(err, 'Gagal masuk ke sistem.');
      setFieldErrors(parsed.fieldErrors);
      setErrorMessage(parsed.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAccount(username) {
    setForm({ username, password: 'password123' });
    setFieldErrors({});
    setErrorMessage('');
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-badge">
            <GraduationCap size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: 19, fontWeight: 700, marginBottom: 2 }}>{env.appName}</h1>
            <p className="text-muted" style={{ marginBottom: 0, fontSize: 13 }}>
              Sistem Informasi Akademik
            </p>
          </div>
        </div>

        <p className="text-secondary" style={{ marginBottom: 18 }}>
          Silakan masuk menggunakan username dan password akun akademik Anda.
        </p>

        {errorMessage && (
          <div className="alert alert-danger" role="alert">
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <FormField
            label="Username / NIM / NIDN"
            name="username"
            value={form.username}
            onChange={handleChange}
            error={fieldErrors.username}
            placeholder="Masukkan username"
            required
            autoComplete="username"
          />

          <FormField
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            error={fieldErrors.password}
            placeholder="Masukkan password"
            required
            autoComplete="current-password"
          />

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            <LogIn size={16} />
            <span>{loading ? 'Memverifikasi...' : 'Masuk'}</span>
          </button>
        </form>

        {env.useMockApi && (
          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid var(--color-border)',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 8 }}>
              Akun Uji Mode Mock Sementara (password: password123):
            </div>
            <div className="flex-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('admin')}
              >
                Admin
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('672024045')}
              >
                Mahasiswa
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('0612058901')}
              >
                Dosen
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
