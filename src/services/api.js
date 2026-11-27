/** Toda comunicação com o backend passa por aqui. O frontend nunca toca no JSON. */
let csrfToken = '';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(method, url, body, retried = false) {
  const options = { method, credentials: 'same-origin', headers: {} };
  if (csrfToken && method !== 'GET') options.headers['X-CSRF-Token'] = csrfToken;
  if (body instanceof FormData) options.body = body;
  else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${url}`, options);
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor. Verifique a internet e tente novamente.');
  }
  const data = await response.json().catch(() => null);
  // Outra aba pode ter renovado a sessão: atualiza o token de segurança e tenta uma vez.
  if (response.status === 403 && url.startsWith('/admin') && !retried) {
    await request('GET', '/auth/session').then(keepToken);
    return request(method, url, body, true);
  }
  if (!response.ok || data === null) {
    throw new ApiError(response.status, data?.error || 'O servidor não respondeu como esperado. Tente novamente.');
  }
  return data;
}

const keepToken = (session) => {
  csrfToken = session.csrfToken || '';
  return session;
};

export const publicApi = {
  site: () => request('GET', '/site'),
  availability: () => request('GET', '/availability'),
};

export const adminApi = {
  session: () => request('GET', '/auth/session').then(keepToken),
  login: (password) => request('POST', '/auth/login', { password }).then(keepToken),
  logout: () => request('POST', '/auth/logout').then(keepToken),
  data: () => request('GET', '/admin/data'),
  availability: (block, unblock) => request('PATCH', '/admin/availability', { block, unblock }),
  tariff: (revision, value) => request('PUT', '/admin/tariff', { revision, value }),
  section: (name, revision, value) => request('PUT', `/admin/sections/${name}`, { revision, value }),
  general: (revision, changes) => request('PATCH', '/admin/general', { revision, changes }),
  createPackage: (fields) => request('POST', '/admin/packages', fields),
  updatePackage: (id, revision, changes) => request('PATCH', `/admin/packages/${id}`, { revision, changes }),
  deletePackage: (id) => request('DELETE', `/admin/packages/${id}`),
  upload: (file) => {
    const form = new FormData();
    form.append('image', file);
    return request('POST', '/admin/uploads', form);
  },
};
