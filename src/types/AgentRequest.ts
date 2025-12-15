import { CeresPageSnapshot } from "./Snapshot.js";

export interface AgentRequest {
  goal: string;
  page: CeresPageSnapshot;
  threadId?: string | null;
}
