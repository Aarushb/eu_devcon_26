// Canonical module titles from the ABST Participant Manual TOC (3rd ed., Jan 2014).

export const MODULE_TITLES: Record<number, string> = {
  1: "Introduction to the Security Industry",
  2: "The Canadian Legal System and Security Professionals",
  3: "Basic Security Procedures",
  4: "Communication for Security Professionals",
  5: "Documentation and Evidence",
  6: "Response Procedures for Security Professionals",
  7: "Health and Safety for Security Professionals",
};

export type ScaffoldMode = "dual-pane" | "tooltip" | "english-only";

export function scaffoldModeFor(moduleNumber: number): ScaffoldMode {
  if (moduleNumber <= 2) return "dual-pane";
  if (moduleNumber <= 4) return "tooltip";
  return "english-only";
}

export const PLACEHOLDER_HI = "[Hindi translation pending setup]";
