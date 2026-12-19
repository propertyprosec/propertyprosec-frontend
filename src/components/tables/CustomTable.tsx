"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import EmptyTable from "./EmptyTable";
import { cn } from "@/lib/utils";

interface Props {
  tableData: Array<{ [key: string]: any }>;
  hiddenColumns?: string[];
  usePaginate?: boolean;
  isClickable?: boolean;
  onRowClick?: (row: any) => void;
  emptyTableTitle?: string;
  emptyTableDescription?: string;
  hideHeaders?: boolean;
  rowGaps?: boolean;
  compact?: boolean;
  striped?: boolean;
  columnLabels?: Record<string, string>;
  rowTitle?: string;
  key?: string;
}

const CustomTable = (props: Props) => {
  const {
    tableData,
    hiddenColumns = [],
    isClickable = false,
    onRowClick,
    emptyTableTitle,
    emptyTableDescription,
    hideHeaders = false,
    rowGaps = true,
    compact = false,
    striped = false,
    columnLabels,
    rowTitle,
  } = props;

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  // const [keys, setKeys] = useState<string[]>([]);

  const handlePageChange = (toPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", toPage + "");
    replace(`${pathname}?${params.toString()}`);
  };

  // useEffect(() => {
  //   const array = tableData?.length ? Object.keys(tableData[0]) : [];
  //   const visibleKeys = array.filter(
  //     (key) => ![...hiddenColumns, "rowData"]?.includes(key)
  //   );
  //   setKeys(visibleKeys);
  // }, [hiddenColumns, tableData]);

    const keys = useMemo(() => {
      const array = tableData?.length ? Object.keys(tableData[0]) : [];
      return array.filter((key) => ![...hiddenColumns, "rowData"]?.includes(key));
    }, [hiddenColumns, tableData]);

  const handleRowClick = (row: any) => {
    if (!isClickable) return;
    onRowClick?.(row);
  };

  return (
    <>
      {tableData && tableData.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <Table
            className={cn("border-collapse text-gray-800 w-full", {
              "text-sm": compact,
            })}
          >
            {!hideHeaders && (
              <TableHeader
                className={cn("bg-gray-50/90 border-b border-gray-200", {
                  "sticky top-0 z-10": rowGaps,
                })}
              >
                <TableRow className="hover:bg-transparent">
                  {keys?.map((key, index) => (
                    <TableHead
                      key={`TableHead-${index}`}
                      className={cn(
                        "font-semibold text-xs uppercase tracking-wider text-gray-500 px-4",
                        {
                          "py-3.5": !compact,
                          "py-2.5": compact,
                        }
                      )}
                    >
                      {columnLabels?.[key] ?? key}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
            )}

            <TableBody className="bg-white divide-y divide-gray-100">
              {tableData?.map((row, mainIndex) => (
                <TableRow
                  key={`TableRow-${mainIndex}`}
                  tabIndex={isClickable ? 0 : undefined}
                  title={isClickable ? rowTitle : undefined}
                  className={cn(
                    "transition-colors text-sm text-gray-800",
                    {
                      "group cursor-pointer hover:bg-blue-50/60 focus-visible:outline-none focus-visible:bg-blue-50/60 hover:shadow-[inset_3px_0_0_0_#2563eb] focus-visible:shadow-[inset_3px_0_0_0_#2563eb]":
                        isClickable,
                      "bg-gray-50/40": striped && mainIndex % 2 === 1,
                    }
                  )}
                  onClick={() => {
                    handleRowClick(row);
                  }}
                  onKeyDown={(e) => {
                    if (!isClickable) return;
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleRowClick(row);
                    }
                  }}
                >
                  {keys?.map((key, index) => (
                    <TableCell
                      key={`TableCell-${index}`}
                      className={cn("px-4", {
                        "py-3.5": !compact,
                        "py-2": compact,
                      })}
                    >
                      {row[key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyTable
          title={emptyTableTitle}
          description={emptyTableDescription}
        />
      )}
    </>
  );
};

export default CustomTable;
