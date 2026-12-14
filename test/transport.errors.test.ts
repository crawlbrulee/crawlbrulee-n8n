import { describe, expect, it } from 'vitest';
import { describeApiError } from '../nodes/Crawlbrulee/transport/errors';

const body = (name: string, message = 'msg', details?: Record<string, unknown>) => ({
	name,
	message,
	details,
});

describe('describeApiError', () => {
	it('explains a rejected key', () => {
		expect(describeApiError(401, body('invalid_credentials')).message).toBe(
			'crawlbrulee rejected the API key. Check the key on the credential.',
		);
		expect(describeApiError(403, body('access_denied')).message).toBe(
			'crawlbrulee rejected the API key. Check the key on the credential.',
		);
	});

	it('explains a zero data retention request the organization cannot make', () => {
		const r = describeApiError(
			403,
			body('zero_data_retention_not_enabled', 'zero_data_retention is not enabled'),
		);
		expect(r.message).toBe(
			'Zero data retention is not enabled for your organization. Turn the Zero Data Retention option off, or contact sales@crawlbrulee.com to have it turned on. This costs no credits.',
		);
	});

	it('explains an anti-bot block without a retry hint', () => {
		const r = describeApiError(403, body('antibot_blocked', 'Target refused'));
		expect(r.message).toBe("The site's anti-bot protection blocked this scrape. Target refused");
		expect(r.message).not.toMatch(/retry/i);
	});

	it('adds the retry hint on 429 when present', () => {
		expect(
			describeApiError(429, body('too_many_requests', 'slow down', { retry_after_ms: 1500 }))
				.message,
		).toBe('crawlbrulee rate limit reached. Retry after 1500 ms.');
		expect(describeApiError(429, body('too_many_requests', 'slow down')).message).toBe(
			'crawlbrulee rate limit reached.',
		);
	});

	it('names the usage reason', () => {
		expect(
			describeApiError(402, body('usage_allocation_error', 'x', { reason: 'credit_limit' }))
				.message,
		).toBe('Out of credits.');
		expect(
			describeApiError(429, body('usage_allocation_error', 'x', { reason: 'concurrency_limit' }))
				.message,
		).toBe(
			'Concurrency limit reached. On Scrape URL and Map Website, Priority High waits up to 30 seconds for a free slot.',
		);
		expect(
			describeApiError(500, body('usage_allocation_error', 'odd', { reason: 'internal_error' }))
				.message,
		).toBe('odd');
	});

	it('explains a full async queue, which is not a rate limit', () => {
		const r = describeApiError(
			429,
			body('queue_full', 'Too many jobs waiting.', {
				error_name: 'queue_full',
				max_waiting_jobs: 50,
			}),
		);
		expect(r.message).toBe(
			'Your account already has as many async scrapes waiting to start as it may hold (50). Nothing was created or billed. Wait for some of them to start, then try again.',
		);
		expect(r.message).not.toMatch(/rate limit|retry after/i);
		// without the number, the same text without it
		expect(describeApiError(429, body('queue_full', 'Too many jobs waiting.')).message).toBe(
			'Your account already has as many async scrapes waiting to start as it may hold. Nothing was created or billed. Wait for some of them to start, then try again.',
		);
	});

	it('reads a 429 with a name this version does not know as a rate limit', () => {
		expect(
			describeApiError(429, body('some_new_limit', 'Slow down', { retry_after_ms: 3000 })).message,
		).toBe('crawlbrulee rate limit reached. Retry after 3000 ms.');
		expect(describeApiError(429, body('some_new_limit', 'Slow down')).message).toBe(
			'crawlbrulee rate limit reached.',
		);
		// other statuses keep the api's own message
		expect(describeApiError(400, body('some_new_error', 'Bad thing')).message).toBe('Bad thing');
	});

	it('shows the text of a failed job with its failure type', () => {
		const failed = (error: unknown) =>
			describeApiError(
				400,
				body(
					'job_failed',
					'The job waited too long to start, so it was not run. Submit it again.',
					{
						error_name: 'job_failed',
						error,
					},
				),
			).message;
		expect(failed('queue_timeout')).toBe(
			'The job waited too long to start, so it was not run. Submit it again. Failure type: queue_timeout.',
		);
		expect(failed('insufficient_credits')).toMatch(/Failure type: insufficient_credits\.$/);
		expect(failed('scrape_failed')).toMatch(/Failure type: scrape_failed\.$/);
		// a type this version doesn't know counts as scrape_failed
		expect(failed('some_new_type')).toMatch(/Failure type: scrape_failed\.$/);
		// no type, or a sentence instead of one: the text alone
		expect(failed(undefined)).toBe(
			'The job waited too long to start, so it was not run. Submit it again.',
		);
		expect(failed('Something broke.')).toBe(
			'The job waited too long to start, so it was not run. Submit it again.',
		);
		expect(describeApiError(400, body('job_failed', '', { error: 'queue_timeout' })).message).toBe(
			'The async scrape failed. Failure type: queue_timeout.',
		);
	});

	it('appends the scrape_error hint', () => {
		expect(describeApiError(500, body('scrape_error', 'Fetch failed')).message).toBe(
			'Fetch failed. The Advanced proxy tier has a higher success rate; enable Require JS for JavaScript-rendered content.',
		);
	});

	it('explains an unreachable site with a retry hint', () => {
		const r = describeApiError(502, body('target_unreachable', 'Could not reach the target site.'));
		expect(r.message).toBe(
			'crawlbrulee could not reach the target site. Check the URL. If it is right, the site may be down or slow, so try again later. This costs no credits.',
		);
		expect(r.description).toContain('"target_unreachable"');
	});

	it('passes an error name it does not know through', () => {
		expect(describeApiError(418, body('some_new_error', 'New thing')).message).toBe('New thing');
	});

	it('passes other api messages through', () => {
		expect(describeApiError(400, body('invalid_url', 'Not a url')).message).toBe('Not a url');
		expect(describeApiError(422, body('page_too_large', 'Too big')).message).toBe('Too big');
	});

	it('falls back on a non-api body', () => {
		expect(describeApiError(502, '<html>bad gateway</html>').message).toBe(
			'crawlbrulee returned HTTP 502.',
		);
		expect(describeApiError(503, undefined).message).toBe('crawlbrulee returned HTTP 503.');
	});

	it('keeps the raw body in description', () => {
		const r = describeApiError(400, body('invalid_url', 'Not a url'));
		expect(r.description).toContain('"invalid_url"');
	});
});
