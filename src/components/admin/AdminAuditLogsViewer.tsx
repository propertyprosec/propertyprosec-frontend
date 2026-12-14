"use client";

import React, { useMemo, useState } from "react";
import { IAuditLogEntry } from "@/interface/admin";
import { formatDate } from "@/lib/date";
import TopHeading from "../misc/TopHeading";
import EmptyState from "../misc/Empty";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface Props {
  logs: IAuditLogEntry[];
}

function formatAuditAction(action: string): string {
  if (!action) return "System activity";
  const cleaned = action.replace(/[._]/g, " ").toLowerCase();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export default function AdminAuditLogsViewer({ logs }: Props) {
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.action?.toLowerCase().includes(q) ||
        l.summary?.toLowerCase().includes(q) ||
        l.adminEmail?.toLowerCase().includes(q) ||
        l.admin?.fullName?.toLowerCase().includes(q) ||
        l.entityType?.toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <TopHeading title="Audit Trail" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Immutable log of pricing updates, category edits, role changes, escrow decisions, and payout approvals.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            placeholder="Filter by action, admin, or summary..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No audit events recorded yet"
          message="Changes made to plans, categories, platform rules, roles, and payouts will be logged here automatically."
        />
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Admin</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Summary</th>
                  <th className="py-3 px-4 text-right">Changes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filtered.map((log) => {
                  const isExpanded = expandedId === log.id;
                  const hasDiff = Boolean(log.beforeState || log.afterState);

                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-gray-50/60 align-top">
                        <td className="py-3.5 px-4 text-xs text-gray-500 whitespace-nowrap tabular-nums">
                          {log.createdAt ? formatDate(log.createdAt) : "—"}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-gray-900 whitespace-nowrap">
                          {log.admin?.fullName || log.adminEmail || "Admin"}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="text-xs font-medium text-gray-900">
                            {formatAuditAction(log.action)}
                          </p>
                          <p className="text-[11px] font-mono text-gray-400">
                            {log.action}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-600 whitespace-nowrap">
                          {log.entityType ? (
                            <span>
                              {log.entityType}
                              {log.entityId ? (
                                <span className="font-mono text-gray-400 ml-1">
                                  #{log.entityId.slice(0, 8)}
                                </span>
                              ) : null}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-700 max-w-md">
                          {log.summary || "—"}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {hasDiff ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId(isExpanded ? null : log.id)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                              <span>{isExpanded ? "Hide" : "Diff"}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && hasDiff && (
                        <tr className="bg-gray-50/70">
                          <td colSpan={6} className="p-4 border-t border-gray-100">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {log.beforeState && (
                                <div className="rounded-lg bg-white border border-gray-200 p-3 overflow-x-auto">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                                    Before
                                  </p>
                                  <pre className="text-[11px] text-gray-700 font-mono whitespace-pre-wrap">
                                    {JSON.stringify(log.beforeState, null, 2)}
                                  </pre>
                                </div>
                              )}
                              {log.afterState && (
                                <div className="rounded-lg bg-white border border-emerald-200 p-3 overflow-x-auto">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-1.5">
                                    After
                                  </p>
                                  <pre className="text-[11px] text-gray-800 font-mono whitespace-pre-wrap">
                                    {JSON.stringify(log.afterState, null, 2)}
                                  </pre>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
