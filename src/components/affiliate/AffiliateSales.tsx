import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/payment";
import { ShoppingBag } from "lucide-react";
import { DateTime } from "luxon";
import { IAffiliateSale } from "@/services/affiliate.service";

const STATUS_LABEL: Record<string, string> = {
  IN_ESCROW: "In escrow",
  DELIVERED: "Awaiting buyer",
  DISPUTED: "Disputed",
  WITHHELD: "On hold",
  RELEASED: "Paid",
  REFUNDED: "Refunded",
};

interface AffiliateSalesProps {
  sales?: IAffiliateSale[];
}

const AffiliateSales = ({ sales }: AffiliateSalesProps) => {
  const list = Array.isArray(sales) ? sales : [];

  return (
    <Card className="border-slate-200/80 shadow-xs">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <ShoppingBag className="h-4 w-4 text-slate-600" />
          Referred Sales
        </CardTitle>
        <p className="text-xs text-slate-500">
          Commission is paid to your wallet once the buyer confirms delivery or
          the feedback window ends. Refunded orders earn no commission.
        </p>
      </CardHeader>
      <CardContent>
        {list.length > 0 ? (
          <div className="space-y-3">
            {list.map((sale) => {
              const isPaid = sale.status === "RELEASED";
              const isRefunded = sale.status === "REFUNDED";
              return (
                <div
                  key={sale.id}
                  className="flex items-center justify-between p-4 border border-slate-200/80 rounded-xl hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-slate-900 truncate">
                      {sale.itemTitle || `Referred ${sale.itemType}`}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <p className="text-xs text-slate-500">
                        {DateTime.fromISO(sale.createdAt).toFormat(
                          "dd LLL yyyy"
                        )}
                      </p>
                      <span className="text-xs text-slate-300">•</span>
                      <p className="text-xs text-slate-500 capitalize">
                        {sale.itemType}
                      </p>
                      <Badge
                        variant={isPaid ? "default" : "secondary"}
                        className="text-[11px]"
                      >
                        {STATUS_LABEL[sale.status] || sale.status}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right shrink-0 pl-4">
                    <p
                      className={`font-bold text-base ${
                        isPaid
                          ? "text-emerald-600"
                          : isRefunded
                            ? "text-slate-400 line-through"
                            : "text-slate-900"
                      }`}
                    >
                      {formatPrice(sale.commission, sale.currency || "NGN")}
                    </p>
                    <p className="text-xs text-slate-400">
                      Sale {formatPrice(sale.price, sale.currency || "NGN")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10">
            <ShoppingBag className="h-12 w-12 mx-auto mb-3 text-slate-300" />
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              No referred sales yet
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Orders placed through your links will show up here as soon as the
              buyer pays.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AffiliateSales;
