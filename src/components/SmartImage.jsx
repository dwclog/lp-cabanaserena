import { useState } from 'react';
import Ridge from './Ridge.jsx';

/**
 * Fotografia com reserva de espaço: enquanto o arquivo não existir, mostra uma
 * composição ilustrada (nunca uma imagem quebrada). Usa object-fit: não deforma.
 */
function Picture({ src, alt, eager, label, tone }) {
  const [status, setStatus] = useState(src ? 'loading' : 'missing');
  return (
    <>
      {status !== 'loaded' && (
        <span className="photo__placeholder" role="img" aria-label={`${alt}. Fotografia em breve.`}>
          <Ridge seed={src || alt} tone={tone} />
          {label && status === 'missing' && (
            <span className="photo__label">
              <strong>{alt}</strong>
              <span>Fotografia em breve</span>
            </span>
          )}
        </span>
      )}
      {status !== 'missing' && (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          decoding="async"
          className={status === 'loaded' ? 'is-loaded' : ''}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('missing')}
        />
      )}
    </>
  );
}

export default function SmartImage({ src, alt = '', className = '', eager = false, label = true, tone }) {
  return (
    <span className={`photo ${className}`}>
      <Picture key={src} src={src} alt={alt} eager={eager} label={label} tone={tone} />
    </span>
  );
}
