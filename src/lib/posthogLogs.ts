import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { SeverityNumber, type Logger } from "@opentelemetry/api-logs";
import { resourceFromAttributes } from "@opentelemetry/resources";

// Dedicated PostHog log exporter. Only lines emitted through `postHogLogger`
// are sent to PostHog; the app's existing loggers/console output are untouched.
// Server-side only (OTLP exporter) - never import this from a client component.

const SERVICE_NAME = "propertyprosec-frontend";

let loggerProvider: LoggerProvider | null = null;
let logger: Logger | null = null;
let warned = false;

function getLogger(): Logger | null {
  if (logger) return logger;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim().replace(/\/+$/, "");

  if (!token || !host) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true;
      const missing = !token
        ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"
        : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`
      );
    }
    return null;
  }

  try {
    loggerProvider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": SERVICE_NAME }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host}/i/v1/logs`,
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        }),
      ],
    });
    // Take the logger from the provider we built, not the global `logs` API.
    logger = loggerProvider.getLogger(SERVICE_NAME);
  } catch {
    loggerProvider = null;
    logger = null;
  }
  return logger;
}

type LogAttributes = Record<string, string | number | boolean>;

function emit(
  severityNumber: SeverityNumber,
  severityText: string,
  body: string,
  attributes?: LogAttributes
) {
  try {
    getLogger()?.emit({ body, severityNumber, severityText, attributes });
  } catch {
    // Logging must never break the app's own work.
  }
}

export const postHogLogger = {
  info: (body: string, attributes?: LogAttributes) =>
    emit(SeverityNumber.INFO, "INFO", body, attributes),
  warn: (body: string, attributes?: LogAttributes) =>
    emit(SeverityNumber.WARN, "WARN", body, attributes),
  error: (body: string, attributes?: LogAttributes) =>
    emit(SeverityNumber.ERROR, "ERROR", body, attributes),
};

/**
 * Send any buffered log lines. Call after the response (e.g. inside `after()`),
 * never before the app starts serving. Bounded wait, errors swallowed.
 */
export async function flushPostHogLogs(timeoutMs = 3000) {
  if (!loggerProvider) return;
  try {
    await Promise.race([
      loggerProvider.forceFlush(),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Ignore delivery errors.
  }
}
