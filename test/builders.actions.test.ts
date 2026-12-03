import { describe, expect, it } from 'vitest';
import { NodeOperationError } from 'n8n-workflow';
import {
	buildActions,
	buildAsyncScrapeBody,
	buildScrapeBody,
	MAX_ACTIONS,
	type ActionRow,
	type ScrapeParams,
} from '../nodes/Crawlbrulee/builders/scrape';
import { scrapeFields } from '../nodes/Crawlbrulee/descriptions/scrape';

const node = {
	name: 'Crawlbrulee',
	type: 'crawlbrulee',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
} as never;
const base = (over: Partial<ScrapeParams> = {}): ScrapeParams => ({
	url: 'https://example.com',
	extract: ['markdown', 'metadata'],
	screenshotType: 'none',
	screenshotOptions: {},
	options: {},
	...over,
});
const withRows = (...action: ActionRow[]) => base({ actions: { action } });
const build = (...action: ActionRow[]) => buildActions(node, 0, withRows(...action));

/** The message of the error `fn` throws. */
function messageOf(fn: () => unknown): string {
	try {
		fn();
	} catch (err) {
		return err instanceof Error ? err.message : String(err);
	}
	throw new Error('expected a throw');
}

// The text of a Type action: no error message may show it, since it can be private.
const PRIVATE_TEXT = 'my private search words';

describe('buildActions: each type', () => {
	it('builds every type with the fields it takes', () => {
		expect(
			build(
				{ type: 'wait', ms: 500 },
				{ type: 'wait_for', selector: ' .results ' },
				{ type: 'click', selector: '#load-more', optional: true },
				{ type: 'type', selector: '#q', text: 'night garden', clear: true },
				{ type: 'select', selector: '#sort', selectBy: 'value', option: 'price' },
				{ type: 'select', selector: '#sort', selectBy: 'label', option: 'Price: low to high' },
				{ type: 'hover', hoverOn: 'element', hoverSelector: '.menu' },
				{ type: 'hover', hoverOn: 'point', x: 10, y: 20 },
			),
		).toEqual([
			{ type: 'wait', ms: 500 },
			{ type: 'wait_for', selector: '.results' },
			{ type: 'click', selector: '#load-more', optional: true },
			{ type: 'type', selector: '#q', text: 'night garden', clear: true },
			{ type: 'select', selector: '#sort', value: 'price' },
			{ type: 'select', selector: '#sort', label: 'Price: low to high' },
			{ type: 'hover', selector: '.menu' },
			{ type: 'hover', x: 10, y: 20 },
		]);
	});

	it('builds a scroll to an edge, by pixels or to an element, at each speed', () => {
		expect(
			build(
				{ type: 'scroll', scrollTo: 'bottom' },
				{ type: 'scroll', scrollTo: 'top', scrollSpeed: 'instant' },
				{
					type: 'scroll',
					scrollTo: 'pixels',
					pixels: -300,
					scrollSpeed: 'custom',
					durationMs: 1500,
				},
				{ type: 'scroll', scrollTo: 'element', scrollSelector: '#reviews' },
			),
		).toEqual([
			{ type: 'scroll', to: 'bottom' },
			{ type: 'scroll', to: 'top', duration_ms: 0 },
			{ type: 'scroll', pixels: -300, duration_ms: 1500 },
			{ type: 'scroll', to: '#reviews' },
		]);
	});

	it('keeps the text exactly as typed, spaces included', () => {
		expect(build({ type: 'type', selector: '#q', text: '  two words ' })).toEqual([
			{ type: 'type', selector: '#q', text: '  two words ' },
		]);
	});

	it('sends optional on every type when it is on, and leaves optional and clear out when off', () => {
		const rows: ActionRow[] = [
			{ type: 'wait', ms: 1 },
			{ type: 'wait_for', selector: '#a' },
			{ type: 'click', selector: '#a' },
			{ type: 'type', selector: '#a', text: 'x' },
			{ type: 'select', selector: '#a', option: 'x' },
			{ type: 'scroll', scrollTo: 'bottom' },
			{ type: 'scroll', scrollTo: 'pixels', pixels: 10 },
			{ type: 'scroll', scrollTo: 'element', scrollSelector: '#a' },
			{ type: 'hover', hoverSelector: '#a' },
			{ type: 'hover', hoverOn: 'point', x: 1, y: 1 },
		];
		for (const action of build(...rows.map((r) => ({ ...r, optional: true }))) ?? []) {
			expect(action).toHaveProperty('optional', true);
		}
		for (const action of build(...rows.map((r) => ({ ...r, optional: false, clear: false }))) ??
			[]) {
			expect(action).not.toHaveProperty('optional');
			expect(action).not.toHaveProperty('clear');
		}
	});

	it('sends a Select value as typed, and a label without the spaces at either end', () => {
		expect(
			build(
				{ type: 'select', selector: '#s', selectBy: 'value', option: ' any ' },
				{ type: 'select', selector: '#s', selectBy: 'label', option: ' Any ' },
			),
		).toEqual([
			{ type: 'select', selector: '#s', value: ' any ' },
			{ type: 'select', selector: '#s', label: 'Any' },
		]);
	});

	it('takes a text of exactly 200 characters, and refuses 201', () => {
		const at200 = 'x'.repeat(200);
		expect(build({ type: 'type', selector: '#q', text: at200 })).toHaveLength(1);
		expect(messageOf(() => build({ type: 'type', selector: '#q', text: at200 + 'x' }))).toBe(
			'Action 1 (Type): Text is longer than 200 characters',
		);
	});
});

