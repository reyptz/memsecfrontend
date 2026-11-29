"use client";

import { useAuditReport } from "@/hooks/useAuditReport";
import { Link, usePathname } from "@/i18n/navigation";
import {
  AlertIcon,
  DocsIcon,
  DownloadIcon,
  FileIcon,
  FolderIcon,
  GridIcon,
  HorizontaLDots,
} from "@/icons";
import { formatRelativeTime } from "@/utils/audit/format";
import type { RiskLevel } from "@/utils/audit/types";
import { cn } from "@/utils";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useSidebar } from "../context/SidebarContext";

type NavItem = {
  key: string;
  path: string;
  icon: React.ReactNode;
};

type NavGroup = {
  key: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    key: "audit",
    items: [
      { key: "overview", path: "/security", icon: <GridIcon /> },
      {
        key: "vulnerabilities",
        path: "/security/vulnerabilities",
        icon: <AlertIcon />,
      },
      { key: "diffViewer", path: "/security/diff-viewer", icon: <FileIcon /> },
    ],
  },
  {
    key: "configuration",
    items: [
      {
        key: "repositories",
        path: "/security/repositories",
        icon: <FolderIcon />,
      },
      { key: "report", path: "/security/report", icon: <DocsIcon /> },
      { key: "settings", path: "/security/settings", icon: <DownloadIcon /> },
    ],
  },
];

const RISK_DOT: Record<RiskLevel, string> = {
  critical: "bg-error-500",
  high: "bg-orange-500",
  moderate: "bg-warning-500",
  low: "bg-success-500",
  unknown: "bg-gray-400",
};

/** `/security` only matches itself; deeper pages also match their sub-routes. */
function isActivePath(pathname: string, path: string): boolean {
  if (path === "/security") return pathname === path;
  return pathname === path || pathname.startsWith(`${path}/`);
}

function AuditStatus({ compact }: { compact: boolean }) {
  const t = useTranslations("sidebar.status");
  const tRisk = useTranslations("security.risk");
  const locale = useLocale();
  const { state } = useAuditReport();

  if (state.status !== "ready") {
    if (compact) return null;
    const message =
      state.status === "loading"
        ? t("loading")
        : state.status === "empty"
          ? t("noAudit")
          : t("unavailable");
    return (
      <div className="rounded-2xl bg-gray-50 px-4 py-4 text-theme-sm text-gray-500 dark:bg-white/3 dark:text-gray-400">
        {message}
      </div>
    );
  }

  const { report } = state;
  const dot = RISK_DOT[report.riskLevel];

  if (compact) {
    return (
      <Link
        href="/security"
        title={`${t("score")} ${report.score}/100`}
        className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gray-50 text-theme-sm font-semibold text-gray-800 dark:bg-white/3 dark:text-white/90"
      >
        {report.score}
      </Link>
    );
  }

  const lastScan = formatRelativeTime(report.createdAt, locale);

  return (
    <Link
      href="/security"
      className="block rounded-2xl bg-gray-50 px-4 py-4 transition hover:bg-gray-100 dark:bg-white/3 dark:hover:bg-white/5"
    >
      <p className="text-theme-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">
        {t("title")}
      </p>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-semibold text-gray-800 dark:text-white/90">
          {report.score}
        </span>
        <span className="text-theme-sm text-gray-500 dark:text-gray-400">
          /100
        </span>
      </div>
      <p className="mt-1 flex items-center gap-2 text-theme-sm text-gray-700 dark:text-gray-300">
        <span className={cn("h-2 w-2 shrink-0 rounded-full", dot)} />
        {tRisk(report.riskLevel)}
      </p>
      <p className="mt-3 truncate text-theme-xs text-gray-500 dark:text-gray-400">
        {report.repoName}
        {lastScan ? ` · ${lastScan}` : ""}
      </p>
    </Link>
  );
}

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();
  const t = useTranslations("sidebar");

  const showLabels = isExpanded || isHovered || isMobileOpen;

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-50 flex h-full flex-col print:hidden border-r border-gray-200 bg-white px-5 text-gray-900 transition-all duration-300 ease-in-out xl:mt-0 rtl:right-0 rtl:left-auto rtl:border-r-0 rtl:border-l dark:border-gray-800 dark:bg-gray-900",
        showLabels ? "w-72.5" : "w-22.5",
        isMobileOpen
          ? "translate-x-0"
          : "-translate-x-full rtl:translate-x-full",
        "xl:translate-x-0 xl:rtl:translate-x-0",
      )}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={cn(
          "flex py-8",
          showLabels ? "justify-start" : "xl:justify-center",
        )}
      >
        <Link href="/security">
          {showLabels ? (
            <>
              <Image
                className="dark:hidden"
                src="/images/logo/logo.svg"
                alt="Logo"
                width={150}
                height={40}
                priority
                style={{ width: "auto", height: "auto" }}
              />
              <Image
                className="hidden dark:block"
                src="/images/logo/logo-dark.svg"
                alt="Logo"
                width={150}
                height={40}
                priority
                style={{ width: "auto", height: "auto" }}
              />
            </>
          ) : (
            <Image
              src="/images/logo/logo-icon.svg"
              alt="Logo"
              width={32}
              height={32}
              priority
              style={{ width: "auto", height: "auto" }}
            />
          )}
        </Link>
      </div>

      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
        <nav className="flex flex-col gap-6">
          {navGroups.map((group) => (
            <div key={group.key}>
              <h2
                className={cn(
                  "mb-3 flex text-xs leading-5 text-gray-400 uppercase",
                  showLabels ? "justify-start" : "xl:justify-center",
                )}
              >
                {showLabels ? t(`groups.${group.key}`) : <HorizontaLDots />}
              </h2>
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.path);
                  const label = t(`items.${item.key}`);
                  return (
                    <li key={item.key}>
                      <Link
                        href={item.path}
                        aria-current={active ? "page" : undefined}
                        title={showLabels ? undefined : label}
                        className={cn(
                          "group menu-item",
                          active ? "menu-item-active" : "menu-item-inactive",
                          !showLabels && "xl:justify-center",
                        )}
                      >
                        <span
                          className={
                            active
                              ? "menu-item-icon-active"
                              : "menu-item-icon-inactive"
                          }
                        >
                          {item.icon}
                        </span>
                        {showLabels && (
                          <span className="menu-item-text">{label}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-auto pt-6 pb-8">
          <AuditStatus compact={!showLabels} />
        </div>
      </div>
    </aside>
  );
};

export default AppSidebar;
