import { Link } from "@/i18n/navigation";
import Image from "next/image";
import React from "react";

export function LandingFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo/logo.svg"
              alt="Admin Dashboard Security Logo"
              width={120}
              height={26}
              loading="lazy"
              className="dark:hidden"
            />
            <Image
              src="/images/logo/logo-dark.svg"
              alt="Admin Dashboard Security Logo"
              width={120}
              height={26}
              loading="lazy"
              className="hidden dark:block"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-gray-500 dark:text-gray-400">
            <Link href="/security" className="hover:text-gray-900 dark:hover:text-white transition">
              Security Overview
            </Link>
            <Link href="/security/vulnerabilities" className="hover:text-gray-900 dark:hover:text-white transition">
              Vulnerabilities Audit
            </Link>
            <Link href="/security/repositories" className="hover:text-gray-900 dark:hover:text-white transition">
              Monitored Repos
            </Link>
            <Link href="/security/diff-viewer" className="hover:text-gray-900 dark:hover:text-white transition">
              Diff Viewer
            </Link>
            <Link href="/security/settings" className="hover:text-gray-900 dark:hover:text-white transition">
              Compliance & Settings
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-100 pt-6 text-center text-xs text-gray-400 dark:border-gray-800/60 dark:text-gray-500">
          &copy; {new Date().getFullYear()} Admin Dashboard Security Platform. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
