import Logo from './Logo.jsx';

export default function Loading({ error, onRetry }) {
  return (
    <div className="loading" role={error ? 'alert' : 'status'}>
      <Logo />
      {error ? (
        <>
          <p>{error}</p>
          <button type="button" className="btn btn--light" onClick={onRetry}>Tentar novamente</button>
        </>
      ) : (
        <p>Carregando</p>
      )}
    </div>
  );
}
