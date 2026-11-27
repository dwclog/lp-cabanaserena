const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatPrice = (value) => currency.format(value);

const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatDecimal = (value) => (typeof value === 'number' ? decimal.format(value) : '');

/** Aceita "1.300,00", "1300", "R$ 770" etc. Devolve null (vazio) ou NaN (inválido). */
export function parsePrice(input) {
  let value = String(input).replace(/R\$|\s/g, '');
  if (!value) return null;
  if (value.includes(',')) value = value.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(value)) value = value.replace(/\./g, '');
  return /^\d+(\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
}
