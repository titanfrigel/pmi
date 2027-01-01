import type { components } from "@pmi/api-client";

export type Destination = components["schemas"]["Destination"];
type Requirements = Destination["fictional"]["requirements"];

export const formatEuros = (amount: number) => `€${amount.toLocaleString("en")}`;

export const formatEnglish = ({ ielts, toeic }: Requirements["english"]) =>
  `IELTS ${ielts.toFixed(1)} or TOEIC ${toeic}`;

export function formatLevels({ english, localLanguage: local }: Requirements) {
  return formatEnglish(english) + (local ? `, and ${local.language} ${local.level}` : "");
}
