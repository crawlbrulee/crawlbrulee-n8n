import type { INode } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import type {
	AsyncScrapeRequest,
	ScrapeCleanup,
	ScrapeElementLeafSpec,
	ScrapeElementOutput,
	ScrapeElements,
	ScrapeExtract,
	ScrapeLocation,
	ScrapeAction,
	ScrapeActionType,
	ScrapeRequest,
	ScreenshotRequest,
} from '@crawlbrulee/sdk';

export type ExtractKey = 'markdown' | 'cleaned_html' | 'raw_html' | 'links' | 'images' | 'metadata';
export const EXTRACT_KEYS: ExtractKey[] = [
	'markdown',
	'cleaned_html',
	'raw_html',
	'links',
	'images',
	'metadata',
];

export type ProxyChoice = 'auto' | 'basic' | 'advanced';

/** What a sync scrape or a map does when every concurrency slot of the plan is in use. */
export type Priority = 'normal' | 'high';

/** One row of the Elements list in the UI. */
export interface ElementRow {
	name?: string;
	selector?: string;
	output?: ScrapeElementOutput;
	attribute?: string;
	all?: boolean;
}

/** One row of the Headers list in the UI. */
export interface HeaderRow {
	name?: string;
	value?: string;
}

/** One row of the Cookies list in the UI. */
export interface CookieRow {
	name?: string;
	value?: string;
}

/** A cookie as the api takes it. */
export interface ScrapeCookie {
	name: string;
	value: string;
}

/** The PDF options in the UI. */
export type PdfLayout = 'pages' | 'single_page';
export type PdfPaper = 'a4' | 'letter';
export type PdfMedia = 'screen' | 'print';
export type ColorScheme = 'light' | 'dark';

/** `extract.pdf` as the api takes it. `{}` takes every default. */
export interface ScrapePdfRequest {
	layout?: PdfLayout;
	paper?: PdfPaper;
	landscape?: boolean;
	media?: PdfMedia;
}

/**
 * The request fields `extract.pdf` and `extract.screenshot.color_scheme`, local until
 * the sdk ships them. Then remove this and use `ScrapeRequest` /
 * `AsyncScrapeRequest` / `ScrapeExtract` / `ScreenshotRequest` again.
 */
export type ScreenshotRequestBody = ScreenshotRequest & { color_scheme?: ColorScheme };
export type ScrapeExtractBody = Omit<ScrapeExtract, 'screenshot'> & {
	screenshot?: ScreenshotRequestBody;
	pdf?: ScrapePdfRequest;
};
/** The fields Scrape URL and Scrape URL (Async) share. */
type SharedScrapeBody = Omit<ScrapeRequest, 'extract'> & { extract?: ScrapeExtractBody };

/**
 * `priority` is local until the sdk ships it. Only the sync scrape takes it: the async
 * scrape refuses it, so `AsyncScrapeRequestBody` has no such field.
 */
export type ScrapeRequestBody = SharedScrapeBody & { priority?: Priority };
export type AsyncScrapeRequestBody = Omit<AsyncScrapeRequest, 'extract'> & {
	extract?: ScrapeExtractBody;
};

/** One row of the deprecated Screenshot Options › Actions Before list. */
export interface ScreenshotAction {
	/** Defaults to wait, so n8n may leave it out of the row. */
	type?: 'wait' | 'scroll';
	value: number;
}

/*
 * The Actions rows follow the sdk's ScrapeAction types: one type per action, joined on
 * `type`, and an action whose modes take different fields split into one type per mode,
 * with `?: never` keeping the other mode's fields out. Select is not split: both of its
 * modes use the one Option field. A row holds the fields of the editor, not of the
 * api: actionFromRow turns one into the other. A field with a default in the editor is
 * optional here, since n8n may leave it out of the row.
 */

/** Fields every Actions row takes. */
interface ActionRowBase {
	/** When true, a failure of this action does not stop the list. */
	optional?: boolean;
}

/** Wait for a set time. */
export interface WaitActionRow extends ActionRowBase {
	type: 'wait';
	/** Milliseconds to wait. Defaults to 1000. */
	ms?: number;
}

/** How fast a Scroll row scrolls: steady, instant, or Duration (ms) when custom. */
type ScrollSpeed = 'steady' | 'instant' | 'custom';

