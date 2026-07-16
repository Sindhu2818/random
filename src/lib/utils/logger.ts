/**
 * Minimal structured logger.
 *
 * Why not just console.log(string)? Because this app runs unattended on a
 * cron job — when something goes wrong at 3am, you need to grep Vercel logs
 * by event name and pull structured fields (subreddit, storyId, etc.), not
 * parse free-text sentences. Every log line is a single JSON object.
 */

type LogLevel = "info" | "warn" | "error" | "debug";

interface LogFields {
  [key: string]: unknown;
}

function write(level: LogLevel, event: string, fields: LogFields = {}) {
  const line = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...fields,
  };

  // eslint-disable-next-line no-console
  const fn =
    level === "error" ? console.error : level === "warn" ? console.warn : console.log;

  fn(JSON.stringify(line));
}

export const logger = {
  info: (event: string, fields?: LogFields) => write("info", event, fields),
  warn: (event: string, fields?: LogFields) => write("warn", event, fields),
  error: (event: string, fields?: LogFields) => write("error", event, fields),
  debug: (event: string, fields?: LogFields) => {
    if (process.env.NODE_ENV !== "production") write("debug", event, fields);
  },
};
