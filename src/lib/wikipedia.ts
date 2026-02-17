// src/lib/wikipedia.ts

const BASE_URL = "https://en.wikipedia.org/w/api.php";
function createDomParser(): DOMParser {
  if (typeof window === "undefined") {
    throw new Error("DOMParser can only be used in the browser");
  }
  return new DOMParser();
}



/* ------------------ Types ------------------ */

export type WikiSubPagesResult = {
  redirectedTo: string;
  links: string[];
};

export type GeoSearchResult = {
  pageid: number;
  title: string;
  lat: number;
  lon: number;
  dist: number;
};

type ApiQuery = Record<string, string | number>;

/* ------------------ Internal API Response Types ------------------ */

type ParseResponse = {
  parse: {
    text?: {
      "*": string;
    } | string;
    redirects?: {
      to: string;
    }[];
  };
  error?: {
    code: string;
    info: string;
  };
};

type ParseLinksResponse = {
  parse?: {
    links?: Array<{
      ns: number;
      "*": string;
      exists?: string;
    }>;
    redirects?: {
      to: string;
    }[];
  };
  error?: {
    code: string;
    info: string;
  };
};

type RandomResponse = {
  query: {
    random: {
      title: string;
    }[];
  };
};

type OpenSearchResponse = [
  string,
  string[],
  string[],
  string[]
];

type GeoSearchResponse = {
  query: {
    geosearch: GeoSearchResult[];
  };
};

/* ------------------ Helpers ------------------ */

async function queryApi<T>(query: ApiQuery): Promise<T> {
  const url = new URL(BASE_URL);
  const params: Record<string, string | number> = { format: "json", origin: "*", ...query };

  Object.keys(params).forEach((key) =>
    url.searchParams.append(key, String(params[key]))
  );

  const response = await fetch(url.toString());
  return response.json();
}

/**
 * Get the title of a page from a URL quickly (no redirect resolution)
 */
const getPageTitleQuickly = (url: string): string =>
  url.split("/").filter(Boolean).pop()!.split("#")[0];

/**
 * Check if a page belongs to the main article namespace
 */
const isArticle = (name: string): boolean =>
  !(name.endsWith(":") ? name.slice(0, -1) : name).includes(":");

/* ------------------ Core parsing logic ------------------ */

/**
 * Get parsed HTML for a page and redirect info
 */
async function getPageHtml(
  pageName: string
): Promise<{
  document: Document;
  redirectedTo: string;
} | null> {
  const res = await queryApi<ParseResponse>({
    action: "parse",
    page: pageName,
    prop: "text",
    section: 0,
    redirects: 1,
  });

  if (res.error || !res.parse) {
    return null;
  }

  const html =
    typeof res.parse.text === "string"
      ? res.parse.text
      : res.parse.text?.["*"];

  if (!html) {
    return null;
  }

  const parser = createDomParser(); // 👈 MUST be inside function

  const document = parser.parseFromString(
    html,
    "text/html"
  );

  return {
    document,
    redirectedTo: res.parse.redirects?.[0]?.to ?? pageName,
  };
}



/**
 * Get first non-empty paragraph (excluding coordinates)
 */
function getFirstParagraph(root: Document): HTMLParagraphElement {
  const paragraph = Array.from(
    root.querySelectorAll<HTMLParagraphElement>(
      ".mw-parser-output > p:not(.mw-empty-elt)"
    )
  ).find((p) => !p.querySelector("#coordinates"));

  if (!paragraph) {
    throw new Error("No valid paragraph found");
  }

  return paragraph;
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
  try {
    const linksRes = await queryApi<ParseLinksResponse>({
      action: "parse",
      page: pageName,
      prop: "links",
      section: 0,
      redirects: 1,
    });

    if (!linksRes.error && linksRes.parse?.links) {
      const redirectedTo = linksRes.parse.redirects?.[0]?.to ?? pageName;
      const links = linksRes.parse.links
        .filter((link) => link.ns === 0 && isArticle(link["*"]))
        .map((link) => link["*"].replace(/_/g, " "));

      const deduped = Array.from(
        new Map(links.map((title) => [getNormalizedId(title), title])).values()
      );

      return { redirectedTo, links: deduped };
    }

    const page = await getPageHtml(pageName);
    if (!page) return { redirectedTo: pageName, links: [] };
    return {
      redirectedTo: page.redirectedTo,
      links: getWikiLinks(
        getFirstParagraph(page.document),
        getNormalizedId
      ),
    };
  } catch {
    return { redirectedTo: pageName, links: [] };
  }
}

/**
 * Get a random Wikipedia article title
 */
export async function getRandomArticle(): Promise<string> {
  const res = await queryApi<RandomResponse>({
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
  const res = await queryApi<OpenSearchResponse>({
    action: "opensearch",
    search,
    limit: 10,
    namespace: 0,
  });

  return res[1];
}

/**
 * Fetch nearby Wikipedia pages around a lat/lon coordinate.
 */
export async function fetchNearbyPages(
  lat: number,
  lon: number,
  radius = 10000,
  limit = 50
): Promise<GeoSearchResult[]> {
  const res = await queryApi<GeoSearchResponse>({
    action: "query",
    list: "geosearch",
    gscoord: `${lat}|${lon}`,
    gsradius: radius,
    gslimit: limit,
  });

  return res.query.geosearch;
}
