import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="section not-found">
      <div className="wrap">
        <h1 className="title">Página não encontrada</h1>
        <p>O endereço pode ter mudado. Volte ao início para continuar.</p>
        <Link to="/" className="btn btn--solid">Voltar ao início</Link>
      </div>
    </section>
  );
}
