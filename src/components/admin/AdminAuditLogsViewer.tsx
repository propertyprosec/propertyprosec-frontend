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
        l.entityType?.toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <TopHeading title="Admin Security & Configuration Audit Trail" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Immutable log of pricing updates, category edits, role changes, escrow decisions, and payout approvals.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            placeholder="Filter by action, admin, or summary..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No audit events recorded yet"
          message="Changes made to plans, categories, platform rules, roles, and payouts will be logged here automatically."
        />
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100 shadow-2xs">
          {filtered.map((log) => {
            const isExpanded = expandedId === log.id;
            const hasDiff = Boolean(log.beforeState || log.afterState);

            return (
              <div key={log.id} className="p-4 sm:p-5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-mono font-semibold text-slate-800">
                      {log.action}
                    </span>
                    {log.entityType && (
                      <span className="text-xs text-gray-500">
                        [{log.entityType}
                        {log.entityId ? `:${log.entityId.slice(0, 8)}` : ""}]
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span>
                      {log.admin?.fullName || log.adminEmail || "Admin"}
                    </span>
                    <span>•</span>
                    <span>
                      {log.createdAt ? formatDate(log.createdAt) : ""}
                    </span>
                    {hasDiff && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : log.id)
                        }
                        className="inline-flex items-center gap-1 text-primary font-semibold hover:underline cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            Hide State <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            Inspect State <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {log.summary && (
                  <p className="text-xs sm:text-sm text-gray-700">
                    {log.summary}
                  </p>
                )}

                {isExpanded && hasDiff && (
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {log.beforeState && (
                      <div className="rounded-xl bg-gray-50 border border-gray-200 p-3 overflow-x-auto">
                        <p className="text-[11px] font-bold uppercase text-gray-500 mb-1">
                          Before
                        </p>
                        <pre className="text-[11px] text-gray-700 font-mono whitespace-pre-wrap">
                          {JSON.stringify(log.beforeState, null, 2)}
                        </pre>
                      </div>
                    )}
                    {log.afterState && (
                      <div className="rounded-xl bg-emerald-50/40 border border-emerald-200 p-3 overflow-x-auto">
                        <p className="text-[11px] font-bold uppercase text-emerald-700 mb-1">
                          After
                        </p>
                        <pre className="text-[11px] text-gray-800 font-mono whitespace-pre-wrap">
                          {JSON.stringify(log.afterState, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
