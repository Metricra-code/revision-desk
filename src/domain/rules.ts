import type { ItemStatus, Project, RoundScope, Viewer } from "./types";

export function classifyRound(roundNumber: number, includedRounds: number): RoundScope {
  return roundNumber <= includedRounds ? "included" : "extra";
}

const ALLOWED_TRANSITIONS: Record<ItemStatus, readonly ItemStatus[]> = {
  todo: ["doing", "done"],
  doing: ["todo", "done"],
  done: ["doing"],
};

export function canTransition(from: ItemStatus, to: ItemStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function canViewProject(viewer: Viewer, project: Project): boolean {
  return viewer.role === "studio" || viewer.clientId === project.clientId;
}

export function canSubmitRound(viewer: Viewer, project: Project): boolean {
  return viewer.role === "client" && viewer.clientId === project.clientId;
}

export function canUpdateItemStatus(viewer: Viewer): boolean {
  return viewer.role === "studio";
}
