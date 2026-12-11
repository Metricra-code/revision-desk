"use client";

import Link from "next/link";
import type { ProjectSummary } from "@/domain/types";
import { RoundMeter } from "@/components/RoundMeter";
import { ErrorBox, Loading } from "@/components/StatusView";
import { useApi } from "@/lib/useApi";

export default function ProjectsPage() {
  const { state, reload } = useApi<ProjectSummary[]>("/api/projects");

  if (state.status === "loading") return <Loading />;
  if (state.status === "error") return <ErrorBox error={state.error} onRetry={reload} />;

  return (
    <>
      <div className="flex items-baseline justify-between border-b-2 border-ink pb-3">
        <h1 className="font-serif text-3xl font-extrabold">專案</h1>
        <span className="font-mono text-xs text-pencil">{state.data.length} 件</span>
      </div>
      <ul className="divide-y divide-ink/15">
        {state.data.map((project) => {
          const overLimit = project.roundsUsed > project.includedRounds;
          return (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-5 sm:grid-cols-[1fr_auto_6rem]"
              >
                <span className="font-serif text-xl font-semibold underline-offset-[6px] group-hover:underline">
                  {project.name}
                </span>
                <span className="flex items-center gap-3 justify-self-end">
                  <RoundMeter used={project.roundsUsed} included={project.includedRounds} />
                  <span className={`font-mono text-sm ${overLimit ? "text-stamp" : "text-ink-soft"}`}>
                    {project.roundsUsed}/{project.includedRounds}
                  </span>
                </span>
                <span className="col-span-2 text-sm text-ink-soft sm:col-span-1 sm:text-right">
                  {project.openItems > 0 ? `未完成 ${project.openItems} 項` : "全部完成"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
