// src/lib/wikipedia.ts

const BASE_URL = "https://en.wikipedia.org/w/api.php";

const domParser = new DOMParser();

/* ------------------ Types ------------------ */

export type WikiSubPagesResult = {
  redirectedTo: string;
  links: string[];
};

/* ------------------ Helpers ------------------ */

type ApiQuery = Record<string, string | number>;

async function queryApi(query: ApiQuery): Promise<any> {
  const url = new URL(BASE_URL);
  const params = { format: "json", origin: "*", ...query };

  Object.keys(params).forEach((key) =>
    url.searchParams.append(key, String(params[key]))
  );

  const response = await fetch(url.toString());
  return response.json();
}

/**
 * Get the title of a page from a URL quickly, but inaccurately (no redirects)
 */
const getPageTitleQuickly = (url: string): string =>
  url.split("/").filter(Boolean).pop()!.split("#")[0];

/**
 * Decide whether a page belongs to the main article namespace
 */
const isArticle = (name: string): boolean =>
  !(name.endsWith(":") ? name.slice(0, -1) : name).includes(":");

/* ------------------ Core parsing logic ------------------ */

/**
 * Get parsed HTML for a page and info about redirects
 */
async function getPageHtml(pageName: string): Promise<{
  document: Document;
  redirectedTo: string;
}> {
  const res = await queryApi({
    action: "parse",
    page: pageName,
    prop: "text",
    section: 0,
    redirects: 1,
  });

  return {
    document: domParser.parseFromString(
      res.parse.text["*"],
      "text/html"
    ),
    redirectedTo: res.parse.redirects?.[0]?.to ?? pageName,
  };
}

/**
 * Get the first non-empty paragraph (excluding coordinates)
 */
function getFirstParagraph(root: Document): HTMLParagraphElement {
  return Array.from(
    root.querySelectorAll<HTMLParagraphElement>(
      ".mw-parser-output > p:not(.mw-empty-elt)"
    )
  ).find((p) => !p.querySelector("#coordinates"))!;
}

/**
 * Extract unique Wikipedia article links from a paragraph
 */
function getWikiLinks(
  element: HTMLElement,
  getNormalizedId: (value: string) => string
): string[] {
  const links = Array.from(element.querySelectorAll("a"))
    .map((a) => a.getAttribute("href"))
    .filter(
      (href): href is string =>
        !!href && href.startsWith("/wiki/")
    )
    .map(getPageTitleQuickly)
    .filter(isArticle)
    .map((title) => title.replace(/_/g, " "));

  const ids = links.map(getNormalizedId);
  const isUnique = ids.map(
    (id, i) => ids.indexOf(id) === i
  );

  return links.filter((_, i) => isUnique[i]);
}

/* ------------------ Public API ------------------ */

/**
 * Given a page title, get:
 * - resolved page title (after redirects)
 * - linked sub-pages from first paragraph
 */
export async function getSubPages(
  pageName: string,
  getNormalizedId: (value: string) => string
): Promise<WikiSubPagesResult> {
  const { document, redirectedTo } = await getPageHtml(pageName);

  return {
    redirectedTo,
    links: getWikiLinks(
      getFirstParagraph(document),
      getNormalizedId
    ),
  };
}

/**
 * Get a random Wikipedia article title
 */
export async function getRandomArticle(): Promise<string> {
  const res = await queryApi({
    action: "query",
    list: "random",
    rnlimit: 1,
    rnnamespace: 0,
  });

  return res.query.random[0].title;
}

/**
 * Get autocomplete suggestions
 */
export async function getSuggestions(
  search: string
): Promise<string[]> {
  const res = await queryApi({
    action: "opensearch",
    search,
    limit: 10,
    namespace: 0,
  });

  return res[1];
}
