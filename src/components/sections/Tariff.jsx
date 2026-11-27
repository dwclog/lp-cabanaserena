import { Link } from 'react-router-dom';
import Reveal from '../Reveal.jsx';
import { formatPrice } from '../../lib/format.js';

function Table({ group }) {
  return (
    <Reveal className="tariff__card">
      <table>
        <caption>{group.title}</caption>
        <thead className="sr-only">
          <tr><th scope="col">Período</th><th scope="col">Valor</th></tr>
        </thead>
        <tbody>
          {group.rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.label}</th>
              <td>{formatPrice(row.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Reveal>
  );
}

export default function Tariff({ tariff }) {
  const groups = [tariff.weekdays, tariff.weekends];
  if (!tariff.holidays.sameAsWeekends) groups.push(tariff.holidays);
  return (
    <section id="tarifario" className="section section--deep tariff">
      <div className="wrap">
        <Reveal className="head head--split">
          <h2 className="title">Tarifário</h2>
          <p>Valores conforme os dias da semana e o número de diárias.</p>
        </Reveal>
        <div className={`tariff__grid ${groups.length > 2 ? 'tariff__grid--three' : ''}`}>
          {groups.filter((g) => g.rows.length).map((group) => <Table key={group.title} group={group} />)}
        </div>
        <Reveal className="payment">
          {tariff.paymentConditions.length > 0 && (
            <div>
              <h3 className="title title--sm">Forma de pagamento</h3>
              <ul>
                {tariff.paymentConditions.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
              </ul>
            </div>
          )}
          <Link to="/disponibilidade" className="btn btn--light">Consultar disponibilidade</Link>
        </Reveal>
      </div>
    </section>
  );
}
