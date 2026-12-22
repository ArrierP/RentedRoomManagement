import { useState, type FormEvent } from 'react';
import { Icon } from '../components/ui';
import { apiFetch, setToken } from '../lib/api';
import type { AuthUser, UserRole } from '../types';

export function LoginPage({ onSuccess }: { onSuccess: (user: AuthUser) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [values, setValues] = useState({ account: '', password: '' });
  const [register, setRegister] = useState({
    fullName: '',
    username: '',
    phone: '',
    role: 'LANDLORD' as UserRole,
    password: '',
    confirm: '',
    agree: false,
  });

  const handleLogin = async (username: string, password: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!values.account.trim() || !values.password.trim()) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    void handleLogin(values.account.trim(), values.password);
  };

  const submitRegister = async (event: FormEvent) => {
    event.preventDefault();
    if (
      !register.fullName.trim() ||
      !register.username.trim() ||
      !register.phone.trim() ||
      !register.password ||
      !register.confirm
    ) {
      setError('Vui lòng điền đầy đủ các trường bắt buộc.');
      return;
    }
    if (register.password.length < 6) {
      setError('Mật khẩu cần có ít nhất 6 ký tự.');
      return;
    }
    if (register.password !== register.confirm) {
      setError('Mật khẩu xác nhận chưa trùng khớp.');
      return;
    }
    if (!register.agree) {
      setError('Bạn cần đồng ý với điều khoản sử dụng để tiếp tục.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: register.fullName.trim(),
          username: register.username.trim(),
          phone: register.phone.trim(),
          password: register.password,
          role: register.role,
        }),
      });
      setToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  const changeMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    setShowPassword(false);
  };

  return (
    <main className="login-page">
      <section className="login-intro">
        <div className="brand brand-dark">
          NHÀTRỌ<span>.</span>
        </div>
        <p className="eyebrow">QUẢN LÝ GỌN GÀNG. VẬN HÀNH RÕ RÀNG.</p>
        <h1>
          Mọi căn phòng,
          <br />
          trong một nơi.
        </h1>
        <p>
          Theo dõi phòng, người thuê, hợp đồng và doanh thu bằng một giao diện tối giản.
        </p>
      </section>

      {mode === 'login' ? (
        <form className="login-card" onSubmit={submit} noValidate>
          <div>
            <p className="eyebrow">CHÀO MỪNG TRỞ LẠI</p>
            <h2>Đăng nhập</h2>
            <p>Tiếp tục vào trang quản lý hoặc tra cứu phòng trọ.</p>
          </div>
          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}
          <label>
            Tên đăng nhập / Email / SĐT
            <input
              value={values.account}
              onChange={(e) => {
                setValues({ ...values, account: e.target.value });
                setError('');
              }}
              placeholder="chutro@nhatro.vn hoặc SĐT"
              autoComplete="username"
            />
          </label>
          <label>
            Mật khẩu
            <div className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                value={values.password}
                onChange={(e) => {
                  setValues({ ...values, password: e.target.value });
                  setError('');
                }}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                <Icon name="eye" size={18} />
              </button>
            </div>
          </label>
          <button className="login-button" type="submit" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
          <div className="form-grid">
            <button
              className="demo-button"
              type="button"
              disabled={loading}
              onClick={() => void handleLogin('chutro@nhatro.vn', '123456')}
            >
              Demo Chủ trọ
            </button>
            <button
              className="demo-button"
              type="button"
              disabled={loading}
              onClick={() => void handleLogin('0905128831', '123456')}
            >
              Demo Người thuê
            </button>
          </div>
          <div className="auth-switch">
            <span>Chưa có tài khoản?</span>
            <button type="button" onClick={() => changeMode('register')}>
              Đăng ký tài khoản
            </button>
          </div>
          <small>Chủ trọ: chutro@nhatro.vn / 123456 · Người thuê: 0905128831 / 123456</small>
        </form>
      ) : (
        <form className="login-card register-card" onSubmit={submitRegister} noValidate>
          <div>
            <p className="eyebrow">BẮT ĐẦU SỬ DỤNG</p>
            <h2>Đăng ký</h2>
            <p>Tạo tài khoản Chủ nhà trọ hoặc Người thuê trọ.</p>
          </div>
          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}
          <div className="form-grid">
            <label>
              Họ và tên *
              <input
                value={register.fullName}
                onChange={(e) => {
                  setRegister({ ...register, fullName: e.target.value });
                  setError('');
                }}
                placeholder="Nguyễn Văn An"
                autoComplete="name"
              />
            </label>
            <label>
              Vai trò *
              <select
                value={register.role}
                onChange={(e) =>
                  setRegister({ ...register, role: e.target.value as UserRole })
                }
              >
                <option value="LANDLORD">Chủ nhà trọ</option>
                <option value="TENANT">Người thuê trọ</option>
              </select>
            </label>
          </div>
          <div className="form-grid">
            <label>
              Email / Tên đăng nhập *
              <input
                value={register.username}
                onChange={(e) => {
                  setRegister({ ...register, username: e.target.value });
                  setError('');
                }}
                placeholder="email@example.com"
                autoComplete="username"
              />
            </label>
            <label>
              Số điện thoại *
              <input
                value={register.phone}
                onChange={(e) => {
                  setRegister({ ...register, phone: e.target.value });
                  setError('');
                }}
                placeholder="0901234567"
                inputMode="tel"
              />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Mật khẩu *
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={register.password}
                  onChange={(e) => {
                    setRegister({ ...register, password: e.target.value });
                    setError('');
                  }}
                  placeholder="Tối thiểu 6 ký tự"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  <Icon name="eye" size={18} />
                </button>
              </div>
            </label>
            <label>
              Xác nhận mật khẩu *
              <input
                type={showPassword ? 'text' : 'password'}
                value={register.confirm}
                onChange={(e) => {
                  setRegister({ ...register, confirm: e.target.value });
                  setError('');
                }}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
              />
            </label>
          </div>
          <label className="check-label">
            <input
              type="checkbox"
              checked={register.agree}
              onChange={(e) => setRegister({ ...register, agree: e.target.checked })}
            />
            <span>Tôi đồng ý với điều khoản sử dụng</span>
          </label>
          <button className="login-button" type="submit" disabled={loading}>
            {loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
          </button>
          <div className="auth-switch">
            <span>Đã có tài khoản?</span>
            <button type="button" onClick={() => changeMode('login')}>
              Quay lại đăng nhập
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
