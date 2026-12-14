import type { INodeProperties } from 'n8n-workflow';
import {
	cacheMaxAgeOption,
	countryOption,
	localeOption,
	priorityOption,
	proxyOption,
	zeroDataRetentionOption,
} from './shared';

const ELEMENTS_DOCS =
	'Selector rules and limits: <a href="https://crawlbrulee.com/docs/scrape/targeted-extraction">targeted extraction docs</a>';

const HEADERS_DOCS =
	'Rules and limits: <a href="https://crawlbrulee.com/docs/scrape/custom-headers-and-cookies">headers and cookies docs</a>';

/** The fields of one Headers row. A header value is often not a secret (a User-Agent, a tenant id), so it shows as typed. */
const headerFields: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		default: '',
		placeholder: 'e.g. Authorization',
	},
	{
		displayName: 'Value',
		name: 'value',
		type: 'string',
		default: '',
	},
];

/** The fields of one Cookies row. A cookie value is almost always a session, so the editor hides it. */
const cookieFields: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		default: '',
		placeholder: 'e.g. session_id',
	},
	{
		displayName: 'Value',
		name: 'value',
		type: 'string',
		typeOptions: { password: true },
		default: '',
	},
];

const resourceShow = { resource: ['scrape'] };
const urlShow = { resource: ['scrape'], operation: ['scrape', 'scrapeAsync'] };
const screenshotShow = { ...urlShow, screenshotType: ['full_page', 'viewport'] };
const pdfShow = { ...urlShow, pdf: [true] };

const PDF_DOCS =
	'Layouts and limits: <a href="https://crawlbrulee.com/docs/scrape/pdf">PDF docs</a>';

const ACTIONS_DOCS =
	'Rules and limits: <a href="https://crawlbrulee.com/docs/scrape/actions">actions docs</a>';

/** Show a field of one Actions row only for these action types. */
const forTypes = (...type: string[]) => ({ show: { type } });

