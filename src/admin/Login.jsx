import { useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { adminApi } from '../services/api.js';

export default function Login({ configured, onSuccess, expired = false }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await adminApi.login(password);
      onSuccess();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <div className={`login ${expired ? 'login--overlay' : ''}`} role={expired ? 'dialog' : undefined} aria-modal={expired || undefined} aria-label={expired ? 'Entrar novamente' : undefined}>
      <form className="login__card" onSubmit={submit}>
        <Logo />
        <h1 className="title title--sm">{expired ? 'Sua sessão terminou' : 'Painel da proprietária'}</h1>
        {expired && <p>Entre novamente para continuar. O que você editou continua na tela.</p>}
        {!configured && (
          <p className="login__error" role="alert">
            O acesso ainda não foi configurado. No servidor, rode <code>npm run set-password</code> e reinicie.
          </p>
        )}
        <div className="field">
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" autoComplete="current-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="login__error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--solid" disabled={busy || !configured}>{busy ? 'Entrando' : 'Entrar'}</button>
        {!expired && <Link to="/" className="link-button">Voltar ao site</Link>}
      </form>
    </div>
  );
}
