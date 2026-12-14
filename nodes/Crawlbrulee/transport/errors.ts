import type { INode, JsonObject } from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

const KEY_REJECTED = 'crawlbrulee rejected the API key. Check the key on the credential.';
const UNREACHABLE =
	'crawlbrulee could not reach the target site. Check the URL. If it is right, the site may be down or slow, so try again later. This costs no credits.';
const ZDR_NOT_ENABLED =
	'Zero data retention is not enabled for your organization. Turn the Zero Data Retention option off, or contact sales@crawlbrulee.com to have it turned on. This costs no credits.';
// this function doesn't know which operation called it, so the hint names the two
// operations that take Priority
const CONCURRENCY_LIMIT =
	'Concurrency limit reached. On Scrape URL and Map Website, Priority High waits up to 30 seconds for a free slot.';
// a full queue is not a rate limit: retrying at once won't help
const QUEUE_FULL_AFTER =
	'Nothing was created or billed. Wait for some of them to start, then try again.';
const SCRAPE_HINT =
	'The Advanced proxy tier has a higher success rate; enable Require JS for JavaScript-rendered content.';

/** The failure types of an async job. The api may add more later. */
export type JobFailureType = 'queue_timeout' | 'insufficient_credits' | 'scrape_failed';
const JOB_FAILURE_TYPES: readonly string[] = [
	'queue_timeout',
	'insufficient_credits',
	'scrape_failed',
];

/**
 * The failure type in `details.error` of a `job_failed` error. A type this version doesn't
 * know counts as `scrape_failed`. Anything that is not a type at all, like a sentence, gives
 * undefined, so the message shows no type.
 */
export function jobFailureType(value: unknown): JobFailureType | undefined {
	if (typeof value !== 'string' || !/^[a-z][a-z0-9_]*$/.test(value)) {
		return undefined;
	}
	if (JOB_FAILURE_TYPES.includes(value)) {
		return value as JobFailureType;
	}
	return 'scrape_failed';
}

/** The message for a full async queue, with the most waiting jobs when the api sent it. */
function queueFullMessage(details: Record<string, unknown>): string {
	const most = details.max_waiting_jobs;
	if (typeof most === 'number') {
		return `Your account already has as many async scrapes waiting to start as it may hold (${most}). ${QUEUE_FULL_AFTER}`;
	}
	return `Your account already has as many async scrapes waiting to start as it may hold. ${QUEUE_FULL_AFTER}`;
}

/** The rate limit message, with the wait when the api sent one. */
function rateLimitMessage(details: Record<string, unknown>): string {
	if (typeof details.retry_after_ms === 'number') {
		return `crawlbrulee rate limit reached. Retry after ${details.retry_after_ms} ms.`;
	}
	return 'crawlbrulee rate limit reached.';
}

/** The api text of a failed job, with its failure type when the api sent one. */
function jobFailedMessage(text: string, details: Record<string, unknown>): string {
	const sentence = text.replace(/[.\s]*$/, '') || 'The async scrape failed';
	const type = jobFailureType(details.error);
	if (type === undefined) {
		return `${sentence}.`;
	}
	return `${sentence}. Failure type: ${type}.`;
}

/**
 * The api error body. Kept local and loose on purpose: `name` is any string, so an error
 * name the api adds later still reads as an api error instead of a bare HTTP status.
 */
interface ApiErrorBody {
	name: string;
	message: string;
	details?: unknown;
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
	return (
		typeof body === 'object' &&
		body !== null &&
		typeof (body as { name?: unknown }).name === 'string' &&
		typeof (body as { message?: unknown }).message === 'string'
	);
}

/** Turn an api error response into the message the user sees. Pure; no n8n types. */
export function describeApiError(
	status: number,
	body: unknown,
): { message: string; description: string } {
	const description = typeof body === 'string' ? body : JSON.stringify(body ?? null);
	if (!isApiErrorBody(body)) {
		return { message: `crawlbrulee returned HTTP ${status}.`, description };
	}
	const details = (body.details ?? {}) as Record<string, unknown>;
	switch (body.name) {
		case 'invalid_credentials':
		case 'access_denied':
			return { message: KEY_REJECTED, description };
		case 'antibot_blocked':
			return {
				message: `The site's anti-bot protection blocked this scrape. ${body.message}`.trim(),
				description,
			};
		case 'too_many_requests':
			return { message: rateLimitMessage(details), description };
		case 'usage_allocation_error':
			if (details.reason === 'credit_limit') return { message: 'Out of credits.', description };
			if (details.reason === 'concurrency_limit')
				return { message: CONCURRENCY_LIMIT, description };
			return { message: body.message, description };
		case 'queue_full':
			return { message: queueFullMessage(details), description };
		case 'job_failed':
			return { message: jobFailedMessage(body.message, details), description };
		case 'target_unreachable':
			return { message: UNREACHABLE, description };
		case 'zero_data_retention_not_enabled':
			return { message: ZDR_NOT_ENABLED, description };
		case 'scrape_error':
			return { message: `${body.message.replace(/[.\s]*$/, '')}. ${SCRAPE_HINT}`, description };
		default:
			// a 429 the api names in a way this version doesn't know is still a rate limit
			if (status === 429) {
				return { message: rateLimitMessage(details), description };
			}
			return { message: body.message || `crawlbrulee returned HTTP ${status}.`, description };
	}
}

/** Build the NodeApiError n8n shows for a non-2xx api response. */
export function toNodeApiError(
	node: INode,
	status: number,
	body: unknown,
	itemIndex?: number,
): NodeApiError {
	const { message, description } = describeApiError(status, body);
	const errorResponse: JsonObject = isApiErrorBody(body)
		? (body as unknown as JsonObject)
		: { status, body: typeof body === 'string' ? body : JSON.stringify(body ?? null) };
	return new NodeApiError(node, errorResponse, {
		message,
		description,
		httpCode: String(status),
		itemIndex,
	});
}