/** The fields of one Actions row. Each type shows only the fields it takes. */
const actionFields: INodeProperties[] = [
	{
		displayName: 'Type',
		name: 'type',
		type: 'options',
		// the other fields of the row show by Type, which an expression can't drive
		noDataExpression: true,
		options: [
			{ name: 'Click', value: 'click', description: 'Click an element (a tap on mobile)' },
			{
				name: 'Hover',
				value: 'hover',
				description: 'Move the mouse over an element or a point. Always skipped on mobile.',
			},
			{ name: 'Scroll', value: 'scroll', description: 'Scroll the page' },
			{
				name: 'Select',
				value: 'select',
				description: 'Pick an option in a dropdown (a select element)',
			},
			{
				name: 'Type',
				value: 'type',
				description:
					'Type text into a field, such as a search box. Click its button next to send it.',
			},
			{ name: 'Wait', value: 'wait', description: 'Pause for a set time' },
			{
				name: 'Wait For',
				value: 'wait_for',
				description: 'Wait until an element is on the page and visible, up to 10 seconds',
			},
		],
		default: 'click',
	},
	{
		displayName: 'CSS Selector',
		name: 'selector',
		type: 'string',
		default: '',
		placeholder: 'e.g. #load-more',
		description: 'The element to act on: the first match on the page',
		displayOptions: forTypes('click', 'type', 'select', 'wait_for'),
	},
	{
		displayName: 'Milliseconds',
		name: 'ms',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 60000 },
		default: 1000,
		description: 'How long to wait, up to 60,000',
		displayOptions: forTypes('wait'),
	},
	{
		displayName: 'Scroll To',
		name: 'scrollTo',
		type: 'options',
		options: [
			{ name: 'Bottom', value: 'bottom', description: 'The bottom of the page' },
			{ name: 'By Pixels', value: 'pixels', description: 'Down by a number of pixels' },
			{
				name: 'Element',
				value: 'element',
				description: 'Bring an element to the middle of the window',
			},
			{ name: 'Left', value: 'left', description: 'The left edge of the page' },
			{ name: 'Right', value: 'right', description: 'The right edge of the page' },
			{ name: 'Top', value: 'top', description: 'The top of the page' },
		],
		default: 'bottom',
		displayOptions: forTypes('scroll'),
	},
	{
		displayName: 'Pixels',
		name: 'pixels',
		type: 'number',
		default: 1000,
		description: 'How far to scroll down. Negative scrolls up.',
		displayOptions: { show: { type: ['scroll'], scrollTo: ['pixels'] } },
	},
	{
		displayName: 'Element Selector',
		name: 'scrollSelector',
		type: 'string',
		default: '',
		placeholder: 'e.g. #reviews',
		description: 'The element to scroll to: the first match on the page',
		displayOptions: { show: { type: ['scroll'], scrollTo: ['element'] } },
	},
	{
		displayName: 'Scroll Speed',
		name: 'scrollSpeed',
		type: 'options',
		options: [
			{
				name: 'Steady',
				value: 'steady',
				description: 'A steady pace, up to 5 seconds, so images further down can load on the way',
			},
			{ name: 'Instant', value: 'instant', description: 'Jump at once' },
			{ name: 'Custom', value: 'custom', description: 'Set how long the scroll takes' },
		],
		default: 'steady',
		displayOptions: forTypes('scroll'),
	},
	{
		displayName: 'Duration (Milliseconds)',
		name: 'durationMs',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 60000 },
		default: 2000,
		description: 'How long the scroll takes, in milliseconds',
		displayOptions: { show: { type: ['scroll'], scrollSpeed: ['custom'] } },
	},
	{
		displayName: 'Hover On',
		name: 'hoverOn',
		type: 'options',
		options: [
			{ name: 'Element', value: 'element' },
			{ name: 'Point', value: 'point', description: 'A point in the window, in pixels' },
		],
		default: 'element',
		displayOptions: forTypes('hover'),
	},
	{
		displayName: 'Element Selector',
		name: 'hoverSelector',
		type: 'string',
		default: '',
		placeholder: 'e.g. .menu',
		description: 'The element to move the mouse over: the first match on the page',
		displayOptions: { show: { type: ['hover'], hoverOn: ['element'] } },
	},
	{
		displayName: 'X',
		name: 'x',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 10000 },
		default: 0,
		description: 'Pixels from the left edge of the window',
		displayOptions: { show: { type: ['hover'], hoverOn: ['point'] } },
	},
	{
		displayName: 'Y',
		name: 'y',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 10000 },
		default: 0,
		description: 'Pixels from the top edge of the window',
		displayOptions: { show: { type: ['hover'], hoverOn: ['point'] } },
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		default: '',
		description:
			'1 to 200 characters, with no line breaks or tabs. Typing takes up to 90 ms a character.',
		displayOptions: forTypes('type'),
	},
	{
		displayName: 'Clear First',
		name: 'clear',
		type: 'boolean',
		default: false,
		description: 'Whether to empty the field before typing',
		displayOptions: forTypes('type'),
	},
	{
		displayName: 'Pick By',
		name: 'selectBy',
		type: 'options',
		options: [
			{ name: 'Label', value: 'label', description: 'The option text as the page shows it' },
			{ name: 'Value', value: 'value', description: "The option's value" },
		],
		default: 'label',
		displayOptions: forTypes('select'),
	},
	{
		displayName: 'Option',
		name: 'option',
		type: 'string',
		default: '',
		placeholder: 'e.g. Price: low to high',
		description: 'The label or value of the option to pick',
		displayOptions: forTypes('select'),
	},
	{
		displayName: 'Optional',
		name: 'optional',
		type: 'boolean',
		default: false,
		description:
			'Whether to go on with the next action if this one fails. It is then reported as skipped.',
	},
];
const jobShow = { resource: ['scrape'], operation: ['getScrapeStatus', 'getScrapeResult'] };

