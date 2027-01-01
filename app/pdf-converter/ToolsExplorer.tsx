"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { Search, SearchX, X } from "lucide-react";
import ToolViewCount from "@/components/ToolViewCount";
import { useLanguage } from "@/components/LanguageProvider";
import { getLocalizedTool } from "@/lib/tool-translations";
import { TOOL_GROUPS, toolGroups, type DirectoryGroup } from "@/lib/tool-directory";

export default function ToolsExplorer({ anchor }: { anchor: string }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DirectoryGroup | "all">("all");
  const filterId = useId();
  const search = useRef<HTMLInputElement>(null);
  const { lang, t } = useLanguage();

  const qLower = query.trim().toLowerCase();
  const groups = toolGroups("", category)
    .map((group) => {
      const filtered = group.tools.filter((tool) => {
        if (!qLower) return true;
        const loc = getLocalizedTool(lang, tool.id, tool.title, tool.short);
        const hay = `${tool.title} ${tool.short} ${loc.title} ${loc.short} ${tool.keywords.join(" ")} ${group.label} ${t.explorer.groups[group.id] ?? ""}`.toLowerCase();
        return qLower.split(/\s+/).every((word) => hay.includes(word));
      });
      return { ...group, tools: filtered };
    })
    .filter(({ tools }) => tools.length > 0);
  const count = groups.reduce((sum, { tools }) => sum + tools.length, 0);

  return (
    <section id={anchor} data-i18n-managed="true" aria-labelledby={`${anchor}-heading`} className="scroll-mt-24 space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id={`${anchor}-heading`} className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            {t.explorer.heading}
          </h2>
          <p className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800" role="status">
            {count} {count === 1 ? t.explorer.toolSingular : t.explorer.toolPlural}
          </p>
        </div>

        <div className="relative mt-4">
          <label htmlFor={filterId} className="sr-only">
            {t.explorer.heading}
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-slate-500"
          />
          <input
            ref={search}
            id={filterId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.explorer.searchPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pe-12 ps-12 text-base text-slate-950 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-red-700 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                search.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute end-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-600 hover:bg-slate-200"
            >
              <X aria-hidden="true" size={18} />
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter tools by category">
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
            className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${
              category === "all"
                ? "border-red-700 bg-red-700 text-white shadow-sm"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.explorer.allTools}
          </button>
          {TOOL_GROUPS.map(({ id, label, icon: Icon, color, border }) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition ${border} ${color} ${
                category === id ? "ring-2 ring-current ring-offset-1" : "hover:brightness-95"
              }`}
            >
              <Icon size={16} aria-hidden="true" />
              {t.explorer.groups[id] ?? label}
            </button>
          ))}
        </div>
      </div>

      {groups.length ? (
        <div className="space-y-8">
          {groups.map(({ id, label, icon: Icon, color, border, tools }) => (
            <section key={id} className="space-y-3" aria-labelledby={`${anchor}-${id}`}>
              <div className="flex items-center gap-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${color}`}>
                  <Icon size={19} aria-hidden="true" />
                </span>
                <h3 id={`${anchor}-${id}`} className="text-xl font-extrabold tracking-tight text-slate-950">
                  {t.explorer.groups[id] ?? label}
                </h3>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                  {tools.length}
                </span>
              </div>
              <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((tool) => {
                  const loc = getLocalizedTool(lang, tool.id, tool.title, tool.short);
                  return (
                    <li key={tool.id}>
                      <Link
                        href={tool.href}
                        prefetch={false}
                        className={`group flex h-full flex-col gap-3 rounded-2xl border bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${border}`}
                      >
                        <div className="flex items-start gap-3">
                          <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${color}`}>
                            <tool.icon size={22} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="font-bold leading-snug text-slate-950 group-hover:text-red-800">
                                {loc.title}
                              </h4>
                              {tool.badge && (
                                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-extrabold text-red-700">
                                  {tool.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">
                              {loc.short}
                            </p>
                          </div>
                        </div>
                        <div className="ms-14 mt-auto text-xs">
                          <ToolViewCount slug={tool.id} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <SearchX className="mx-auto text-slate-500" size={32} aria-hidden="true" />
          <h3 className="text-lg font-bold text-slate-950">{t.explorer.noMatches}</h3>
          <p className="text-sm text-slate-600">{t.explorer.noMatchesHint}</p>
          <button
            type="button"
            className="min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            onClick={() => {
              setQuery("");
              setCategory("all");
              search.current?.focus();
            }}
          >
            {t.explorer.showAll}
          </button>
        </div>
      )}
    </section>
  );
}
