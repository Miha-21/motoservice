import {
  endSession,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  startSession,
} from './session';
import type {
  Costs,
  Motorcycle,
  MotorcycleListItem,
  NewMotorcycle,
  NewReading,
  NewService,
  NewServiceType,
  NewUser,
  NewWorkshopAccess,
  NextDue,
  Reading,
  Service,
  ServiceType,
  Tokens,
  UserProfile,
  WorkshopAccess,
  WorkshopMotorcycle,
} from './types';

const BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/$/, '');

/** `status` je 0, kadar strežnik ni dosegljiv. `messages` so za uporabnika. */
export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages.join(' '));
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Privzeto JSON. */
  responseType?: 'blob';
}

async function send<T>(
  path: string,
  { method = 'GET', body, responseType }: RequestOptions,
  token?: string,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, ['Strežnik ni dosegljiv. Poskusi znova.']);
  }

  if (response.ok && responseType === 'blob') {
    return (await response.blob()) as T;
  }

  // Posrednik pred zaledjem lahko ob napaki vrne HTML namesto JSON.
  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw new ApiError(response.status, messagesFrom(data));
  return data as T;
}

function messagesFrom(data: unknown): string[] {
  const message = (data as { message?: string | string[] } | undefined)
    ?.message;
  if (!message?.length) return ['Prišlo je do napake. Poskusi znova.'];
  return typeof message === 'string' ? [message] : message;
}

let refreshing: Promise<string> | null = null;

/** Sočasni klici si delijo eno osvežitev. */
function refreshAccessToken(): Promise<string> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function doRefresh(): Promise<string> {
  const refreshToken = getRefreshToken();
  const expired = new ApiError(401, ['Seja je potekla. Prijavi se znova.']);
  if (!refreshToken) throw expired;

  // Med čakanjem se lahko uporabnik odjavi ali prijavi z drugim računom.
  const isCurrent = () => getRefreshToken() === refreshToken;
  try {
    const { accessToken } = await send<Pick<Tokens, 'accessToken'>>(
      '/auth/refresh',
      { method: 'POST', body: { refreshToken } },
    );
    if (!isCurrent()) throw expired;
    setAccessToken(accessToken);
    return accessToken;
  } catch (error) {
    // Ob izpadu omrežja ali strežnika uporabnik ostane prijavljen.
    if (error instanceof ApiError && error.status === 401 && isCurrent()) {
      endSession();
    }
    throw error;
  }
}

/** Klic s prijavo. Potekel žeton za dostop osveži in klic enkrat ponovi. */
export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const token = getAccessToken() ?? (await refreshAccessToken());
  try {
    return await send<T>(path, options, token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    // Žeton je medtem morda že osvežil drug klic.
    const current = getAccessToken();
    const fresh =
      current && current !== token ? current : await refreshAccessToken();
    return send<T>(path, options, fresh);
  }
}

export async function login(email: string, password: string): Promise<void> {
  const tokens = await send<Tokens>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  startSession(tokens);
}

/** Ustvari račun, uporabnika pa ne prijavi. */
export const register = (user: NewUser) =>
  send<UserProfile>('/auth/register', { method: 'POST', body: user });

export const getProfile = () => request<UserProfile>('/users/me');

/** Javni ključ za obvestila, `null`, če so v zaledju izklopljena. */
export const getPushKey = () =>
  request<{ publicKey: string | null }>('/push/key');

export const savePushSubscription = (
  subscription: Pick<PushSubscriptionJSON, 'endpoint' | 'keys'>,
) =>
  request<void>('/push/subscriptions', { method: 'POST', body: subscription });

export const getMotorcycles = () =>
  request<MotorcycleListItem[]>('/motorcycles');

const motorcyclePath = (id: string) => `/motorcycles/${encodeURIComponent(id)}`;

export const getMotorcycle = (id: string) =>
  request<Motorcycle>(motorcyclePath(id));

/** Najnujnejši poseg je prvi. */
export const getSchedule = (id: string) =>
  request<NextDue[]>(`${motorcyclePath(id)}/schedule`);

/** Najnovejši servis je prvi. */
export const getServices = (id: string) =>
  request<Service[]>(`${motorcyclePath(id)}/services`);

export const createService = (id: string, service: NewService) =>
  request<Service>(`${motorcyclePath(id)}/services`, {
    method: 'POST',
    body: service,
  });

const servicePath = (id: string, serviceId: string) =>
  `${motorcyclePath(id)}/services/${encodeURIComponent(serviceId)}`;

export const updateService = (
  id: string,
  serviceId: string,
  service: NewService,
) =>
  request<Service>(servicePath(id, serviceId), {
    method: 'PUT',
    body: service,
  });

export const deleteService = (id: string, serviceId: string) =>
  request<void>(servicePath(id, serviceId), { method: 'DELETE' });

export const getServiceTypes = () =>
  request<ServiceType[]>('/catalog/service-types');

export const createServiceType = (type: NewServiceType) =>
  request<ServiceType>('/catalog/service-types', {
    method: 'POST',
    body: type,
  });

export const updateServiceType = (id: string, type: NewServiceType) =>
  request<ServiceType>(`/catalog/service-types/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: type,
  });

export const createMotorcycle = (motorcycle: NewMotorcycle) =>
  request<Motorcycle>('/motorcycles', { method: 'POST', body: motorcycle });

export const createReading = (id: string, reading: NewReading) =>
  request<unknown>(`${motorcyclePath(id)}/readings`, {
    method: 'POST',
    body: reading,
  });

export const updateMotorcycle = (id: string, motorcycle: NewMotorcycle) =>
  request<Motorcycle>(motorcyclePath(id), {
    method: 'PATCH',
    body: motorcycle,
  });

export const getAccesses = (id: string) =>
  request<WorkshopAccess[]>(`${motorcyclePath(id)}/access`);

/** Pri delavnici, ki dostop že ima, zamenja datum. */
export const grantAccess = (id: string, access: NewWorkshopAccess) =>
  request<WorkshopAccess>(`${motorcyclePath(id)}/access`, {
    method: 'POST',
    body: access,
  });

export const revokeAccess = (id: string, accessId: string) =>
  request<void>(`${motorcyclePath(id)}/access/${accessId}`, {
    method: 'DELETE',
  });

/** Motocikli, do katerih ima prijavljena delavnica dostop. */
export const getWorkshopMotorcycles = () =>
  request<WorkshopMotorcycle[]>('/workshop/motorcycles');

/** Zgodovina servisov v datoteki PDF. */
export const getHistoryPdf = (id: string) =>
  request<Blob>(`${motorcyclePath(id)}/export.pdf`, { responseType: 'blob' });

/** Najnovejši vpis je prvi. */
export const getReadings = (id: string) =>
  request<Reading[]>(`${motorcyclePath(id)}/readings`);

export const deleteReading = (id: string, readingId: string) =>
  request<void>(`${motorcyclePath(id)}/readings/${readingId}`, {
    method: 'DELETE',
  });

/** Brez leta vrne stroške za letos. */
export const getCosts = (id: string, year?: number) =>
  request<Costs>(
    `${motorcyclePath(id)}/costs${year === undefined ? '' : `?year=${year}`}`,
  );
