export const roles = ["student", "admin"] as const;
export type Role = (typeof roles)[number];
