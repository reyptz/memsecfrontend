"use client";

import { useTheme } from "@/context/ThemeContext";
import { useAuditReport } from "@/hooks/useAuditReport";
import { useRouter } from "@/i18n/navigation";
import type { Vulnerability } from "@/utils/audit/types";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SEVERITY_TONE } from "../security/command/Panel";

/** Fired by the header button (and anything else) to open the palette. */
export const OPEN_PALETTE_EVENT = "command-palette:open";

type Item = {
  id: string;
  group: "navigate" | "actions" | "vulnerabilities";
  label: string;
  hint?: string;
  keywords: string;
  severity?: Vulnerability["severity"];
  run: () => void;
};

const MAX_VULNERABILITIES = 8;

function score(item: Item, terms: string[]): number {
  if (terms.length === 0) return 1;
  const haystack = `${item.label} ${item.hint ?? ""} ${item.keywords}`.toLowerCase();
  let total = 0;
  for (const term of terms) {
    const index = haystack.indexOf(term);
    if (index === -1) return 0;
    total += index === 0 ? 3 : haystack[index - 1] === " " ? 2 : 1;
  }
  return total;
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("palette");
  const tSeverity = useTranslations("security.severity");
  const router = useRouter();
  const { toggleTheme } = useTheme();
  const { state } = useAuditReport();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  const items = useMemo<Item[]>(() => {
    const nav: Item[] = [
      { id: "nav-overview", group: "navigate", label: t("nav.overview"), keywords: "dashboard home command center tableau de bord accueil centre commandes", run: () => go("/security") },
      { id: "nav-vulns", group: "navigate", label: t("nav.vulnerabilities"), keywords: "findings issues cwe vulnérabilités failles", run: () => go("/security/vulnerabilities") },
      { id: "nav-patches", group: "navigate", label: t("nav.patches"), keywords: "diff fix remediation llm correctif remédiation ia", run: () => go("/security/diff-viewer") },
      { id: "nav-repos", group: "navigate", label: t("nav.repositories"), keywords: "repo git scan connect dépôt dépôts connecter", run: () => go("/security/repositories") },
      { id: "nav-export", group: "navigate", label: t("nav.export"), keywords: "download json csv report télécharger exporter rapport", run: () => go("/security/settings") },
      { id: "nav-report", group: "navigate", label: t("nav.report"), keywords: "executive pdf print summary client rapport exécutif imprimer synthèse", run: () => go("/security/report") },
    ];
    const actions: Item[] = [
      { id: "act-scan", group: "actions", label: t("actions.scan"), keywords: "run audit launch webhook lancer analyser", run: () => go("/security/repositories") },
      { id: "act-critical", group: "actions", label: t("actions.critical"), keywords: "critical severity filter critique sévérité filtrer", run: () => go("/security/vulnerabilities?severity=critical") },
      { id: "act-theme", group: "actions", label: t("actions.theme"), keywords: "dark light mode thème sombre clair", run: () => { toggleTheme(); onClose(); } },
      {
        id: "act-signout",
        group: "actions",
        label: t("actions.signout"),
        keywords: "logout sign out déconnexion déconnecter",
        run: () => {
          onClose();
          void fetch("/api/auth/logout", { method: "POST" }).finally(() => window.location.assign("/signin"));
        },
      },
    ];
    const vulns: Item[] =
      state.status === "ready"
        ? state.report.vulnerabilities.map((v) => ({
            id: `v-${v.id}`,
            group: "vulnerabilities" as const,
            label: `${v.cwe}${v.title && v.title !== v.cwe ? ` · ${v.title}` : ""}`,
            hint: v.line ? `${v.file}:${v.line}` : v.file,
            keywords: [v.owaspId, v.owaspName, v.mitreId, v.mitreName, v.tool, v.severity, tSeverity(v.severity), v.source]
              .filter(Boolean)
              .join(" "),
            severity: v.severity,
            run: () => go(`/security/vulnerabilities?v=${encodeURIComponent(v.id)}`),
          }))
        : [];
    return [...nav, ...actions, ...vulns];
  }, [go, onClose, state, t, tSeverity, toggleTheme]);

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const ranked = items
      .map((item) => ({ item, s: score(item, terms) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s);
    const out: Item[] = [];
    let vulnCount = 0;
    for (const { item } of ranked) {
      if (item.group === "vulnerabilities") {
        if (terms.length === 0 || vulnCount >= MAX_VULNERABILITIES) continue;
        vulnCount += 1;
      }
      out.push(item);
    }
    const order = { navigate: 0, actions: 1, vulnerabilities: 2 };
    return terms.length === 0 ? out.sort((a, b) => order[a.group] - order[b.group]) : out;
  }, [items, query]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      results[active]?.run();
    } else if (event.key === "Escape") {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-999999 flex items-start justify-center bg-gray-950/60 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("title")}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-xl dark:border-gray-700 dark:bg-gray-900"
      >
        <div className="flex items-center gap-3 border-b border-gray-100 px-4 dark:border-gray-800">
          <span className="font-mono text-theme-sm text-brand-500">&gt;</span>
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={t("placeholder")}
            aria-label={t("placeholder")}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-results"
            className="h-14 w-full bg-transparent text-base text-gray-800 outline-none placeholder:text-gray-400 dark:text-white/90"
          />
          <kbd className="rounded border border-gray-200 px-1.5 py-0.5 font-mono text-[10px] text-gray-500 dark:border-gray-700">ESC</kbd>
        </div>

        <ul id="command-palette-results" ref={listRef} role="listbox" className="custom-scrollbar max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-8 text-center text-theme-sm text-gray-500 dark:text-gray-400">{t("empty")}</li>
          )}
          {results.map((item, index) => {
            const header =
              index === 0 || results[index - 1].group !== item.group ? t(`groups.${item.group}`) : null;
            return (
              <React.Fragment key={item.id}>
                {header && (
                  <li role="presentation" className="px-3 pt-3 pb-1 text-[10px] font-semibold tracking-widest text-gray-400 uppercase">
                    {header}
                  </li>
                )}
                <li
                  role="option"
                  aria-selected={index === active}
                  data-index={index}
                  onMouseMove={() => setActive(index)}
                  onClick={() => item.run()}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5",
                    index === active ? "bg-brand-500/10 text-brand-600 dark:text-brand-300" : "text-gray-700 dark:text-gray-300",
                  )}
                >
                  {item.severity ? (
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", SEVERITY_TONE[item.severity].solid)} />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full border border-gray-300 dark:border-gray-600" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-theme-sm">{item.label}</span>
                  {item.hint && <span className="max-w-[45%] truncate font-mono text-[11px] text-gray-400">{item.hint}</span>}
                </li>
              </React.Fragment>
            );
          })}
        </ul>

        <div className="flex items-center gap-4 border-t border-gray-100 px-4 py-2 text-[11px] text-gray-400 dark:border-gray-800">
          <span><kbd className="font-mono">↑↓</kbd> {t("keys.move")}</span>
          <span><kbd className="font-mono">↵</kbd> {t("keys.open")}</span>
          <span><kbd className="font-mono">esc</kbd> {t("keys.close")}</span>
          {state.status === "ready" && (
            <span className="ms-auto">{t("indexed", { count: state.report.vulnerabilities.length })}</span>
          )}
        </div>
      </div>
    </div>
  );
}

/** Global ⌘K / Ctrl+K palette. Mounted once in the admin shell. */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  return open ? <PaletteDialog onClose={close} /> : null;
}
