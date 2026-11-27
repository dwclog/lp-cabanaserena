/**
 * Sessões guardadas na memória do servidor, com expiração.
 * Ao reiniciar o servidor, a proprietária precisa entrar novamente.
 */
import session from 'express-session';

const MAX_SESSIONS = 50;

export class MemorySessionStore extends session.Store {
  constructor() {
    super();
    this.sessions = new Map();
    this.timer = setInterval(() => this.prune(), 10 * 60 * 1000);
    this.timer.unref();
  }

  prune() {
    const now = Date.now();
    for (const [sid, entry] of this.sessions) if (entry.expires <= now) this.sessions.delete(sid);
  }

  get(sid, callback) {
    const entry = this.sessions.get(sid);
    if (!entry || entry.expires <= Date.now()) {
      this.sessions.delete(sid);
      return callback(null, null);
    }
    callback(null, JSON.parse(entry.json));
  }

  set(sid, data, callback) {
    const expires = data.cookie?.expires ? new Date(data.cookie.expires).getTime() : Date.now() + 3600_000;
    this.sessions.set(sid, { json: JSON.stringify(data), expires });
    if (this.sessions.size > MAX_SESSIONS) this.sessions.delete(this.sessions.keys().next().value);
    callback?.(null);
  }

  destroy(sid, callback) {
    this.sessions.delete(sid);
    callback?.(null);
  }
}
