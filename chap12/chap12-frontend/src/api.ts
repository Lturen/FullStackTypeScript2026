export interface Post {
  id: number;
  title: string;
  content: string | null;
  published: boolean;
  authorId: number;
  author: { id: number; username: string };
  createdAt: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
}

// Access token pidetään vain muistissa (ei localStorageen, XSS-riski).
// Refresh token on httpOnly-evästeessä, jota JavaScript ei näe.
let accessToken: string | null = null;
let pendingRefresh: Promise<boolean> | null = null;

const send = (path: string, method: string, body?: unknown) => {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};

const toError = async (res: Response) => {
  const data = await res.json().catch(() => null);
  const details: { field: string; message: string }[] = data?.details ?? [];
  const message = details.length
    ? details.map((d) => `${d.field}: ${d.message}`).join(", ")
    : (data?.error ?? `Pyyntö epäonnistui (${res.status})`);
  return new Error(message);
};

const requestNewToken = async () => {
  const res = await fetch("/api/v1/auth/refresh", { method: "POST" });
  accessToken = res.ok ? (await res.json()).accessToken : null;
  return res.ok;
};

// Refresh token vaihtuu joka käytöllä, ja saman tokenin uudelleenkäyttö
// kirjaa käyttäjän ulos. Siksi vain yksi uusiminen kerrallaan:
// pendingRefresh hoitaa tämän välilehden, navigator.locks muut välilehdet.
export const refresh = (): Promise<boolean> => {
  pendingRefresh ??= navigator.locks
    .request("refresh-token", requestNewToken)
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
};

// Jos access token on vanhentunut (401), uusitaan se ja yritetään kerran lisää
export const api = async <T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> => {
  let res = await send(path, method, body);
  if (res.status === 401 && accessToken && (await refresh())) {
    res = await send(path, method, body);
  }
  if (!res.ok) throw await toError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
};

// Hakee kirjautuneen käyttäjän tiedot tokenin sub-kentän perusteella
export const fetchCurrentUser = () => {
  const payload = accessToken!.split(".")[1];
  const { sub } = JSON.parse(
    atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
  );
  return api<User>(`/users/${sub}`);
};

export const login = async (email: string, password: string) => {
  accessToken = null;
  const data = await api<{ accessToken: string }>("/auth/login", "POST", {
    email,
    password,
  });
  accessToken = data.accessToken;
  return fetchCurrentUser();
};

export const register = (username: string, email: string, password: string) =>
  api("/auth/register", "POST", { username, email, password });

export const logout = async () => {
  await api("/auth/logout", "POST");
  accessToken = null;
};