/** Scroll by a number of pixels. */
export interface ScrollByActionRow extends ActionRowBase {
	type: 'scroll';
	scrollTo: 'pixels';
	/** Pixels to scroll down. Defaults to 1000. */
	pixels?: number;
	scrollSelector?: never;
	scrollSpeed?: ScrollSpeed;
	durationMs?: number;
}

/** Scroll to an edge of the page, or to the element in Element Selector. */
export interface ScrollToActionRow extends ActionRowBase {
	type: 'scroll';
	/** Defaults to bottom. */
	scrollTo?: 'top' | 'bottom' | 'left' | 'right' | 'element';
	pixels?: never;
	/** The element to scroll to, when Scroll To is element. */
	scrollSelector?: string;
	scrollSpeed?: ScrollSpeed;
	durationMs?: number;
}

/** Scroll the page: by pixels, or to a place. */
export type ScrollActionRow = ScrollByActionRow | ScrollToActionRow;

/** Wait for an element to appear. */
export interface WaitForActionRow extends ActionRowBase {
	type: 'wait_for';
	selector?: string;
}

/** Move the mouse over an element, or to a point in the window. */
export type HoverActionRow = ActionRowBase & { type: 'hover' } & (
		| {
				/** Defaults to element. */
				hoverOn?: 'element';
				hoverSelector?: string;
				x?: never;
				y?: never;
		  }
		| {
				hoverOn: 'point';
				hoverSelector?: never;
				x?: number;
				y?: number;
		  }
	);

/**
 * Click an element. Click is the default Type, so n8n may leave `type` out of the row: a
 * row without one is a Click.
 */
export interface ClickActionRow extends ActionRowBase {
	type?: 'click';
	selector?: string;
}

/** Type text into a field. */
export interface TypeActionRow extends ActionRowBase {
	type: 'type';
	selector?: string;
	text?: string;
	clear?: boolean;
}

/** Pick an option in a `<select>` dropdown, by its label or by its value. */
export interface SelectActionRow extends ActionRowBase {
	type: 'select';
	selector?: string;
	/** Defaults to label. */
	selectBy?: 'label' | 'value';
	/** The option's label or value, as Select By says. */
	option?: string;
}

/** One row of the Actions list in the UI, told apart by `type`. */
export type ActionRow =
	| WaitActionRow
	| ScrollActionRow
	| WaitForActionRow
	| HoverActionRow
	| ClickActionRow
	| TypeActionRow
	| SelectActionRow;

/** The most actions in one request. */
export const MAX_ACTIONS = 12;
/** The longest text a Type action takes. */
export const MAX_TYPE_TEXT = 200;
/** The longest Wait, and the longest scroll Duration, in milliseconds. */
export const MAX_ACTION_MS = 60000;
/** The largest X or Y a Hover at a point takes, in pixels. */
export const MAX_HOVER_POINT = 10000;
/** The edges Scroll To takes by name: an Element Selector that is one of them means the edge. */
const SCROLL_EDGES: readonly string[] = ['top', 'bottom', 'left', 'right'];
/** Line breaks and tabs, which Type text may not have. */
const LINE_BREAK_OR_TAB = /[\t\n\v\f\r\u0085\u2028\u2029]/;

export interface ScrapeParams {
	url: string;
	extract: ExtractKey[];
	elements?: { element?: ElementRow[] };
	actions?: { action?: ActionRow[] };
	screenshotType: 'none' | 'viewport' | 'full_page';
	screenshotOptions: {
		width?: number;
		height?: number;
		deviceScaleFactor?: number;
		deviceMode?: 'desktop' | 'mobile';
		actionsBefore?: { action?: ScreenshotAction[] };
		sliceHeight?: number;
		colorScheme?: ColorScheme;
	};
	pdf?: boolean;
	pdfOptions?: {
		layout?: PdfLayout;
		paper?: PdfPaper;
		landscape?: boolean;
		media?: PdfMedia;
	};
	options: {
		proxy?: ProxyChoice;
		requireJs?: boolean;
		removeAdsAndPopups?: boolean;
		excludeSelectors?: string[];
		cacheMaxAge?: string;
		locale?: string;
		country?: string;
		zeroDataRetention?: boolean;
		elementsJson?: string | Record<string, unknown>;
		headers?: { header?: HeaderRow[] };
		cookies?: { cookie?: CookieRow[] };
		/** Scrape URL only. The editor hides it on Scrape URL (Async). */
		priority?: Priority;
	};
	webhookUrl?: string;
	webhookMetadata?: string | Record<string, unknown>;
}

