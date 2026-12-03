import { DEFAULT_AI_REWRITE_MODEL, parseSuggestions, redact, requestSuggestions } from '@/services/aiRewrite';
import { logger } from '@/logger';

jest.mock('@/logger');

const INPUT = { description: 'Built APIs', position: 'Dev', context: { label: 'company' as const, value: 'Acme' } };
const reply = (text: string, extra: Record<string, unknown> = {}) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }], ...extra });
const mockFetch = (status: number, body: unknown) =>
  jest.spyOn(global, 'fetch').mockResolvedValue({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) } as Response);

describe('redact', () => {
  it('replaces emails, URLs and 9+ digit phone numbers, keeps dates and short metrics', () => {
    expect(redact('Mail a@b.com, call +84 912 345 678 or (028) 3822-1234, see https://x.io and www.y.com')).toBe(
      'Mail [redacted], call [redacted] or [redacted], see [redacted] and [redacted]',
    );
    expect(redact('2019 - 2021: cut costs 30% for 120 000 users')).toBe('2019 - 2021: cut costs 30% for 120 000 users');
  });
});

describe('parseSuggestions', () => {
  it('reads the JSON array of strings out of the text blocks', () => {
    expect(parseSuggestions(reply('Here:\n["  A ", "B", 3, ""]'))).toEqual(['A', 'B']);
  });

  it('skips brackets in the prose around the array', () => {
    expect(parseSuggestions(reply('I kept the [redacted] placeholders:\n["Led [redacted] launch"]'))).toEqual(['Led [redacted] launch']);
  });

  it.each([
    ['refusal', reply('["A"]', { stop_reason: 'refusal' })],
    ['no array', reply('no json here')],
    ['broken JSON', reply('[unclosed "a"]')],
    ['no content', {}],
    ['not an object', 'x'],
  ])('returns null for %s', (_label, body) => {
    expect(parseSuggestions(body)).toBeNull();
  });
});

describe('requestSuggestions', () => {
  beforeEach(() => {
    process.env['AI_REWRITE_API_KEY'] = 'sk-test-secret';
    delete process.env['AI_REWRITE_MODEL'];
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env['AI_REWRITE_API_KEY'];
  });

  it('posts the fields, rubric and default model to the Messages API and returns the suggestions', async () => {
    const fetchMock = mockFetch(200, reply('["A", "B"]'));

    await expect(requestSuggestions(INPUT, 'en')).resolves.toEqual(['A', 'B']);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    const headers = (init?.headers ?? {}) as Record<string, string>;
    expect(headers['x-api-key']).toBe('sk-test-secret');
    expect(headers['anthropic-version']).toBe('2026-10-21');
    const body = JSON.parse(init?.body as string) as { model: string; system: string; messages: Array<{ content: string }> };
    expect(body.model).toBe(DEFAULT_AI_REWRITE_MODEL);
    expect(body.system).toContain('action verb');
    expect(body.messages[0]?.content).toContain('"company":"Acme"');
    expect(body.messages[0]?.content).toContain('English');
  });

  it('uses AI_REWRITE_MODEL when set', async () => {
    process.env['AI_REWRITE_MODEL'] = 'claude-haiku-5-5';
    const fetchMock = mockFetch(200, reply('["A"]'));

    await requestSuggestions(INPUT, 'vi');

    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string).model).toBe('claude-haiku-5-5');
  });

  it.each([
    ['a non-2xx answer', () => mockFetch(500, {})],
    ['a refusal', () => mockFetch(200, reply('["A"]', { stop_reason: 'refusal' }))],
    ['an unparseable reply', () => mockFetch(200, reply('sorry'))],
    ['an empty array', () => mockFetch(200, reply('[]'))],
    ['a network error', () => jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('fetch failed'))],
  ])('throws 503 SERVICE_UNAVAILABLE on %s, logging neither key nor text', async (_label, arrange) => {
    arrange();

    await expect(requestSuggestions(INPUT, 'en')).rejects.toMatchObject({ statusCode: 503, errorCode: 'SERVICE_UNAVAILABLE' });

    const logged = JSON.stringify((logger.warn as jest.Mock).mock.calls);
    expect(logged).not.toContain('sk-test-secret');
    expect(logged).not.toContain('Built APIs');
  });
});
