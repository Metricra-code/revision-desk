"use client";

import Link from "next/link";
import { use } from "react";
import type { ProjectDetail, Viewer } from "@/domain/types";
import { RoundList } from "@/components/RoundList";
import { RoundMeter } from "@/components/RoundMeter";
import { ErrorBox, Loading } from "@/components/StatusView";
import { SubmitRoundForm } from "@/components/SubmitRoundForm";
import { useApi } from "@/lib/useApi";

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = use(params);
  const detail = useApi<ProjectDetail>(`/api/projects/${encodeURIComponent(id)}`);
  const me = useApi<Viewer>("/api/me");

  if (detail.state.status === "loading" || me.state.status === "loading") return <Loading />;
  if (detail.state.status === "error") {
    return (
      <div className="space-y-4">
        <ErrorBox
          error={detail.state.error}
          onRetry={detail.state.error.code === "NOT_FOUND" ? undefined : detail.reload}
        />
        <Link href="/projects" className="text-sm text-ink-soft underline underline-offset-4">回專案列表</Link>
      </div>
    );
  }
  if (me.state.status === "error") return <ErrorBox error={me.state.error} onRetry={me.reload} />;

  const { project, rounds, nextRoundScope } = detail.state.data;
  const { refreshError } = detail.state;
  const viewer = me.state.data;

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link href="/projects" className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          ← 專案列表
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-3">
          <h1 className="font-serif text-3xl font-extrabold">{project.name}</h1>
          <span className="flex items-center gap-3">
            <RoundMeter used={rounds.length} included={project.includedRounds} />
            <span className="text-sm text-ink-soft">
              合約 {project.includedRounds} 輪，已用 {rounds.length} 輪
            </span>
          </span>
        </div>
      </div>
      {refreshError && <ErrorBox error={{ ...refreshError, message: `畫面沒有更新到最新：${refreshError.message}` }} onRetry={detail.reload} />}
      {viewer.role === "client" && (
        <SubmitRoundForm
          projectId={project.id}
          nextRoundNumber={rounds.length + 1}
          nextRoundScope={nextRoundScope}
          onSubmitted={detail.reload}
        />
      )}
      <section aria-labelledby="history-heading" className="flex flex-col gap-4">
        <h2 id="history-heading" className="font-serif text-xl font-extrabold">修改紀錄</h2>
        <RoundList rounds={rounds} canEditStatus={viewer.role === "studio"} onStatusChanged={detail.reload} />
      </section>
    </div>
  );
}
