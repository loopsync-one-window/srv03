export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface InteractiveElement {
  ref: string;
  tag: string;
  text: string;
  href?: string;
  role?: string;
  inputType?: string;
  clickable: boolean;
  bounds: Bounds;
  attributes: Record<string, string>;
}

export interface CeresPageSnapshot {
  url: string;
  title: string;
  viewport: { width: number; height: number };
  scroll: { x: number; y: number };
  headings: { level: number; text: string }[];
  images: any[];
  links: InteractiveElement[];
  buttons: InteractiveElement[];
  inputs: InteractiveElement[];
  forms: any[];
  interactiveElements: InteractiveElement[];
  rawTextBlocks: { text: string; bounds: Bounds }[];
}
