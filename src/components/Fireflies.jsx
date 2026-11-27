/** Vaga-lumes do entardecer. Posições fixas (calculadas), animadas só pelo CSS. */
const spread = (i, factor) => (i * factor) % 100;

export default function Fireflies({ count = 16 }) {
  return (
    <span className="fireflies" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${4 + spread(i + 1, 61.8) * 0.92}%`,
            top: `${30 + spread(i + 3, 38.2) * 0.64}%`,
            '--size': `${2 + (i % 3)}px`,
            '--drift-x': `${((i % 5) - 2) * 22}px`,
            '--drift-y': `${-24 - (i % 4) * 16}px`,
            '--time': `${7 + (i % 6) * 1.3}s`,
            '--delay': `${-(i * 1.7)}s`,
          }}
        />
      ))}
    </span>
  );
}
