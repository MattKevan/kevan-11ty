import EmbedView from "./embed.astro";
import IconsView from "./icons.astro";
import ListView from "./list.astro";
import PageView from "./page.astro";
import ReaderView from "./reader.astro";

export { VIEW_NAMES } from "./names";

export const views = {
  icons: IconsView,
  list: ListView,
  reader: ReaderView,
  page: PageView,
  embed: EmbedView,
};
