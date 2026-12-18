import { SeverityNumber } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from "@opentelemetry/sdk-logs";
import { after } from "next/server";

// Dedicated PostHog logger. Only lines emitted through `logToPostHog` are
// exported; the app's existing console/log output is not routed here.
const SERVICE_NAME = "propertyprosec-frontend";

let loggerProvider: LoggerProvider | null = null;
let warned = false;

const getLoggerProvider = () => {
  if (loggerProvider) return loggerProvider;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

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

  loggerProvider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": SERVICE_NAME }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  });

  return loggerProvider;
};

type LogLevel = "info" | "warn" | "error";

const SEVERITY: Record<LogLevel, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

/**
 * Emit a purpose-written log line to PostHog Logs. Never throws and never
 * waits on delivery: the flush is scheduled after the response is sent.
 * Attributes must not contain secrets, request bodies or user data.
 */
export const logToPostHog = (
  level: LogLevel,
  body: string,
  attributes: Record<string, string | number | boolean> = {}
) => {
  try {
    const provider = getLoggerProvider();
    if (!provider) return;

    provider.getLogger(SERVICE_NAME).emit({
      body,
      severityNumber: SEVERITY[level],
      severityText: level.toUpperCase(),
      attributes,
    });

    after(async () => {
      await provider.forceFlush().catch(() => {});
    });
  } catch {
    // Logging must never fail the app's own work.
  }
};