/** Digits-only becomes seconds; anything else is passed through as an ISO-8601 cutoff. */
export function parseCacheMaxAge(value: string | undefined): number | string | undefined {
	if (value === undefined) return undefined;
	const s = value.trim();
	if (s === '') return undefined;
	return /^\d+$/.test(s) ? Number(s) : s;
}

export function isSet(v: unknown): boolean {
	return v !== undefined && v !== null && v !== '';
}

function buildScreenshot(
	node: INode,
	itemIndex: number,
	p: ScrapeParams,
): ScreenshotRequestBody | undefined {
	if (p.screenshotType === 'none') return undefined;
	const o = p.screenshotOptions ?? {};
	const shot: ScreenshotRequestBody = { type: p.screenshotType };

	const hasWidth = isSet(o.width);
	const hasHeight = isSet(o.height);
	if (hasWidth !== hasHeight) {
		throw new NodeOperationError(node, 'Screenshot Width and Height must be set together', {
			itemIndex,
		});
	}
	if (hasWidth && hasHeight) {
		shot.viewport = { width: Number(o.width), height: Number(o.height) };
		if (isSet(o.deviceScaleFactor)) shot.viewport.device_scale_factor = Number(o.deviceScaleFactor);
	} else if (isSet(o.deviceScaleFactor)) {
		throw new NodeOperationError(node, 'Device Scale Factor needs Screenshot Width and Height', {
			itemIndex,
		});
	}
	if (o.deviceMode === 'desktop' || o.deviceMode === 'mobile') shot.device_mode = o.deviceMode;
	if (o.colorScheme === 'light' || o.colorScheme === 'dark') shot.color_scheme = o.colorScheme;

	// Actions Before rows are sent as top-level actions now: see buildActions.
	if (isSet(o.sliceHeight)) {
		const height = Number(o.sliceHeight);
		if (height < 500)
			throw new NodeOperationError(node, 'Slice Height must be at least 500 pixels', { itemIndex });
		shot.actions_after = [{ type: 'slice', height }];
	}
	return shot;
}

const ACTION_LABELS: Record<ScrapeActionType, string> = {
	wait: 'Wait',
	scroll: 'Scroll',
	wait_for: 'Wait For',
	hover: 'Hover',
	click: 'Click',
	type: 'Type',
	select: 'Select',
};

/**
 * A number field of an action row: the fallback when the row leaves it out, an error naming
 * the row when it is not a number or is outside min to max. The value itself is never shown.
 */
function toNumber(
	node: INode,
	itemIndex: number,
	where: string,
	value: unknown,
	fallback: number,
	field: string,
	min?: number,
	max?: number,
): number {
	const n =
		value === undefined
			? fallback
			: typeof value === 'number'
				? value
				: Number(typeof value === 'string' && value.trim() !== '' ? value : NaN);
	if (!Number.isFinite(n)) {
		throw new NodeOperationError(node, `${where}: ${field} must be a number`, {
			itemIndex,
			description: 'If it is an expression, check that it gives a number for this item.',
		});
	}
	if ((min !== undefined && n < min) || (max !== undefined && n > max)) {
		throw new NodeOperationError(node, `${where}: ${field} must be from ${min} to ${max}`, {
			itemIndex,
		});
	}
	return n;
}

/**
 * One Actions row as the api takes it. Errors name the row by its position and type only:
 * the text of a Type action can be private, so no message shows it.
 */
