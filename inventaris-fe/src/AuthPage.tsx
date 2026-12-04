import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from './api';
import { saveSession } from './auth';

interface Props { notice?: string; onAuthenticated: (token: string, email: string) => void; }
type Mode = 'login' | 'register';

export default function AuthPage({ notice, onAuthenticated }: Props) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isRegister = mode === 'register';

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = isRegister ? await api.register(email, password) : await api.login(email, password);
      saveSession(res.accessToken, res.user.email);
      onAuthenticated(res.accessToken, res.user.email);
    } catch (err) { setError(err instanceof Error ? err.message : 'Terjadi kesalahan'); }
    finally { setLoading(false); }
  }

  return <div className="auth-wrap">
    <h1>Inventaris Toko</h1>
    {(error || notice) && <div className="error">{error || notice}</div>}
    <section className="card">
      <h2>{isRegister ? 'Daftar Akun' : 'Masuk'}</h2>
      <form className="auth-form" onSubmit={submit}>
        <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button disabled={loading}>{loading ? 'Memproses...' : isRegister ? 'Daftar' : 'Masuk'}</button>
      </form>
      <p><button type="button" className="link-button" onClick={() => { setMode(isRegister ? 'login' : 'register'); setError(''); }}>
        {isRegister ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
      </button></p>
    </section>
  </div>;
}