describe('buildActions: mistakes are caught before the request', () => {
	it('names the action by position and type when a field is missing', () => {
		expect(messageOf(() => build({ type: 'wait', ms: 1 }, { type: 'click', selector: ' ' }))).toBe(
			'Action 2 (Click) needs a CSS Selector',
		);
		expect(messageOf(() => build({ type: 'select', selector: '#s', option: '' }))).toBe(
			'Action 1 (Select) needs an Option',
		);
		expect(messageOf(() => build({ type: 'scroll', scrollTo: 'element' }))).toBe(
			'Action 1 (Scroll) needs an Element Selector',
		);
		expect(messageOf(() => build({ type: 'hover' }))).toBe(
			'Action 1 (Hover) needs an Element Selector',
		);
		expect(messageOf(() => build({ type: 'type', selector: '#q', text: '' }))).toBe(
			'Action 1 (Type) needs Text',
		);
	});

	it(`refuses more than ${MAX_ACTIONS} actions`, () => {
		const rows = Array.from({ length: MAX_ACTIONS + 1 }, () => ({ type: 'wait' as const, ms: 1 }));
		expect(() => build(...rows)).toThrow(NodeOperationError);
		expect(messageOf(() => build(...rows))).toBe('Actions allows at most 12 actions');
		expect(build(...rows.slice(1))).toHaveLength(MAX_ACTIONS);
	});

	it('refuses an unknown type, names that only exist on an object prototype included', () => {
		for (const type of ['press', 'toString', 'constructor', '__proto__', 'hasOwnProperty']) {
			expect(messageOf(() => build({ type: type as never }))).toBe('Action 1 has an unknown Type');
		}
	});

	it('never shows the text of a Type action in an error', () => {
		for (const text of [
			PRIVATE_TEXT.repeat(20),
			`${PRIVATE_TEXT}\n`,
			`${PRIVATE_TEXT}\r`,
			`${PRIVATE_TEXT}\tx`,
		]) {
			const msg = messageOf(() => build({ type: 'type', selector: '#p', text }));
			expect(msg).toMatch(/^Action 1 \(Type\): Text/);
			expect(msg).not.toContain(PRIVATE_TEXT);
		}
		const err = (() => {
			try {
				build({ type: 'type', selector: '', text: PRIVATE_TEXT });
			} catch (e) {
				return e as NodeOperationError;
			}
		})();
		expect(JSON.stringify({ message: err?.message, description: err?.description })).not.toContain(
			PRIVATE_TEXT,
		);
	});
});

