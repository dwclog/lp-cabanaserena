/**
 * Marca da Cabana Serena.
 * O PNG é branco e transparente; o CSS usa o canal alpha como máscara,
 * então o logo assume a cor do texto ao redor (claro ou escuro).
 * `compact` mostra apenas o desenho da cabana, sem o nome.
 */
export default function Logo({ compact = false }) {
  return (
    <span className={`logo${compact ? ' logo--mark' : ''}`}>
      <span className="logo__image" role="img" aria-label="Cabana Serena" />
    </span>
  );
}