function actionFromRow(
	node: INode,
	itemIndex: number,
	row: ActionRow,
	position: number,
): ScrapeAction {
	const type = row.type ?? 'click';
	// own keys only: a Type like 'toString' must not pass as a known type
	const label = Object.prototype.hasOwnProperty.call(ACTION_LABELS, type)
		? ACTION_LABELS[type]
		: undefined;
	if (label === undefined) {
		throw new NodeOperationError(node, `Action ${position} has an unknown Type`, { itemIndex });
	}
	const where = `Action ${position} (${label})`;
	const required = (value: unknown, field: string): string => {
		const s = String(value ?? '').trim();
		if (s === '') {
			throw new NodeOperationError(node, `${where} needs ${field}`, {
				itemIndex,
				description: 'If it is an expression, check that it is set for this item.',
			});
		}
		return s;
	};
	// a number set by an expression skips the field's own limits, so they are checked here
	const num = (value: unknown, fallback: number, field: string, min?: number, max?: number) =>
		toNumber(node, itemIndex, where, value, fallback, field, min, max);
	const optional = row.optional === true ? { optional: true } : {};

	// switching on row.type, not type, narrows row to the fields of its own action
	switch (row.type) {
		case 'wait':
			return {
				type: row.type,
				ms: num(row.ms, 1000, 'Milliseconds', 0, MAX_ACTION_MS),
				...optional,
			};
		case 'scroll': {
			const speed =
				row.scrollSpeed === 'instant'
					? { duration_ms: 0 }
					: row.scrollSpeed === 'custom'
						? {
								duration_ms: num(row.durationMs, 2000, 'Duration (Milliseconds)', 0, MAX_ACTION_MS),
							}
						: {};
			if (row.scrollTo === 'pixels')
				return { type: row.type, pixels: num(row.pixels, 1000, 'Pixels'), ...speed, ...optional };
			if (row.scrollTo === 'element') {
				const to = required(row.scrollSelector, 'an Element Selector');
				// the api reads top, bottom, left and right as the edges of the page
				if (SCROLL_EDGES.includes(to.toLowerCase())) {
					throw new NodeOperationError(node, `${where}: Element Selector can't be ${to}`, {
						itemIndex,
						description: `To scroll to the ${to} of the page, set Scroll To to ${to}. For an element named ${to}, make the selector more specific, such as body ${to}.`,
					});
				}
				return { type: row.type, to, ...speed, ...optional };
			}
			return { type: row.type, to: row.scrollTo ?? 'bottom', ...speed, ...optional };
		}
		case 'hover':
			if (row.hoverOn === 'point') {
				return {
					type: row.type,
					x: num(row.x, 0, 'X', 0, MAX_HOVER_POINT),
					y: num(row.y, 0, 'Y', 0, MAX_HOVER_POINT),
					...optional,
				};
			}
			return {
				type: row.type,
				selector: required(row.hoverSelector, 'an Element Selector'),
				...optional,
			};
		case 'wait_for':
		case undefined:
		case 'click':
			return {
				type: row.type ?? 'click',
				selector: required(row.selector, 'a CSS Selector'),
				...optional,
			};
		case 'type': {
			const selector = required(row.selector, 'a CSS Selector');
			const text = String(row.text ?? '');
			if (text === '') throw new NodeOperationError(node, `${where} needs Text`, { itemIndex });
			if (text.length > MAX_TYPE_TEXT) {
				throw new NodeOperationError(
					node,
					`${where}: Text is longer than ${MAX_TYPE_TEXT} characters`,
					{ itemIndex },
				);
			}
			if (LINE_BREAK_OR_TAB.test(text)) {
				throw new NodeOperationError(node, `${where}: Text may not have line breaks or tabs`, {
					itemIndex,
				});
			}
			return {
				type: row.type,
				selector,
				text,
				...(row.clear === true ? { clear: true } : {}),
				...optional,
			};
		}
		case 'select': {
			const selector = required(row.selector, 'a CSS Selector');
			if (row.selectBy === 'value') {
				// a value goes as typed, like a header value, spaces included
				const value = String(row.option ?? '');
				if (value === '') {
					throw new NodeOperationError(node, `${where} needs an Option`, {
						itemIndex,
						description: 'If it is an expression, check that it is set for this item.',
					});
				}
				return { type: row.type, selector, value, ...optional };
			}
			// a label is matched without the spaces at either end, so trimming it changes nothing
			return { type: row.type, selector, label: required(row.option, 'an Option'), ...optional };
		}
	}
}

/**
 * The top-level `actions` list, from the Actions list or, for a saved workflow, from the
 * deprecated Screenshot Options › Actions Before rows. Undefined when both are empty.
 */
