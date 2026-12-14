# 🍮 crawlbrulee for n8n

[![npm](https://img.shields.io/npm/v/n8n-nodes-crawlbrulee?style=flat-square&label=npm)](https://www.npmjs.com/package/n8n-nodes-crawlbrulee)
[![license](https://img.shields.io/npm/l/n8n-nodes-crawlbrulee?style=flat-square&label=license)](./LICENSE)

**EU-native web scraping for AI agents & developers.**

put crawlbrulee in your n8n workflows. this community node package turns any url into clean markdown, html, links, images, metadata, a screenshot or a pdf, maps a site's urls, and starts a workflow when a background scrape finishes. it also works as an [AI Agent](https://docs.n8n.io/advanced-ai/) tool, so an agent in n8n can scrape a page on its own.

- **everything runs in the EU.** the fetch, the render, the cache and your result never leave EU servers. the proxy exit is the one hop you choose: pick an EU exit and nothing leaves at all. gdpr-aligned, with a data processing agreement.
- **output made for models.** markdown with ads, popups and cookie banners removed and the links kept, ready for the prompt. full-page screenshots can come back as tiles sized for an image model.
- **the hard parts, handled.** headless Chrome when a page needs it, rotating proxies with country selection, automatic retries, ad and cookie-banner removal, caching, background jobs and signed webhooks.
- **start free.** 750 credits, no credit card.

**get a free api key** → [dashboard.crawlbrulee.com](https://dashboard.crawlbrulee.com)

the package ships the **crawlbrulee** node (7 operations), the **crawlbrulee Trigger** node, and the **crawlbrulee API** credential. this readme covers them. for how the api behaves — endpoints, parameters, limits and errors — see the [api docs](https://crawlbrulee.com/docs).

---

## install

**n8n Cloud:** once the node is verified, open the node panel, search for "crawlbrulee", and pick the node. n8n installs it for you.

**self-hosted:** go to **Settings → Community Nodes → Install**, enter `n8n-nodes-crawlbrulee`, and confirm.

on self-hosted n8n, an AI Agent can only use a community node as a tool when the env var `N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE` is `true`.

## credentials

create an api key in the [dashboard](https://dashboard.crawlbrulee.com), then add a **crawlbrulee API** credential in n8n:

| field | what to put in it |
|---|---|
| API Key | your key, starting with `cwbl_`. required. |
| Base URL | leave as is. |
| Webhook Signing Secret | optional. starts with `whsec_`, from the dashboard under **Account → Webhooks**. |

the **crawlbrulee Trigger** checks deliveries against that secret; leave it empty and it takes them as they come. saving the credential makes a whoami call, so a bad key fails right there, at no credit cost.

## the crawlbrulee node

pick a resource, then an operation:

| resource | operation | what it does |
|---|---|---|
| Scrape | Scrape URL | fetch one url, get back the content you asked for |
| Scrape | Scrape URL (Async) | start a background job, get back its job id |
| Scrape | Get Scrape Status | pending, running, done or failed |
| Scrape | Get Scrape Result | the content of a finished job, for 24 hours after it was submitted |
| Map | Map Website | a site's urls or sitemap files, from its sitemaps and its home page links |
| Account | Get Credit Usage | credits used and left this billing cycle, plus your concurrency limit |
| Account | Get Account Info | the organization and token behind the api key |

### scrape fields

every field has a hint in n8n. three things the hints don't tell you:

- **Extract** gives you exactly what you tick: the node sends every output you left unticked as an explicit "no", so the api's own defaults never add one.
- a **Screenshot** renders the page in a real browser and is billed at the screenshot rate, the priciest one, so leave it on None when you don't need the image. a **PDF** costs the same, and a pdf and a screenshot in one request are billed once.
- **Scrape URL (Async)** takes the same fields as **Scrape URL**, minus **Download Screenshot** and **Download PDF** (a submit gives you a job id, not a file), plus **Webhook URL** and **Webhook Metadata**.

### elements

**Elements** reads named values from the page by CSS selector. add one row per value: a **Name**, a **CSS Selector**, the **Output** (Text, HTML or an Attribute such as `href`), and **All Matches** to get every match as a list. they come back in `elements`, under the names you gave. elements cost no extra credits. **Extract** starts on Markdown and Metadata, so clear it to get only the elements.

for a value per match, like a title, price and link per product, put the request in **Elements (JSON)** under **Options**. it is merged with the list, and each name may be used once:

```json
{
  "books": {
    "selector": "article.book",
    "all": true,
    "fields": {
      "title": { "selector": "h3 a", "output": "attribute", "attribute": "title" },
      "price": ".price"
    }
  }
}
```

with a **heading** row (`h1`, Text), the item's json gets this (the page has 20 books; two are shown here):

```json
{
  "elements": {
    "heading": "Books",
    "books": [
      { "title": "The Night Garden", "price": "€18.90" },
      { "title": "Salt and Stone", "price": "€22.50" }
    ]
  }
}
```

a name with no match is `null` (`[]` with All Matches). selector rules and limits: see [targeted extraction](https://crawlbrulee.com/docs/scrape/targeted-extraction).

### dark mode

set **Color Scheme** to Dark under **Screenshot Options** and the site is asked for its dark theme, so the screenshot shows it. a site without a dark theme, or whose dark theme is only a switch on the page, looks the same as with Light. it costs no extra credits. when the same request also asks for a **PDF**, the pdf shows the dark theme too. a pdf on its own is made with the light theme: the pdf has no color setting of its own.

### pdfs

turn on **PDF** on **Scrape URL** or **Scrape URL (Async)** to save the page as a pdf: a real document with selectable text and working links, backgrounds printed, and no header or footer added. it renders the page in a browser and costs what a screenshot costs; a pdf and a screenshot in one request are billed once. **Extract** starts on Markdown and Metadata, so clear it to get only the pdf.

**PDF Options** sets how it looks. leave it empty for the defaults:

- **Layout**: **Pages** (the default) puts the page on sheets of paper, laid out as in the browser window and shrunk to fit the paper width. **Single Page** makes one page as wide as the browser window and as tall as the web page, up to 15,000 px; a taller page goes on over more pages, and the item carries the `pdf_single_page_overflow` warning.
- **Paper**: A4 (the default) or Letter. **Landscape** turns the paper sideways. both work only with Pages, and the node stops with an error if you set them with Single Page.
- **Media**: **Screen** (the default) is the page as it looks on screen. **Print** uses the site's own print style, which on many sites hides menus and images.

the item gets `pdf` with a `url` and its size in `bytes`. the url is a signed link that expires 24 hours after the scrape (for **Scrape URL (Async)**, 24 hours after the job was submitted), so turn on **Download PDF** to keep the file (see below). when the pdf can't be made (for example the page is over 50 MB as a pdf, or it takes too long), the rest of the scrape still comes back, with the `pdf_unavailable` warning and no `pdf`, and it costs what it would have cost without the pdf. a request that asks only for a pdf of content that can't be made into one, such as a json file, stops with an error and costs no credits. a **Scrape URL (Async)** job that asks only for a screenshot, a pdf or both and gets none ends as `failed` and costs no credits: **Get Scrape Status** says failed, and **Get Scrape Result** stops with an error, `unsupported_pdf_output` or `unsupported_screenshot_output` for content that can't be captured and `job_failed` otherwise. a cached copy answers only when it has a pdf made with the same settings; set **Cache Max Age** to 0 under **Options** to always make a new one. layouts and limits: see [pdf](https://crawlbrulee.com/docs/scrape/pdf).

### screenshots and pdfs as files

turn on **Download Screenshot** — it's on **Scrape URL** and on **Get Scrape Result** — and the node attaches the image as binary data under `screenshot`, plus one key per tile (`screenshot_slice_0`, `screenshot_slice_1`, …) when you set Slice Height. the urls stay in the json too, but they are signed links that expire 24 hours after the scrape (for **Scrape URL (Async)**, 24 hours after the job was submitted), so turn this on when you need the image later in the workflow. a download can fail, since a signed url can expire; the item still comes through with its page content and the reason lands on the json as `screenshot_download_error`.

**Download PDF** works the same way, on **Scrape URL** (when **PDF** is on) and on **Get Scrape Result**: the file lands as binary data under `pdf`, named after the page's host (`example.com.pdf`), and a failed download leaves the reason on `pdf_download_error`.

### map a site

**Map Website** with only a url reads the site's top sitemap files and 2 levels of nested ones, adds the links on its home page, and returns pages. every link carries `url`, `type` (`page`; `sitemap_index` for a sitemap file the map found to be a sitemap index, one that lists other sitemap files; `sitemap` for any other sitemap file) and `lastmod` (the date from the sitemap, as a UTC date and time, or `null` when the sitemap gives none; always `null` for a link found on the home page). under **Options**:

- **Max Results**: the most entries the map finds, counting only the kind set in **Entries**. 5000 by default, up to 100000. discovery stops as soon as this many are found, so a smaller value is a faster map.
- **Entries**: Pages (the default), Sitemaps (sitemap files, of type `sitemap` or `sitemap_index`) or All (both).
- **Sitemap URL**: start from this sitemap file instead of the site's top ones. it must be on the same site, or on a host the site's robots.txt names, such as a CDN.
- **Depth**: how many levels of nested sitemaps to follow: 0 to 3, 3 by default. see [how a map reads sitemaps](https://crawlbrulee.com/docs/map/sitemaps#how-a-map-reads-sitemaps).
- **Modified Since**: only entries whose `lastmod` is at or after this date and time. an entry with no `lastmod` is left out. every sitemap file is read whatever its own date, and each entry is judged by its own `lastmod`. with **Entries** on Sitemaps a sitemap file is returned by its own date, not by the pages in it, so use Pages to find the pages that changed. a map with this set is always fresh, so **Cache Max Age** does nothing. see [find what changed since a date](https://crawlbrulee.com/docs/map/sitemaps#find-what-changed-since-a-date). a time with no time zone is read in the workflow's time zone (its setting, else the instance's).
- **Sitemap Only**: leave out the links found on the home page. a map with **Sitemap URL** or **Modified Since** never adds them.

the site root is listed only when a sitemap lists it. when the site answers 429 (too many requests) on the Sitemap URL file, on its robots.txt or on one of its top sitemap files, the map stops with that rate limit error and costs no credits.

### map a big site in several calls

a very large or deep site is mapped in several calls. first, **Depth** 1 and **Entries** on Sitemaps list the site's top sitemap files and every file they list, in one call. a listed file shows as `sitemap` until a map opens it, even when it is a sitemap index. then read each link of type `sitemap`, plus each `sitemap_index` link that is also in `response_meta.truncation.unread_sitemaps` (an index this map read only in part), with **Sitemap URL** in a next call, one file per call: the files of an index read whole are already in your list. or ask with a higher **Depth** to go deeper. the full walk-through is in [map a very large or deep site in several calls](https://crawlbrulee.com/docs/map/sitemaps#map-a-very-large-or-deep-site-in-several-calls).

for example: **Map Website** with **Depth** 1 and **Entries** on Sitemaps, then **Split Out** on `links`, then **Filter** to keep each link of type `sitemap`, plus each `sitemap_index` link that is also in `unread_sitemaps` (the files of an index read whole are already in the list), then **Loop Over Items**, then **Map Website** with **Sitemap URL** set to `{{ $json.url }}`.

**Max Results** was called Max URLs up to 1.1.0. a saved workflow keeps its value, which now goes to the api as `max_results` instead of the old `max_urls`. the api still returns `total_before_max_urls`, the old name of `total_before_max_results`, with the same value. both old names are removed from the api on 2027-02-01; read `total_before_max_results`.

### what comes back

one item in, one item out: the api's json body becomes the item's `json`, unchanged. **Map Website** adds `pagination` and `truncation` under `response_meta`, and its **Limit** starts at 50 in n8n, not the api's 5000 — n8n's rule for a field named Limit sets that, so raising it is usually the first thing you do. the [api docs](https://crawlbrulee.com/docs) have the full response shape.

set the node's "On Error" setting to continue and a failed item comes back as `{ "error": "…" }` instead of stopping the run.

### the page's own status

**Scrape URL** and **Get Scrape Result** put the HTTP status the site answered with in `page_status_code`, next to `url`. it is the status of the final page, after redirects.

a page the site really served is a normal item, whatever its status. a 404, 410 or 503 page comes back with its content, like any other page. it is not a node error, so "On Error" never sees it. when the status matters to your workflow, check it before you use the content — for example an **If** node on `{{ $json.page_status_code }}` is less than 400.

### when an async job fails

a failed job, on **Get Scrape Status** and in the trigger's item, has `status` `failed`, the failure type in `error` and the text in `error_msg`: what went wrong and what to do. the node passes both through unchanged. the types are:

| `error` | what it means |
|---|---|
| `queue_timeout` | the job waited too long to start, so it was not run. not billed |
| `insufficient_credits` | your account did not have enough credits left when the job was about to start, so it was not run. not billed |
| `scrape_failed` | any other failure |

treat a type you don't know as `scrape_failed`. an older api sent only a sentence in `error` and no `error_msg`, so read `error_msg` first and fall back to `error`. **Get Scrape Result** on a failed job is a node error that shows the text and the failure type.

### zero data retention

turn on **Zero Data Retention** under **Options** of **Scrape URL**, **Scrape URL (Async)** or **Map Website** to keep the result out of the shared cache. anything stored to deliver it is kept for 24 hours, then deleted. it adds 1 credit and must be enabled for your organization. if it is not, the call fails with a clear message and costs no credits. see [zero data retention](https://crawlbrulee.com/docs/zero-data-retention).

### priority

when every concurrency slot of your plan is in use, a new call fails at once with a concurrency limit error. running scrapes, maps and async jobs share those slots, so this can happen while your async jobs run at your plan's full concurrency. add **Priority** under **Options** of **Scrape URL** or **Map Website** and set it to High to wait up to 30 seconds for a free slot instead, ahead of your waiting async jobs. if no slot frees up in that time, the call fails the same way. it costs the same, and a High call can take up to 30 seconds longer. **Scrape URL (Async)** has no Priority. leave the option out and the request carries no priority. see [priority](https://crawlbrulee.com/docs/rate-limits#priority).

### headers and cookies

to send your own HTTP headers and cookies to the site, for example an `Authorization` header or a fixed `User-Agent` that a site has on its allowlist, add **Headers** or **Cookies** under **Options** of **Scrape URL** or **Scrape URL (Async)**. add one row per header or cookie, with a **Name** and a **Value**. a row with a name but an empty value stops the node with an error, because that is usually an expression that came back empty for this item. header values show in the editor as typed; n8n hides cookie values. both are saved with the workflow, so clear any secret before you share or export the workflow.

- headers go only to the origin of the url (same scheme, host and port), or to its https version when the url is http, and not on a redirect to another origin. cookies go only to the host of the url.
- a request with headers or cookies is never cached: it never reads from or writes to the cache, so each run is a fresh scrape. it costs the same as any fresh scrape, with no extra fee.
- use **Locale** for the language, not an `Accept-Language` header, and **Cookies** for cookies, not a `Cookie` header.
- your own `User-Agent` can lower the success rate, and the item then carries the `custom_user_agent` warning in `warnings`. never put secrets in the `User-Agent`.
- on a plain `http://` url, headers and cookies travel unencrypted.

a header the api does not take comes back as an error that names it. rules and limits: see [headers and cookies](https://crawlbrulee.com/docs/scrape/custom-headers-and-cookies).

### actions: click, type and scroll before the page is read

add **Actions** on **Scrape URL** or **Scrape URL (Async)** to do things on the page first: click a "load more" button, type in a search box, pick an option from a dropdown, scroll, or wait for something to appear. every output, the screenshot and the pdf included, shows the page as the actions left it. one row per action, in order; drag rows to change the order. each row's **Type** shows only the fields that type takes:

| type | what it does | fields |
|---|---|---|
| Wait | pause for a set time | **Milliseconds** (up to 60,000) |
| Wait For | wait until an element is on the page and visible, up to 10 seconds | **CSS Selector** |
| Click | click an element (a tap on mobile) | **CSS Selector** |
| Type | type text into a field, such as a search box; click its button next to send it | **CSS Selector**, **Text** (1 to 200 characters, no line breaks or tabs), **Clear First** |
| Select | pick an option in a dropdown | **CSS Selector**, **Pick By** (Label or Value), **Option** |
| Scroll | scroll to the top, bottom, left or right edge, by a number of pixels, or to an element | **Scroll To**, **Pixels** or **Element Selector**, **Scroll Speed**, and **Duration (Milliseconds)** when the speed is Custom |
| Hover | move the mouse over an element or a point (always skipped on mobile) | **Hover On**, **Element Selector** or **X** and **Y** |

every row also has **Optional**: when an optional action fails, the list goes on with the next one.

- up to 12 actions and 60 seconds for the whole list. a list that does something runs in a browser, so the scrape is billed as a browser scrape, and it is never read from or written to the cache. the actions themselves cost no extra credits.
- when an action fails, the list stops there. the page still comes back as it was at that point, billed as usual, with the `actions_incomplete` warning in `warnings`.
- the item's `actions` lists what happened to each action, in order: `ok`, `failed`, `skipped` (it failed but was optional, or it was a hover on mobile) or `not_run` (the list stopped before it). check it, for example with an **If** node, when your workflow depends on the actions.
- a click (or a type or select whose page sends the form) that loads a new page is followed: you get that page, and the rest of the list runs there. a click that opens a new tab is ignored.
- a scrape with a **Type** action has a lower rate limit of its own.
- if a try fails and is retried, the actions run again from the start. don't use them for something that must happen only once, like placing an order.
- a row with a missing field, a number that isn't one or is out of range, a **Text** over 200 characters or with a line break or tab, an **Element Selector** of just `top`, `bottom`, `left` or `right` (those mean the edges: use **Scroll To**, or a more specific selector such as `body top`), or more than 12 rows stops the node with an error before anything is sent. the error names the row by its number and type, never by its text.
- **Text** shows in the editor as typed and is saved with the workflow, like a header value. if it is private, set it with an expression from an earlier node, and clear it before you share or export the workflow.

**Actions Before** under **Screenshot Options** is deprecated: use **Actions**, which takes the same waits and scrolls and more. a saved workflow that uses it keeps working, and its rows are now sent as **Actions**. you can't use both in one node. rules and limits: see [actions](https://crawlbrulee.com/docs/scrape/actions).

### what a call cost

scrape, map and finished-job responses carry `response_meta.usage`, so the cost of each call is in front of you:

| field | what it is |
|---|---|
| `total_credit_cost` | credits this call cost |
| `engine_credit_cost` | the engine's base price: 1 for `http`, 3 for `browser`, 5 for `screenshot` (a screenshot or a pdf), 0 for `cache` |
| `proxy_multiplier` | 1 for the Basic proxy tier, 5 for Advanced |
| `screenshot_slicing_credit_cost` | 1 when the screenshot was cut into slices on this call, else 0 (reusing slices from the cache costs 0). not on **Map Website** |
| `zero_data_retention_credit_cost` | 1 when **Zero Data Retention** added its credit to this call, else 0 |
| `engine`, `proxy` | the engine and the proxy tier that did the work |

`total_credit_cost` is always `engine_credit_cost × proxy_multiplier + screenshot_slicing_credit_cost + zero_data_retention_credit_cost` (map has no slicing part). a page we don't bill, such as one the site answered with a 5xx status, has 0 in every `*_credit_cost` field. the [credits and pricing](https://crawlbrulee.com/docs/credits-and-pricing) page lists what is billed.

## the crawlbrulee Trigger

use it to react to a background scrape instead of polling for it:

1. add a **crawlbrulee Trigger**, give it the same credential, and copy the webhook url it shows.
2. paste that url into the **Webhook URL** field of a **Scrape URL (Async)** operation.
3. when the job finishes, we post one `scrape.complete` event there and the trigger fires.

the item carries the event id, the timestamp and the job data. a job that got a page has status `success` and the page's HTTP status in `page_status_code`, so a 404 page arrives as `success` too. a job that asked only for a screenshot or a pdf and got none arrives as `failed`. turn on **Fetch Result** and, for a job that succeeded, the trigger fetches the page content into `result`; if that fetch fails, the reason lands in `result_error` and the item still comes through.

with the secret set, the trigger checks the HMAC-SHA256 signature on every delivery. it drops one that fails the check, one that isn't a `scrape.complete` event, and one whose event id is among the last 500 it saw: nothing runs, and we still answer 200 so it is not retried. that id list lives in the node's workflow data, so a fresh copy of the workflow starts empty.

## errors

the node turns api errors into messages you can act on: a rate limit says how long to wait, a Zero Data Retention request your organization cannot make yet says to turn the option off or ask us to enable it, out of credits and concurrency limit are each named (the concurrency limit message points you at **Priority**), a full async queue says that nothing was created or billed and to wait for some jobs to start before you submit again, an anti-bot block says so with no retry hint, a scrape error points you at the Advanced proxy tier and at Require JS, and a site we could not reach at all (for example it timed out, or its certificate is bad) tells you to check the url and try again later. the raw response stays on the error for the n8n error view, and every error name is in the [error reference](https://crawlbrulee.com/docs/errors).

## development

```bash
pnpm install
pnpm lint     # the same rule set n8n's verification scan runs
pnpm verify   # lint, format, typecheck, tests, build
pnpm dev      # local n8n with this node linked, rebuilt on every change
```

`pnpm dev` links the package into its own n8n under `~/.n8n-node-cli` and starts it on `localhost:5678` — the first run downloads n8n, so give it a while; press `o` to open it. add `--external-n8n` when you run n8n yourself, with `N8N_DEV_RELOAD=true` set there.

the package has **zero runtime dependencies**, because a verified n8n node may not ship any: `@crawlbrulee/sdk` is a types-only dev dependency, and the signature check uses the Web Crypto global.

## part of the crawlbrulee toolkit

one api, many ways to call it:

- **[js/ts sdk](https://github.com/crawlbrulee/crawlbrulee-js)** — `@crawlbrulee/sdk`
- **[python sdk](https://github.com/crawlbrulee/crawlbrulee-py)** — `crawlbrulee` on pypi
- **[cli](https://github.com/crawlbrulee/crawlbrulee-cli)** — `npx crawlbrulee`
- **[mcp server](https://github.com/crawlbrulee/crawlbrulee-mcp)** — `@crawlbrulee/mcp`
- **[agent skills](https://github.com/crawlbrulee/crawlbrulee-skills)** — for skills-aware coding agents

docs: [crawlbrulee.com/docs](https://crawlbrulee.com/docs) · dashboard: [dashboard.crawlbrulee.com](https://dashboard.crawlbrulee.com)

## license

[MIT](./LICENSE)
