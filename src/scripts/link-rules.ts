export type ClickInfo = {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  href: string | null;
  target: string | null;
  download: boolean;
  siteOrigin: string;
};

/**
 * True only for a plain left click on a same-origin `/apps/` link. Every other
 * click is left to the browser so new tabs, downloads and external links work.
 */
export function shouldIntercept(info: ClickInfo): boolean {
  if (info.button !== 0) return false;
  if (info.metaKey || info.ctrlKey || info.shiftKey || info.altKey) return false;
  if (info.defaultPrevented) return false;
  if (info.download) return false;
  if (info.target && info.target !== "_self") return false;
  if (!info.href) return false;

  let url: URL;
  try {
    url = new URL(info.href, info.siteOrigin);
  } catch {
    return false;
  }

  return url.origin === info.siteOrigin && url.pathname.startsWith("/apps/");
}
