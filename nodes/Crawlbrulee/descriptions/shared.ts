import type { INodeProperties } from 'n8n-workflow';

export const proxyOption: INodeProperties = {
	displayName: 'Proxy',
	name: 'proxy',
	type: 'options',
	options: [
		{
			name: 'Advanced',
			value: 'advanced',
			description: 'Enhanced proxy tier with a higher success rate on hard sites',
		},
		{
			name: 'Auto',
			value: 'auto',
			description:
				'Starts light and steps up on its own when a site needs more: a stronger proxy or, on a scrape, a real browser. You are billed at the tier that delivered.',
		},
		{ name: 'Basic', value: 'basic', description: 'Basic proxy tier, lowest cost' },
	],
	default: 'auto',
	description: 'Proxy tier used to fetch the page',
};

/**
 * Priority, for Scrape URL and Map Website only: the async scrape refuses it. It sits in
 * Options, so the request carries it only once the user adds it.
 */
export const priorityOption: INodeProperties = {
	displayName: 'Priority',
	name: 'priority',
	type: 'options',
	options: [
		{
			name: 'High',
			value: 'high',
			description:
				'Wait up to 30 seconds for a free slot, ahead of your waiting async jobs. The call can take up to 30 seconds longer.',
		},
		{ name: 'Normal', value: 'normal', description: 'Fail at once with a concurrency limit error' },
	],
	default: 'normal',
	description:
		'What to do when every concurrency slot of your plan is in use. High waits up to 30 seconds for a free slot instead of failing at once. Same price. <a href="https://crawlbrulee.com/docs/rate-limits#priority">Priority docs</a>.',
};

export const cacheMaxAgeOption = (defaultText: string): INodeProperties => ({
	displayName: 'Cache Max Age',
	name: 'cacheMaxAge',
	type: 'string',
	default: '',
	placeholder: 'e.g. 3600',
	description: `Seconds, or an ISO-8601 cutoff. Cached results older than this are skipped. Default ${defaultText}.`,
});

export const zeroDataRetentionOption: INodeProperties = {
	displayName: 'Zero Data Retention',
	name: 'zeroDataRetention',
	type: 'boolean',
	default: false,
	description:
		'Whether to keep the result out of the shared cache. Anything stored to deliver it is kept for 24 hours, then deleted. Adds 1 credit. Must be enabled for your organization.',
};

export const countryOption: INodeProperties = {
	displayName: 'Country',
	name: 'country',
	type: 'string',
	default: '',
	placeholder: 'e.g. DE',
	description: 'ISO 3166-1 alpha-2 country code to fetch from',
};

export const localeOption: INodeProperties = {
	displayName: 'Locale',
	name: 'locale',
	type: 'string',
	default: '',
	placeholder: 'e.g. en-US',
	description: 'BCP-47 locale, for example en-US: the language to ask the site for',
};
