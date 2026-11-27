import { shortDate } from './dateFormat.js';

export const whatsappUrl = (number, message) =>
  `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

export function reservationMessage({ start, end, packageName } = {}) {
  const parts = ['Olá! Vi o site da Cabana Serena e gostaria de solicitar uma reserva.'];
  if (packageName) parts.push(`Pacote: ${packageName}.`);
  if (start && end && start !== end) parts.push(`Chegada: ${shortDate(start)}. Saída: ${shortDate(end)}.`);
  else if (start) parts.push(`Data de interesse: ${shortDate(start)}.`);
  return parts.join('\n');
}