export function buildActions(
	node: INode,
	itemIndex: number,
	p: ScrapeParams,
): ScrapeAction[] | undefined {
	const rows = p.actions?.action ?? [];
	// the old rows only counted with a screenshot, as before
	const before =
		p.screenshotType === 'none' ? [] : (p.screenshotOptions?.actionsBefore?.action ?? []);
	if (rows.length > 0 && before.length > 0) {
		throw new NodeOperationError(node, 'Use Actions or Actions Before, not both', {
			itemIndex,
			description:
				'Actions Before is deprecated. Add its waits and scrolls to Actions, then remove them from Screenshot Options.',
		});
	}
	if (before.length > 0) {
		if (before.length > 5) {
			throw new NodeOperationError(node, 'Actions Before allows at most 5 actions', { itemIndex });
		}
		// a row without a type is a Wait, the field's default
		return before.map<ScrapeAction>((a, i) => {
			const where = `Actions Before ${i + 1}`;
			return a.type === 'scroll'
				? { type: 'scroll', pixels: toNumber(node, itemIndex, where, a.value, 1000, 'Value') }
				: {
						type: 'wait',
						ms: toNumber(node, itemIndex, where, a.value, 1000, 'Value', 0, MAX_ACTION_MS),
					};
		});
	}
	if (rows.length === 0) return undefined;
	if (rows.length > MAX_ACTIONS) {
		throw new NodeOperationError(node, `Actions allows at most ${MAX_ACTIONS} actions`, {
			itemIndex,
		});
	}
	return rows.map((row, i) => actionFromRow(node, itemIndex, row, i + 1));
}

/** `extract.pdf` from the PDF switch and its options. Undefined when the switch is off. */
export function buildPdf(
	node: INode,
	itemIndex: number,
	p: ScrapeParams,
): ScrapePdfRequest | undefined {
	if (p.pdf !== true) return undefined;
	const o = p.pdfOptions ?? {};
	const pdf: ScrapePdfRequest = {};
	if (o.layout === 'pages' || o.layout === 'single_page') pdf.layout = o.layout;
	if (o.paper === 'a4' || o.paper === 'letter') pdf.paper = o.paper;
	// false is the api default, so only a sideways sheet is sent
	if (o.landscape === true) pdf.landscape = true;
	if (o.media === 'screen' || o.media === 'print') pdf.media = o.media;
	// the api refuses paper or landscape with single_page, even with a default value
	if (pdf.layout === 'single_page' && (pdf.paper !== undefined || pdf.landscape === true)) {
		throw new NodeOperationError(node, 'Paper and Landscape work only with the Pages layout', {
			itemIndex,
			description: 'Remove them from PDF Options, or set Layout to Pages.',
		});
	}
	return pdf;
}

/**
 * Parses JSON typed as text. Bad JSON gets its own error, with the parser's reason when it is
 * short and does not quote the input back.
 */
function parseJsonText(node: INode, itemIndex: number, text: string, field: string): unknown {
	try {
		return JSON.parse(text);
	} catch (error) {
		const reason = error instanceof Error ? error.message : '';
		const safe = reason !== '' && reason.length <= 120 && !reason.includes('"');
		throw new NodeOperationError(node, `${field} is not valid JSON`, {
			itemIndex,
			description: safe ? `${reason}.` : 'Check for a missing quote, comma or bracket.',
		});
	}
}

function parseElementsJson(
	node: INode,
	itemIndex: number,
	raw: string | Record<string, unknown> | undefined,
): Record<string, unknown> {
	if (raw === undefined || raw === null) return {};
	if (typeof raw === 'string' && raw.trim() === '') return {};
	const parsed: unknown =
		typeof raw === 'string' ? parseJsonText(node, itemIndex, raw, 'Elements (JSON)') : raw;
	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
		throw new NodeOperationError(node, 'Elements (JSON) must be a JSON object', {
			itemIndex,
			description: 'Each key is a name, each value a CSS selector or an object.',
		});
	}
	for (const [name, value] of Object.entries(parsed)) {
		const ok = typeof value === 'string' || (typeof value === 'object' && value !== null);
		if (!ok || Array.isArray(value)) {
			throw new NodeOperationError(
				node,
				`Element "${name}" in Elements (JSON) must be a CSS selector or an object`,
				{ itemIndex },
			);
		}
	}
	return parsed as Record<string, unknown>;
}

