import { app, collection, defineDesktop, folder } from "./builders";
import { assertValidTree } from "./validate";

const tree = defineDesktop([
  folder("disk", {
    title: "Matt HD",
    icon: "disk",
    path: "",
    summary: "Case studies, articles and apps.",
    defaultOpen: true,
    onDesktop: true,
    children: [
      app("about", { title: "About", order: 1, icon: "about", content: "about", onDesktop: true }),
      collection("news", {
        title: "News", order: 2,
        icon: "news",
        source: "articles",
        view: "reader",
        notify: true,
        onDesktop: true,
        defaultOpen: true,
        summary: "Articles and notes, newest first.",
      }),
      collection("work", {
        title: "Work", order: 3,
        icon: "folder",
        source: "work",
        view: "icons",
        onDesktop: true,
        summary: "Case studies of design and development work.",
      }),
      collection("projects", {
        title: "Projects", order: 4,
        icon: "folder",
        source: "projects",
        view: "icons",
        summary: "Self-initiated projects.",
      }),
      collection("artwork", {
        title: "Artwork", order: 5,
        icon: "folder",
        source: "artwork",
        view: "icons",
        summary: "Personal art and experiments.",
      }),
      folder("tools", {
        title: "Tools", order: 6,
        icon: "folder",
        children: [
          app("octanaut", {
            title: "Octanaut", order: 1,
            icon: "app",
            embed: "/octanaut/",
            minWidth: 1024,
          }),
        ],
      }),
    ],
  }),
]);

assertValidTree(tree, {
  collections: ["articles", "work", "projects", "artwork", "pages"],
  reserved: ["admin", "octanaut", "feed.xml", "sitemap.xml", "updates.json", "_redirects"],
});

export default tree;
