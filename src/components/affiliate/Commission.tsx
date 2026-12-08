import React from "react";
import { IAffiliateStats } from "../dashboard/Affiliate";
import { formatPrice } from "@/lib/payment";
import { ShoppingBag, Store, TrendingUp } from "lucide-react";

const Commission = ({ stats }: { stats?: IAffiliateStats | any }) => {
  const noOfSales = Number(stats?.noOfSales || 0);
  const shopItemsCount = Number(stats?.shopItemsCount || 0);
  const totalCommission = Number(
    stats?.affiliateWallet?.totalBalance ?? stats?.affiliateWallet?.balance ?? 0
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Referred Sales
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{noOfSales}</p>
          <p className="text-xs text-slate-400 mt-0.5">Completed conversions</p>
        </div>
        <div className="h-11 w-11 rounded-xl bg-sky-50 flex items-center justify-center text-primary">
          <ShoppingBag className="h-5 w-5" />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Curated Shop Items
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {shopItemsCount}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Active properties in shop</p>
        </div>
        <div className="h-11 w-11 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
          <Store className="h-5 w-5" />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Lifetime Commission
          </p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {formatPrice(totalCommission)}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">All-time referral earnings</p>
        </div>
        <div className="h-11 w-11 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
          <TrendingUp className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
};

export default Commission;
