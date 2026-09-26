import { Link } from "@/i18n/navigation";
import Image from "next/image";
import React from "react";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-gray-200/80 bg-white/80 backdrop-blur-md dark:border-gray-800/80 dark:bg-gray-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/images/logo/logo.svg"
            alt="Admin Dashboard Security Logo"
            width={130}
            height={28}
            priority
            className="dark:hidden"
          />
          <Image
            src="/images/logo/logo-dark.svg"
            alt="Admin Dashboard Security Logo"
            width={130}
            height={28}
            priority
            className="hidden dark:block"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-700 dark:text-gray-300">
          <Link href="/security" className="hover:text-brand-500 transition">
            Security Overview
          </Link>
          <Link href="/security/vulnerabilities" className="hover:text-brand-500 transition">
            Vulnerabilities
          </Link>
          <Link href="/security/repositories" className="hover:text-brand-500 transition">
            Repositories
          </Link>
          <Link href="/security/settings" className="hover:text-brand-500 transition">
            Settings & Compliance
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/signin"
            className="text-xs font-medium text-gray-700 hover:text-brand-500 dark:text-gray-300"
          >
            Sign In
          </Link>
          <Link
            href="/security"
            className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
          >
            Launch Dashboard
          </Link>
        </div>
      </div>
    </header>
  );
}
