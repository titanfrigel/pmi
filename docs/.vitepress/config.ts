import { defineConfig } from "vitepress";

export default defineConfig({
  title: "International mobility platform",
  description: "Documentation of a fictional engineering school's international mobility platform",
  lang: "en",
  base: "/pmi/",
  srcExclude: ["plans/**", "specs/**", "subject/**"],
  // The ADR index keeps its GitHub-friendly README.md name in the repository.
  rewrites: { "adr/README.md": "adr/index.md" },
  cleanUrls: true,
  lastUpdated: true,
  themeConfig: {
    search: { provider: "local" },
    nav: [
      { text: "User guide", link: "/user-guide/" },
      { text: "Technical documentation", link: "/technical/" },
      { text: "Decisions", link: "/adr/" },
    ],
    sidebar: [
      { text: "Product", items: [{ text: "Requirements", link: "/product/requirements" }] },
      {
        text: "Identity",
        items: [
          { text: "School identity", link: "/identity/" },
          { text: "Colour and typography", link: "/identity/colour-and-type" },
          { text: "Style guide", link: "/identity/style-guide" },
        ],
      },
      {
        text: "Architecture",
        items: [{ text: "Architecture overview", link: "/architecture/overview" }],
      },
      {
        text: "Technical documentation",
        items: [
          { text: "Overview", link: "/technical/" },
          { text: "Data model", link: "/technical/data-model" },
          { text: "Rules engine", link: "/technical/rules-engine" },
          { text: "Assignment algorithms", link: "/technical/algorithms" },
          { text: "Web design system", link: "/technical/web-design-system" },
          { text: "External services", link: "/technical/external-services" },
        ],
      },
      { text: "Decisions", items: [{ text: "Decision records", link: "/adr/" }] },
    ],
    socialLinks: [{ icon: "github", link: "https://github.com/titanfrigel/pmi" }],
    footer: {
      message: "Educational project: fictional partnerships.",
    },
  },
});