function elementFromRow(
	node: INode,
	itemIndex: number,
	row: ElementRow,
	name: string,
): string | ScrapeElementLeafSpec {
	const selector = String(row.selector ?? '').trim();
	if (selector === '') {
		throw new NodeOperationError(node, `Element "${name}" needs a CSS Selector`, { itemIndex });
	}
	const output = row.output ?? 'text';
	const all = row.all === true;
	if (output === 'text' && !all) return selector;
	const spec: ScrapeElementLeafSpec = { selector };
	if (output !== 'text') spec.output = output;
	if (output === 'attribute') {
		const attribute = String(row.attribute ?? '').trim();
		if (attribute === '') {
			throw new NodeOperationError(node, `Element "${name}" needs an Attribute`, {
				itemIndex,
				description: 'Set the attribute to read, for example href.',
			});
		}
		spec.attribute = attribute;
	}
	if (all) spec.all = true;
	return spec;
}

/** The Elements list and Elements (JSON), merged into `extract.elements`. Undefined when both are empty. */
export function buildElements(
	node: INode,
	itemIndex: number,
	p: ScrapeParams,
): ScrapeElements | undefined {
	const elements: ScrapeElements = {};
	const twice = (name: string) =>
		new NodeOperationError(node, `Element name "${name}" is used twice`, {
			itemIndex,
			description: 'Each name in Elements and Elements (JSON) must be different.',
		});
	for (const row of p.elements?.element ?? []) {
		const name = String(row.name ?? '').trim();
		// a fully blank row is skipped, like a blank Exclude Selector
		if (name === '' && String(row.selector ?? '').trim() === '') continue;
		if (name === '') {
			throw new NodeOperationError(node, 'Each Element needs a Name', { itemIndex });
		}
		if (Object.prototype.hasOwnProperty.call(elements, name)) throw twice(name);
		elements[name] = elementFromRow(node, itemIndex, row, name);
	}
	// the api checks the rest of each spec; after our own checks it is passed on as is
	const fromJson = parseElementsJson(node, itemIndex, p.options?.elementsJson) as ScrapeElements;
	for (const [name, value] of Object.entries(fromJson)) {
		if (Object.prototype.hasOwnProperty.call(elements, name)) throw twice(name);
		elements[name] = value;
	}
	return Object.keys(elements).length > 0 ? elements : undefined;
}

/** The Headers list as an object. Undefined when it is empty. */
export function buildHeaders(
	node: INode,
	itemIndex: number,
	rows: HeaderRow[] | undefined,
): Record<string, string> | undefined {
	const headers: Record<string, string> = {};
	const seen = new Set<string>();
	for (const row of rows ?? []) {
		const name = String(row.name ?? '').trim();
		const value = String(row.value ?? '');
		// a fully blank row is skipped, like a blank Element
		if (name === '' && value.trim() === '') continue;
		if (name === '') {
			throw new NodeOperationError(node, 'Each Header needs a Name', { itemIndex });
		}
		if (value.trim() === '') throw noValue(node, itemIndex, 'Header', name);
		// the api reads header names without case, so X-Key and x-key are the same header
		if (seen.has(name.toLowerCase())) {
			throw new NodeOperationError(node, `Header "${name}" is used twice`, {
				itemIndex,
				description: 'Header names are read without case. Each one may be used once.',
			});
		}
		seen.add(name.toLowerCase());
		// values go as typed: the api checks them and its error names the header
		headers[name] = value;
	}
	return Object.keys(headers).length > 0 ? headers : undefined;
}

/** The Cookies list as `[{ name, value }]`. Undefined when it is empty. */
export function buildCookies(
	node: INode,
	itemIndex: number,
	rows: CookieRow[] | undefined,
): ScrapeCookie[] | undefined {
	const cookies: ScrapeCookie[] = [];
	for (const row of rows ?? []) {
		const name = String(row.name ?? '').trim();
		const value = String(row.value ?? '');
		if (name === '' && value.trim() === '') continue;
		if (name === '') {
			throw new NodeOperationError(node, 'Each Cookie needs a Name', { itemIndex });
		}
		if (value.trim() === '') throw noValue(node, itemIndex, 'Cookie', name);
		cookies.push({ name, value });
	}
	return cookies.length > 0 ? cookies : undefined;
}

/**
 * A row with a Name but no Value. The api would take an empty value, but in a
 * workflow it is almost always an expression that came back empty for this
 * item (a missing token), and the scrape would run logged out and be billed.
 */
function noValue(
	node: INode,
	itemIndex: number,
	kind: 'Header' | 'Cookie',
	name: string,
): NodeOperationError {
	return new NodeOperationError(node, `${kind} "${name}" has no Value`, {
		itemIndex,
		description:
			'If the Value is an expression, check that it is set for this item. To send nothing, remove the row.',
	});
}

