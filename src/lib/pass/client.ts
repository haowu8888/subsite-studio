import { getPassConfig, type PassConfig } from "./config";

const TIMEOUT_MS = 10_000;

export interface PassUser {
  id: number;
  email: string;
  displayName: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PassExchangeResult {
  user: PassUser;
  balance: number;
}

export interface PassWalletChangeResult {
  balance: number;
  ledgerId: number;
  duplicate: boolean;
}

export interface PassImportUserResult {
  user: PassUser;
  created: boolean;
  balance: number;
}

export interface PassRemoteErrorPayload {
  code?: string;
  message?: string;
  balance?: number;
  need?: number;
  [key: string]: unknown;
}

export class PassClientError extends Error {
  status: number;
  code: string;
  remote: PassRemoteErrorPayload;

  constructor(
    message: string,
    status: number,
    code = "PASS_ERROR",
    remote: PassRemoteErrorPayload = {}
  ) {
    super(message);
    this.name = "PassClientError";
    this.status = status;
    this.code = code;
    this.remote = remote;
  }
}

export interface PassClient {
  url: string;
  authorizeUrl: (redirectUri: string, state: string) => string;
  exchange: (code: string, redirectUri: string) => Promise<PassExchangeResult>;
  getUser: (passUserId: number) => Promise<PassExchangeResult>;
  consume: (input: {
    userId: number;
    amount: number;
    idemKey: string;
    note?: string;
  }) => Promise<PassWalletChangeResult>;
  refund: (input: {
    userId: number;
    idemKey: string;
    note?: string;
  }) => Promise<PassWalletChangeResult>;
  grant: (input: {
    userId: number;
    amount: number;
    idemKey: string;
    note?: string;
  }) => Promise<PassWalletChangeResult>;
  importUser: (input: {
    email: string;
    passwordHash: string;
    displayName?: string;
    balance?: number;
    idemKey?: string;
    createdAt?: string;
  }) => Promise<PassImportUserResult>;
}

export function createPassClient(
  config: PassConfig,
  fetchImpl: typeof fetch = fetch
): PassClient {
  const auth = `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`;

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetchImpl(`${config.url}${path}`, {
        method,
        headers: {
          authorization: auth,
          "content-type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "网络请求失败";
      throw new PassClientError(
        `连不上 Haowu 通行证，请稍后再试（${msg}）`,
        502,
        "PASS_UNAVAILABLE"
      );
    }

    const data = (await response.json().catch(() => ({}))) as {
      error?: PassRemoteErrorPayload;
    } & T;

    if (!response.ok) {
      const remote = data.error || {};
      const httpStatus = response.status >= 500 ? 502 : response.status;
      throw new PassClientError(
        remote.message || `通行证返回 HTTP ${response.status}`,
        httpStatus,
        remote.code || "PASS_ERROR",
        remote
      );
    }

    return data;
  }

  return {
    url: config.url,
    authorizeUrl(redirectUri: string, state: string) {
      const query = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        state,
      });
      return `${config.url}/oauth/authorize?${query.toString()}`;
    },
    exchange: (code, redirectUri) =>
      call<PassExchangeResult>("POST", "/oauth/token", {
        code,
        redirect_uri: redirectUri,
      }),
    getUser: (passUserId) =>
      call<PassExchangeResult>("GET", `/api/apps/v1/users/${passUserId}`),
    consume: (input) =>
      call<PassWalletChangeResult>("POST", "/api/apps/v1/wallet/consume", input),
    refund: (input) =>
      call<PassWalletChangeResult>("POST", "/api/apps/v1/wallet/refund", input),
    grant: (input) =>
      call<PassWalletChangeResult>("POST", "/api/apps/v1/wallet/grant", input),
    importUser: (input) =>
      call<PassImportUserResult>("POST", "/api/apps/v1/users/import", input),
  };
}

export function getPassClient(fetchImpl?: typeof fetch): PassClient | null {
  const cfg = getPassConfig();
  return cfg ? createPassClient(cfg, fetchImpl) : null;
}
