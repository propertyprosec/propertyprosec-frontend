import React from "react";
import Logo from "@/components/misc/Logo";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="bg-[#F8FAFC] min-h-screen flex flex-col">
      <header className="bg-white border-b border-gray-200">
        <div className="mx-auto max-w-screen-xl h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14 w-full">
        <div className="w-full flex justify-center items-center">{children}</div>
      </main>
    </div>
  );
};

export default AuthLayout;
