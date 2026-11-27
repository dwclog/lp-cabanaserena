/** Composição em camadas inspirada nos morros. Usada onde ainda não há fotografia. */
const SKIES = [
  ['#85A47C', '#D8D8D0'],
  ['#597653', '#85A47C'],
  ['#263D2D', '#597653'],
  ['#D8D8D0', '#F3F9ED'],
];
const LAYERS = [
  'M0 318C120 300 190 214 300 214s160 76 270 76 170-100 280-100 150 54 150 54V600H0Z',
  'M0 390C90 392 180 318 300 330s170 82 300 66 190-80 400-62V600H0Z',
  'M0 468c140-34 230 22 360 12s240-70 380-52 180 40 260 34V600H0Z',
];
const TONES = [
  ['#597653', '#3d5a40', '#263D2D'],
  ['#4a6648', '#334c37', '#1c2f22'],
  ['#3d5a40', '#2a4231', '#142218'],
  ['#85A47C', '#597653', '#3d5a40'],
];

const hash = (text) => [...text].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7);

export default function Ridge({ seed = '', tone }) {
  const value = hash(seed);
  const index = tone ?? value % SKIES.length;
  const flip = (value >> 3) % 2 === 1;
  // faixa central: continua visível em telas estreitas
  const moonX = 390 + ((value >> 5) % 230);
  const gradient = `sky-${index}`;
  return (
    <svg className="ridge" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SKIES[index][0]} />
          <stop offset="0.7" stopColor={SKIES[index][1]} />
        </linearGradient>
      </defs>
      <rect width="1000" height="600" fill={`url(#${gradient})`} />
      <circle cx={moonX} cy="135" r="34" fill="#F3F9ED" opacity={index === 3 ? 1 : 0.85} />
      <g transform={flip ? 'translate(1000 0) scale(-1 1)' : undefined}>
        {LAYERS.map((path, layer) => (
          <path key={path} d={path} fill={TONES[index][layer]} />
        ))}
      </g>
    </svg>
  );
}