describe('the deprecated Actions Before rows', () => {
	const before = {
		action: [
			{ type: 'wait' as const, value: 500 },
			{ type: 'scroll' as const, value: 800 },
		],
	};

	it('are sent as top-level actions, and never as actions_before', () => {
		const body = buildScrapeBody(
			node,
			0,
			base({ screenshotType: 'viewport', screenshotOptions: { actionsBefore: before } }),
		);
		expect(body.actions).toEqual([
			{ type: 'wait', ms: 500 },
			{ type: 'scroll', pixels: 800 },
		]);
		expect(JSON.stringify(body)).not.toContain('actions_before');
	});

	it('count only with a screenshot, as before', () => {
		expect(
			buildScrapeBody(
				node,
				0,
				base({ screenshotType: 'none', screenshotOptions: { actionsBefore: before } }),
			),
		).not.toHaveProperty('actions');
	});

	it('cannot be used together with Actions', () => {
		expect(
			messageOf(() =>
				buildScrapeBody(
					node,
					0,
					base({
						screenshotType: 'viewport',
						screenshotOptions: { actionsBefore: before },
						actions: { action: [{ type: 'click', selector: '#a' }] },
					}),
				),
			),
		).toBe('Use Actions or Actions Before, not both');
	});

	it('are ignored next to Actions when Screenshot is None, as they always were without a screenshot', () => {
		const body = buildScrapeBody(
			node,
			0,
			base({
				screenshotType: 'none',
				screenshotOptions: { actionsBefore: before },
				actions: { action: [{ type: 'click', selector: '#a' }] },
			}),
		);
		expect(body.actions).toEqual([{ type: 'click', selector: '#a' }]);
	});
});

describe('the request', () => {
	it('puts actions at the top level, on Scrape URL and Scrape URL (Async)', () => {
		const p = withRows({ type: 'click', selector: '#load-more' });
		expect(buildScrapeBody(node, 0, p).actions).toEqual([
			{ type: 'click', selector: '#load-more' },
		]);
		expect(buildScrapeBody(node, 0, p).extract).not.toHaveProperty('actions');
		expect(buildAsyncScrapeBody(node, 0, p).actions).toEqual([
			{ type: 'click', selector: '#load-more' },
		]);
	});

	it('sends no actions field when the list is empty, so saved workflows send the same request', () => {
		expect(buildScrapeBody(node, 0, base())).not.toHaveProperty('actions');
		expect(buildScrapeBody(node, 0, base({ actions: {} }))).not.toHaveProperty('actions');
		expect(buildScrapeBody(node, 0, base({ actions: { action: [] } }))).not.toHaveProperty(
			'actions',
		);
	});
});

describe('the Actions field', () => {
	const field = scrapeFields.find((f) => f.name === 'actions');

	it('shows on Scrape URL and Scrape URL (Async), with the limits and the retry warning', () => {
		expect(field?.displayOptions?.show?.operation).toEqual(['scrape', 'scrapeAsync']);
		expect(field?.description).toMatch(/12 actions and 60 seconds/);
		expect(field?.description).toMatch(/run again from the start/);
		expect(field?.description).toMatch(/billed as a browser scrape/);
	});

	it('names its fields as the builder reads them', () => {
		// a field named differently from what the builder reads would reach it as missing,
		// and every row of that type would fail at run time while builder tests still pass
		const names = (field as { options: { values: { name: string }[] }[] }).options[0].values
			.map((v) => v.name)
			.sort();
		const rowKeys: Record<keyof ActionRow, true> = {
			type: true,
			selector: true,
			ms: true,
			scrollTo: true,
			pixels: true,
			scrollSelector: true,
			scrollSpeed: true,
			durationMs: true,
			hoverOn: true,
			hoverSelector: true,
			x: true,
			y: true,
			text: true,
			clear: true,
			selectBy: true,
			option: true,
			optional: true,
		};
		expect(names).toEqual(Object.keys(rowKeys).sort());
	});

	it('takes no expression for Type, which decides which fields show', () => {
		const values = (
			field as { options: { values: { name: string; noDataExpression?: boolean }[] }[] }
		).options[0].values;
		expect(values.find((v) => v.name === 'type')?.noDataExpression).toBe(true);
	});

	it('offers all seven action types', () => {
		const values = (
			field as { options: { values: { name: string; options?: { value: string }[] }[] }[] }
		).options[0].values;
		const types = values.find((v) => v.name === 'type')?.options?.map((o) => o.value);
		expect(types?.sort()).toEqual(
			['click', 'hover', 'scroll', 'select', 'type', 'wait', 'wait_for'].sort(),
		);
	});
});
