import type { AuthService } from './authService';
import { parseJson, statusError, type HttpRequest, type HttpTransport } from './http';

export type Primitive = string | number | boolean;
export type Fields = Record<string, Primitive>;

type ApiValue = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean };

export interface ApiDocument {
  name: string;
  fields?: Record<string, ApiValue>;
}

export function encodeFields(data: Fields): Record<string, ApiValue> {
  const fields: Record<string, ApiValue> = {};
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (typeof value === 'string') fields[key] = { stringValue: value };
    else if (typeof value === 'boolean') fields[key] = { booleanValue: value };
    else fields[key] = Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  });
  return fields;
}

export function decodeDocument(document: ApiDocument): { id: string; data: Fields } {
  const data: Fields = {};
  const fields = document.fields ?? {};
  Object.keys(fields).forEach((key) => {
    const v = fields[key];
    if (v.stringValue !== undefined) data[key] = v.stringValue;
    else if (v.booleanValue !== undefined) data[key] = v.booleanValue;
    else if (v.integerValue !== undefined) data[key] = Number(v.integerValue);
    else if (v.doubleValue !== undefined) data[key] = v.doubleValue;
  });
  return { id: document.name.slice(document.name.lastIndexOf('/') + 1), data };
}

/** Cloud Firestore por REST con el token del usuario: se aplican las reglas. */
export class Firestore {
  private readonly root: string;

  constructor(projectId: string, private readonly auth: AuthService, private readonly transport: HttpTransport) {
    this.root = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
  }

  list(collection: string): Promise<Array<{ id: string; data: Fields }>> {
    return this.request<{ documents?: ApiDocument[] }>('GET', `${collection}?pageSize=20`).then((r) =>
      (r.documents ?? []).map(decodeDocument),
    );
  }

  /** Crea o actualiza solo los campos indicados. */
  set(path: string, data: Fields): Promise<void> {
    const mask = Object.keys(data)
      .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
      .join('&');
    return this.request('PATCH', `${path}?${mask}`, { fields: encodeFields(data) }).then(() => undefined);
  }

  delete(path: string): Promise<void> {
    return this.request('DELETE', path).then(() => undefined);
  }

  private request<T>(method: HttpRequest['method'], path: string, body?: unknown, retried = false): Promise<T> {
    return this.auth.getIdToken(retried).then((token) => {
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      return this.transport({
        method,
        url: `${this.root}/${path}`,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }).then((response) => {
        if (response.status === 200) return parseJson<T>(response.body);
        if (response.status === 401 && !retried) return this.request<T>(method, path, body, true);
        throw statusError(response.status);
      });
    });
  }
}