/** `priority` from the Options value. Undefined unless the user added the option. */
export function buildPriority(value: unknown): Priority | undefined {
	if (value === 'normal' || value === 'high') {
		return value;
	}
	return undefined;
}

/** The body of a Scrape URL request. */
export function buildScrapeBody(
	node: INode,
	itemIndex: number,
	p: ScrapeParams,
): ScrapeRequestBody {
	const body: ScrapeRequestBody = buildSharedScrapeBody(node, itemIndex, p);
	const priority = buildPriority(p.options?.priority);
	if (priority !== undefined) {
		body.priority = priority;
	}
	return body;
}

/** The fields both scrape operations send. Never `priority`: the async scrape refuses it. */
function buildSharedScrapeBody(node: INode, itemIndex: number, p: ScrapeParams): SharedScrapeBody {
	const chosen = new Set(p.extract ?? []);
	const elements = buildElements(node, itemIndex, p);
	if (chosen.size === 0 && !elements && p.screenshotType === 'none' && p.pdf !== true) {
		throw new NodeOperationError(
			node,
			'Pick at least one Extract output, an Element, a Screenshot or a PDF',
			{
				itemIndex,
				description: 'The request would ask for nothing.',
			},
		);
	}
	const extract: ScrapeExtractBody = {};
	for (const key of EXTRACT_KEYS) extract[key] = chosen.has(key);
	if (elements) extract.elements = elements;
	const screenshot = buildScreenshot(node, itemIndex, p);
	if (screenshot) extract.screenshot = screenshot;
	const pdf = buildPdf(node, itemIndex, p);
	if (pdf) extract.pdf = pdf;

	const body: SharedScrapeBody = { url: p.url, extract };
	const actions = buildActions(node, itemIndex, p);
	if (actions) body.actions = actions;
	const o = p.options ?? {};

	if (o.proxy) body.proxy = o.proxy;
	if (o.requireJs === true) body.require_js = true;
	if (o.zeroDataRetention === true) body.zero_data_retention = true;

	const cleanup: ScrapeCleanup = {};
	if (typeof o.removeAdsAndPopups === 'boolean') cleanup.ads_and_popups = o.removeAdsAndPopups;
	const selectors = (o.excludeSelectors ?? []).map((s) => s.trim()).filter((s) => s.length > 0);
	if (selectors.length > 0) cleanup.exclude_selectors = selectors;
	if (Object.keys(cleanup).length > 0) body.cleanup = cleanup;

	const maxAge = parseCacheMaxAge(o.cacheMaxAge);
	if (maxAge !== undefined) body.cache = { max_age: maxAge };

	const location: ScrapeLocation = {};
	const locale = String(o.locale ?? '').trim();
	const country = String(o.country ?? '').trim();
	if (locale !== '') location.locale = locale;
	if (country !== '') location.country = country;
	if (Object.keys(location).length > 0) body.location = location;

	const headers = buildHeaders(node, itemIndex, o.headers?.header);
	if (headers) body.headers = headers;
	const cookies = buildCookies(node, itemIndex, o.cookies?.cookie);
	if (cookies) body.cookies = cookies;

	return body;
}

function parseMetadata(
	node: INode,
	itemIndex: number,
	raw: ScrapeParams['webhookMetadata'],
): Record<string, unknown> | undefined {
	if (raw === undefined || raw === null || raw === '') return undefined;
	if (typeof raw === 'object') return raw;
	const parsed = parseJsonText(node, itemIndex, raw, 'Webhook Metadata');
	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
		throw new NodeOperationError(node, 'Webhook Metadata must be a JSON object', { itemIndex });
	return parsed as Record<string, unknown>;
}

export function buildAsyncScrapeBody(
	node: INode,
	itemIndex: number,
	p: ScrapeParams,
): AsyncScrapeRequestBody {
	// a Priority saved before the operation was switched to async is left out
	const body: AsyncScrapeRequestBody = buildSharedScrapeBody(node, itemIndex, p);
	const url = (p.webhookUrl ?? '').trim();
	const metadata = parseMetadata(node, itemIndex, p.webhookMetadata);
	if (!url) {
		if (metadata)
			throw new NodeOperationError(node, 'Webhook Metadata needs a Webhook URL', { itemIndex });
		return body;
	}
	body.webhook = metadata ? { url, metadata } : { url };
	return body;
}
