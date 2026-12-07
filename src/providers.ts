import type { Config } from './config.js';

export class ProviderError extends Error {
  constructor(public provider: string, public status: number, public code?: number) {
    super(`${provider} HTTP ${status}${code ? ` (${code})` : ''}`);
  }
}

export type Reply = { reply: string; handoff: boolean };
export type AiResult = { input: number; output: number; text: string };

export function providers(config: Config, request = fetch) {
  async function json(url: string, init: RequestInit, provider = 'meta') {
    const result = await request(url, { ...init, signal: AbortSignal.timeout(15000), redirect: 'error' });
    const body = await result.json().catch(() => null);
    if (!result.ok || body?.error) {
      const code = body?.error?.code;
      const throttled = provider === 'meta' && [4, 17, 32, 613].includes(code);
      throw new ProviderError(provider, throttled ? 429 : result.ok ? 502 : result.status, code);
    }
    if (!body) throw new ProviderError(provider, 502);
    return body;
  }
  const root = 'https://graph.instagram.com';
  const api = (path: string) => `${root}/${config.META_API_VERSION}/${path}`;
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
  const post = (path: string, token: string, payload: object) =>
    json(api(path), { method: 'POST', headers: { ...bearer(token), 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });

  return {
    authorization(state: string) {
      return 'https://www.instagram.com/oauth/authorize?' + new URLSearchParams({
        client_id: config.META_APP_ID, redirect_uri: config.META_REDIRECT_URI,
        response_type: 'code', state, enable_fb_login: '0', force_authentication: '1',
        scope: 'instagram_business_basic,instagram_business_manage_messages,instagram_business_manage_comments'
      });
    },
    async exchange(code: string) {
      const short = await json('https://api.instagram.com/oauth/access_token', {
        method: 'POST', body: new URLSearchParams({
          client_id: config.META_APP_ID, client_secret: config.META_APP_SECRET,
          grant_type: 'authorization_code', redirect_uri: config.META_REDIRECT_URI, code
        })
      });
      const token = await json(root + '/access_token?' + new URLSearchParams({
        grant_type: 'ig_exchange_token', client_secret: config.META_APP_SECRET, access_token: short.access_token
      }), {});
      const profile = await json(api('me?fields=user_id,username,account_type'), { headers: bearer(token.access_token) });
      if (!profile.user_id || !profile.username || !token.access_token || !Number.isFinite(token.expires_in)) {
        throw new ProviderError('meta', 502);
      }
      return { id: String(profile.user_id), username: String(profile.username), token: String(token.access_token), expiresIn: Number(token.expires_in) };
    },
    async subscribe(account: string, token: string) {
      const query = new URLSearchParams({ subscribed_fields: 'comments,messages' });
      const result = await json(api(`${encodeURIComponent(account)}/subscribed_apps?${query}`), {
        method: 'POST', headers: bearer(token)
      });
      if (result.success !== true) throw new ProviderError('meta', 502);
    },
    async refresh(token: string) {
      const result = await json(root + '/refresh_access_token?' + new URLSearchParams({
        grant_type: 'ig_refresh_token', access_token: token
      }), {});
      if (!result.access_token || !Number.isFinite(result.expires_in)) throw new ProviderError('meta', 502);
      return { token: String(result.access_token), expiresIn: Number(result.expires_in) };
    },
    async commentTimestamp(comment: string, token: string) {
      const value = await json(api(`\${encodeURIComponent(comment)}?fields=timestamp`), { headers: bearer(token) });
      return typeof value.timestamp === 'string' ? Date.parse(value.timestamp) : NaN;
    },
    publicReply(comment: string, token: string, message: string) {
      return post(`${encodeURIComponent(comment)}/replies`, token, { message });
    },
    direct(account: string, token: string, recipient: { id: string } | { comment_id: string }, message: string) {
      return post(`${encodeURIComponent(account)}/messages`, token, { recipient, message: { text: message } });
    },
    async generate(system: string, prompt: string, maxTokens: number): Promise<AiResult> {
      const result = await json('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': config.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: config.CLAUDE_MODEL, max_tokens: maxTokens, system, messages: [{ role: 'user', content: prompt }] })
      }, 'anthropic');
      const input = result.usage?.input_tokens;
      const output = result.usage?.output_tokens;
      if (!Number.isSafeInteger(input) || !Number.isSafeInteger(output) || input < 0 || output < 0) throw new ProviderError('anthropic', 502);
      return { input, output, text: (result.content ?? []).filter((item: { type: string }) => item.type === 'text').map((item: { text: string }) => item.text).join('') };
    }
  };
}

export type Providers = ReturnType<typeof providers>;