export const scrapeOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: resourceShow },
	options: [
		{
			name: 'Get Scrape Result',
			value: 'getScrapeResult',
			action: 'Get scrape result',
			description:
				"Fetch the content of a finished async scrape, up to 24 hours after it was submitted. The site's own HTTP status is in page_status_code.",
		},
		{
			name: 'Get Scrape Status',
			value: 'getScrapeStatus',
			action: 'Get scrape status',
			description:
				'Check whether an async scrape is pending, running, done or failed. A failed job has its failure type in error and what to do in error_msg. Available for 24 hours after it was submitted.',
		},
		{
			name: 'Scrape URL',
			value: 'scrape',
			action: 'Scrape URL',
			description:
				"Fetch one URL and return the requested content. The site's own HTTP status is in page_status_code.",
		},
		{
			name: 'Scrape URL (Async)',
			value: 'scrapeAsync',
			action: 'Scrape URL async',
			description:
				'Submit a background scrape job and return its job ID. Pair it with the crawlbrulee Trigger.',
		},
	],
	default: 'scrape',
};

export const scrapeFields: INodeProperties[] = [
	{
		// A page the site answers with an error status (404, 410, 503…) is data, not a failure:
		// the api returns it with 200, so the item goes out on the normal path and On Error never
		// sees it. Say so where the user builds the workflow.
		displayName:
			'A page the site answers with an error, like a 404, still comes back as a normal item, not as a node error. Its HTTP status is in page_status_code. Check it, for example with an If node, before you use the content.',
		name: 'pageStatusNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { resource: ['scrape'], operation: ['scrape', 'getScrapeResult'] } },
	},
	{
		displayName: 'Job ID',
		name: 'jobId',
		type: 'string',
		required: true,
		default: '',
		description: 'The job ID returned by Scrape URL (Async)',
		displayOptions: { show: jobShow },
	},
	{
		displayName: 'URL',
		name: 'url',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. https://example.com',
		description: 'The URL to scrape',
		displayOptions: { show: urlShow },
	},
	{
		displayName: 'Extract',
		name: 'extract',
		type: 'multiOptions',
		options: [
			{ name: 'Cleaned HTML', value: 'cleaned_html', description: 'The main page content as HTML' },
			{ name: 'Images', value: 'images', description: 'Inline images found on the page' },
			{ name: 'Links', value: 'links', description: 'Links found on the page' },
			{ name: 'Markdown', value: 'markdown', description: 'The page as clean Markdown' },
			{
				name: 'Metadata',
				value: 'metadata',
				description: 'Title, description and OG/Twitter tags',
			},
			{ name: 'Raw HTML', value: 'raw_html', description: 'The page HTML exactly as it arrived' },
		],
		default: ['markdown', 'metadata'],
		description: 'Which outputs to return',
		displayOptions: { show: urlShow },
	},
	{
		displayName: 'Elements',
		name: 'elements',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Element',
		default: {},
		description: `Values to read from the page by CSS selector. They come back in elements, under the names you give. No extra credits. ${ELEMENTS_DOCS}.`,
		displayOptions: { show: urlShow },
		options: [
			{
				name: 'element',
				displayName: 'Element',
				values: [
					{
						displayName: 'All Matches',
						name: 'all',
						type: 'boolean',
						default: false,
						description:
							'Whether to return every match as a list. Off returns the first match, or null when nothing matches.',
					},
					{
						displayName: 'Attribute',
						name: 'attribute',
						type: 'string',
						default: '',
						placeholder: 'e.g. href',
						description: 'The attribute to read',
						displayOptions: { show: { output: ['attribute'] } },
					},
					{
						displayName: 'CSS Selector',
						name: 'selector',
						type: 'string',
						default: '',
						placeholder: 'e.g. .price',
						description: 'Which element on the page to read',
					},
					{
						displayName: 'Name',
						name: 'name',
						type: 'string',
						default: '',
						placeholder: 'e.g. price',
						description: 'The key this value gets in elements',
					},
					{
						displayName: 'Output',
						name: 'output',
						type: 'options',
						options: [
							{
								name: 'Attribute',
								value: 'attribute',
								description: 'One attribute, like href. href and src come back as full URLs.',
							},
							{ name: 'HTML', value: 'html', description: 'The HTML of the element itself' },
							{ name: 'Text', value: 'text', description: 'The text inside the element' },
						],
						default: 'text',
						description: 'What to read from each match',
					},
				],
			},
		],
	},
	{
		displayName: 'Actions',
		name: 'actions',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, sortable: true },
		placeholder: 'Add Action',
		default: {},
		description: `Things to do on the page, in order, before it is read: click a button, type in a search box, pick an option, scroll, or wait for something to appear. Every output, the screenshot and the PDF included, shows the page as the actions left it. Up to 12 actions and 60 seconds in total. A list that does something runs in a browser, is billed as a browser scrape and is never cached; the actions themselves cost no extra credits. When an action fails, the list stops and the page still comes back, with the actions_incomplete warning; each action's result is in actions. If a try fails and is retried, the actions run again from the start, so don't use them for something that must happen only once, like placing an order. ${ACTIONS_DOCS}.`,
		displayOptions: { show: urlShow },
		options: [
			{
				name: 'action',
				displayName: 'Action',
				values: actionFields,
			},
		],
	},
	{
		displayName: 'Screenshot',
		name: 'screenshotType',
		type: 'options',
		options: [
			{ name: 'Full Page', value: 'full_page', description: 'The whole scrollable page' },
			{ name: 'None', value: 'none', description: 'No screenshot' },
			{ name: 'Viewport', value: 'viewport', description: 'The visible part of the page' },
		],
		default: 'none',
		description: 'Capture a screenshot. Uses a headless browser; adds latency and credits.',
		displayOptions: { show: urlShow },
	},
	{
		displayName: 'Screenshot Options',
		name: 'screenshotOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: screenshotShow },
		options: [
			{
				// Deprecated: kept so saved workflows keep their rows. They are sent as Actions now.
				displayName: 'Actions Before (Deprecated)',
				name: 'actionsBefore',
				type: 'fixedCollection',
				typeOptions: { multipleValues: true },
				placeholder: 'Add Action',
				default: {},
				description:
					'Waits and scrolls before the capture, at most 5. Use Actions instead: it takes these and more. Rows here are sent as Actions, and you cannot use both.',
				options: [
					{
						name: 'action',
						displayName: 'Action',
						values: [
							{
								displayName: 'Type',
								name: 'type',
								type: 'options',
								options: [
									{
										name: 'Scroll',
										value: 'scroll',
										description: 'Scroll by a number of pixels. Negative scrolls up.',
									},
									{
										name: 'Wait',
										value: 'wait',
										description: 'Pause for a number of milliseconds',
									},
								],
								default: 'wait',
							},
							{
								displayName: 'Value',
								name: 'value',
								type: 'number',
								default: 1000,
								description: 'Milliseconds for Wait, pixels for Scroll',
							},
						],
					},
				],
			},
			{
				displayName: 'Color Scheme',
				name: 'colorScheme',
				type: 'options',
				options: [
					{
						name: 'Dark',
						value: 'dark',
						description:
							'Ask the site for its dark theme. A site without one looks the same as with Light.',
					},
					{ name: 'Light', value: 'light', description: "The site's light theme" },
				],
				default: 'light',
				description:
					'Light or dark. Dark asks the site for its dark theme, if it has one; a PDF in the same request shows it too. No extra credits.',
			},
			{
				displayName: 'Device Mode',
				name: 'deviceMode',
				type: 'options',
				options: [
					{ name: 'Desktop', value: 'desktop' },
					{ name: 'Mobile', value: 'mobile' },
				],
				default: 'desktop',
				description: 'Emulate a desktop or a mobile browser',
			},
			{
				displayName: 'Device Scale Factor',
				name: 'deviceScaleFactor',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 3 },
				default: 1,
				description: 'Device pixel ratio, e.g. 2 for retina. Needs Width and Height.',
			},
			{
				displayName: 'Height',
				name: 'height',
				type: 'number',
				typeOptions: { minValue: 16, maxValue: 10000 },
				default: 800,
				description: 'Viewport height in pixels. Set together with Width.',
			},
			{
				displayName: 'Slice Height',
				name: 'sliceHeight',
				type: 'number',
				typeOptions: { minValue: 500 },
				default: 1000,
				description:
					'Cut the screenshot into horizontal tiles of this height in pixels, at least 500',
			},
			{
				displayName: 'Width',
				name: 'width',
				type: 'number',
				typeOptions: { minValue: 16, maxValue: 10000 },
				default: 1280,
				description: 'Viewport width in pixels. Set together with Height.',
			},
		],
	},
	{
		displayName: 'Download Screenshot',
		name: 'downloadScreenshot',
		type: 'boolean',
		default: false,
		description:
			'Whether to download the screenshot (and its slices) into binary data on the item. Screenshot links are signed and expire 24 hours after the scrape.',
		// Only the sync scrape returns an image; an async submit returns a job id, so Get Scrape
		// Result carries its own Download Screenshot field further down.
		displayOptions: {
			show: {
				resource: ['scrape'],
				operation: ['scrape'],
				screenshotType: ['full_page', 'viewport'],
			},
		},
	},
	{
		displayName: 'PDF',
		name: 'pdf',
		type: 'boolean',
		default: false,
		description: `Whether to save the page as a PDF, with selectable text and working links. Uses a headless browser and costs what a screenshot costs; a PDF and a screenshot in one request are billed once. The item gets pdf, with a signed link that expires 24 hours after the scrape. ${PDF_DOCS}.`,
		displayOptions: { show: urlShow },
	},
	{
		displayName: 'PDF Options',
		name: 'pdfOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: pdfShow },
		options: [
			{
				displayName: 'Landscape',
				name: 'landscape',
				type: 'boolean',
				default: false,
				description: 'Whether to turn the paper sideways. Only with the Pages layout.',
			},
			{
				displayName: 'Layout',
				name: 'layout',
				type: 'options',
				options: [
					{
						name: 'Pages',
						value: 'pages',
						description:
							'The page on sheets of paper, laid out as in the browser window and shrunk to fit the paper width',
					},
					{
						name: 'Single Page',
						value: 'single_page',
						description:
							'One page as wide as the browser window and as tall as the web page, up to 15,000 px. A taller page goes on over more pages.',
					},
				],
				default: 'pages',
				description: 'How the page is laid out in the PDF',
			},
			{
				displayName: 'Media',
				name: 'media',
				type: 'options',
				options: [
					{
						name: 'Print',
						value: 'print',
						description:
							"The site's own print style, which on many sites hides menus and images. A site without one looks as on screen.",
					},
					{ name: 'Screen', value: 'screen', description: 'The page as it looks on screen' },
				],
				default: 'screen',
				description: 'Which style of the site the PDF uses',
			},
			{
				displayName: 'Paper',
				name: 'paper',
				type: 'options',
				options: [
					{ name: 'A4', value: 'a4' },
					{ name: 'Letter', value: 'letter' },
				],
				default: 'a4',
				description: 'Paper size. Only with the Pages layout.',
			},
		],
	},
	{
		displayName: 'Download PDF',
		name: 'downloadPdf',
		type: 'boolean',
		default: false,
		description:
			'Whether to download the PDF into binary data on the item. PDF links are signed and expire 24 hours after the scrape.',
		// like Download Screenshot: an async submit returns a job id, so Get Scrape Result
		// carries its own Download PDF field further down
		displayOptions: { show: { resource: ['scrape'], operation: ['scrape'], pdf: [true] } },
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: urlShow },
		options: [
			cacheMaxAgeOption('2 days'),
			{
				displayName: 'Cookies',
				name: 'cookies',
				type: 'fixedCollection',
				typeOptions: { multipleValues: true },
				placeholder: 'Add Cookie',
				default: {},
				description: `Your own cookies to send to the site with the request. Sent only to the host of the URL. A request with headers or cookies is never cached. ${HEADERS_DOCS}.`,
				options: [
					{
						name: 'cookie',
						displayName: 'Cookie',
						values: cookieFields,
					},
				],
			},
			countryOption,
			{
				displayName: 'Elements (JSON)',
				name: 'elementsJson',
				type: 'json',
				default: '',
				placeholder:
					'e.g. {"books": {"selector": "article.book", "all": true, "fields": {"title": {"selector": "h3 a", "output": "attribute", "attribute": "title"}, "price": ".price"}}}',
				description: `Elements as a JSON object, merged with the Elements list. Use it for fields, which read values inside each match (:scope reads the match itself), like a title and price per product. ${ELEMENTS_DOCS}.`,
			},
			{
				displayName: 'Exclude Selectors',
				name: 'excludeSelectors',
				type: 'string',
				typeOptions: { multipleValues: true, multipleValueButtonText: 'Add Selector' },
				default: [],
				placeholder: 'e.g. .cookie-banner',
				description:
					'CSS selectors removed before anything is extracted, Elements included, except Raw HTML. Requests with different selectors do not share cached results.',
			},
			{
				displayName: 'Headers',
				name: 'headers',
				type: 'fixedCollection',
				typeOptions: { multipleValues: true },
				placeholder: 'Add Header',
				default: {},
				description: `Your own HTTP headers to send to the site with the request, for example Authorization, an API key, or a fixed User-Agent that the site has on an allowlist. Sent only to the origin of the URL (or its HTTPS version, for an HTTP URL), not on a redirect to another origin. Use Cookies for cookies and Locale for the language. Your own User-Agent can lower the success rate and adds the custom_user_agent warning; never put secrets in it. A request with headers or cookies is never cached. ${HEADERS_DOCS}.`,
				options: [
					{
						name: 'header',
						displayName: 'Header',
						values: headerFields,
					},
				],
			},
			localeOption,
			{
				...priorityOption,
				// the Options collection is shared with Scrape URL (Async), which refuses priority
				displayOptions: { show: { '/operation': ['scrape'] } },
			},
			proxyOption,
			{
				displayName: 'Remove Ads & Popups',
				name: 'removeAdsAndPopups',
				type: 'boolean',
				default: true,
				description:
					'Whether to remove ads, cookie banners, consent dialogs and chat widgets before extracting',
			},
			{
				displayName: 'Require JS',
				name: 'requireJs',
				type: 'boolean',
				default: false,
				description:
					'Whether to go straight to a headless browser. Without it, a page that needs one still gets one; turn it on when you know the page needs JavaScript, to save time.',
			},
			zeroDataRetentionOption,
		],
	},
	{
		displayName: 'Webhook URL',
		name: 'webhookUrl',
		type: 'string',
		default: '',
		placeholder: 'e.g. https://your-n8n.example/webhook/…',
		description:
			'Receives a signed scrape.complete POST when the job finishes. Paste the URL shown by a crawlbrulee Trigger node.',
		displayOptions: { show: { resource: ['scrape'], operation: ['scrapeAsync'] } },
	},
	{
		displayName: 'Webhook Metadata',
		name: 'webhookMetadata',
		type: 'json',
		default: '',
		description: 'JSON object echoed back in the webhook as data.metadata, up to 2048 bytes',
		displayOptions: { show: { resource: ['scrape'], operation: ['scrapeAsync'] } },
	},
	{
		displayName: 'Download Screenshot',
		name: 'downloadScreenshot',
		type: 'boolean',
		default: false,
		description:
			'Whether to download the screenshot (and its slices) into binary data when the result has one. Screenshot links expire 24 hours after the job was submitted.',
		displayOptions: { show: { resource: ['scrape'], operation: ['getScrapeResult'] } },
	},
	{
		displayName: 'Download PDF',
		name: 'downloadPdf',
		type: 'boolean',
		default: false,
		description:
			'Whether to download the PDF into binary data when the result has one. PDF links expire 24 hours after the job was submitted.',
		displayOptions: { show: { resource: ['scrape'], operation: ['getScrapeResult'] } },
	},
];
