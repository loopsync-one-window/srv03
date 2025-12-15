export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type AgentAction =
  | { type: "click"; ref: string; bounds?: Bounds }
  | { type: "type"; ref: string; text: string; bounds?: Bounds }
  | { type: "scroll"; y?: number; ref?: string; position?: "top" | "center" | "bottom"; bounds?: Bounds }
  | { type: "navigate"; url: string }
  | { type: "highlight"; ref: string; bounds?: Bounds }
  | { type: "wait"; ms: number }
  | { type: "submit"; ref: string }
  | { type: "select-option"; ref: string; value: string }
  | { type: "extract"; fields: string[] }
  | { type: "back" }
  | { type: "forward" }
  | { type: "open-tab"; url: string }
  | { type: "enter"; ref: string };

export interface AgentTodoItem {
  id: string;
  title: string;
  description?: string;
  status?: "pending" | "in_progress" | "done" | "skipped";
  actions: AgentAction[];
}

export interface AgentResponse {
  message: string;
  todos?: AgentTodoItem[];
  actions: AgentAction[];
}
