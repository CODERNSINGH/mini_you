/** Tiny structured logger — readable in dev, greppable in Render logs. */
type Level = 'info' | 'warn' | 'error' | 'debug';

function log(level: Level, scope: string, message: string, meta?: unknown) {
  const time = new Date().toISOString();
  const line = `${time} ${level.toUpperCase().padEnd(5)} [${scope}] ${message}`;
  const out = level === 'error' ? console.error : console.log;
  meta === undefined ? out(line) : out(line, meta);
}

export const createLogger = (scope: string) => ({
  info: (msg: string, meta?: unknown) => log('info', scope, msg, meta),
  warn: (msg: string, meta?: unknown) => log('warn', scope, msg, meta),
  error: (msg: string, meta?: unknown) => log('error', scope, msg, meta),
  debug: (msg: string, meta?: unknown) => {
    if (process.env.NODE_ENV !== 'production') log('debug', scope, msg, meta);
  },
});
