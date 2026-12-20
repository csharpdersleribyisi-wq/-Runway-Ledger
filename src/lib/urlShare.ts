import { ModelInputs } from '../types/model';
import { normalizeModelInputs } from './financialModel';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  let padded = str.replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4 !== 0) {
    padded += '=';
  }
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeScenarioToParam(inputs: ModelInputs): string {
  const payload = {
    v: 2,
    inputs,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeScenarioFromParam(param: string): ModelInputs | null {
  try {
    if (!param || param.length > 32768) return null;
    const bytes = base64UrlToBytes(param.trim());
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as { v?: number; inputs?: Partial<ModelInputs> } | Partial<ModelInputs>;

    const candidate =
      parsed && typeof parsed === 'object' && 'inputs' in parsed && parsed.inputs
        ? parsed.inputs
        : (parsed as Partial<ModelInputs>);

    if (
      !candidate ||
      typeof candidate.startingCash !== 'number' ||
      !Array.isArray(candidate.hires)
    ) {
      return null;
    }

    return normalizeModelInputs(candidate);
  } catch {
    return null;
  }
}

export function buildShareUrl(inputs: ModelInputs): string {
  const encoded = encodeScenarioToParam(inputs);
  const url = new URL(window.location.href);
  url.searchParams.set('s', encoded);
  return url.toString();
}

export function readScenarioFromUrl(): ModelInputs | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('s');
    if (!raw) return null;
    return decodeScenarioFromParam(raw);
  } catch {
    return null;
  }
}

export function clearScenarioParamFromUrl(): void {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('s')) {
      url.searchParams.delete('s');
      window.history.replaceState({}, '', url.toString());
    }
  } catch {
    // Ignore history API errors in restricted environments
  }
}
