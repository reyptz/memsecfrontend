import Image from "next/image";
import React from "react";

export function SocialProof() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-gray-200 bg-gray-50/50 p-8 sm:p-12 dark:border-gray-800 dark:bg-white/2">
        <div className="text-center mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-500">
            Trusted by Security Professionals Worldwide
          </p>
          <h3 className="mt-2 text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
            Protecting 500,000+ Repositories Every Day
          </h3>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4 text-center mb-10">
          <div>
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
              99.9%
            </span>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Vulnerability Detection Rate
            </p>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
              &lt; 15s
            </span>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Average Scan Latency
            </p>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
              1.2M+
            </span>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Security Patches Applied
            </p>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
              ISO 27001
            </span>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Certified Security Controls
            </p>
          </div>
        </div>

        {/* Logo Placeholders Lazy Loaded */}
        <div className="flex flex-wrap items-center justify-center gap-8 opacity-60 grayscale hover:grayscale-0 transition">
          <Image
            src="/images/brand/brand-01.svg"
            alt="Enterprise Partner Logo 1"
            width={100}
            height={32}
            loading="lazy"
          />
          <Image
            src="/images/brand/brand-02.svg"
            alt="Enterprise Partner Logo 2"
            width={100}
            height={32}
            loading="lazy"
          />
          <Image
            src="/images/brand/brand-03.svg"
            alt="Enterprise Partner Logo 3"
            width={100}
            height={32}
            loading="lazy"
          />
          <Image
            src="/images/brand/brand-04.svg"
            alt="Enterprise Partner Logo 4"
            width={100}
            height={32}
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
