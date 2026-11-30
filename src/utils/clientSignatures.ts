import { SavedClientSignature } from '../types/rental';

const STORAGE_KEY = 'atelier_pavilion_client_e_signatures';

function readAll(): Record<string, SavedClientSignature> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, SavedClientSignature>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(signatures: Record<string, SavedClientSignature>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(signatures));
  } catch {
    // Storage may be unavailable or full. The signature still works for this session.
  }
}

function hashSignatureKey(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function getClientSignatureKey(clientName: string, clientEmail = ''): string {
  const email = clientEmail.trim().toLowerCase();
  if (email) return `email:${hashSignatureKey(email)}`;
  const name = clientName.trim().toLowerCase().replace(/\s+/g, ' ');
  return name ? `name:${hashSignatureKey(name)}` : '';
}

export function loadClientSignature(
  clientName: string,
  clientEmail = ''
): SavedClientSignature | null {
  const key = getClientSignatureKey(clientName, clientEmail);
  if (!key) return null;
  const signature = readAll()[key];
  return signature?.imageDataUrl ? signature : null;
}

export function saveClientSignature(
  clientName: string,
  clientEmail: string,
  imageDataUrl: string
): SavedClientSignature | null {
  const clientKey = getClientSignatureKey(clientName, clientEmail);
  if (!clientKey || !imageDataUrl.startsWith('data:image/')) return null;

  const signature: SavedClientSignature = {
    clientKey,
    clientName: clientName.trim(),
    imageDataUrl,
    savedAt: new Date().toISOString(),
  };
  writeAll({ ...readAll(), [clientKey]: signature });
  return signature;
}

export function removeClientSignature(clientName: string, clientEmail = ''): void {
  const key = getClientSignatureKey(clientName, clientEmail);
  if (!key) return;
  const next = readAll();
  delete next[key];
  writeAll(next);
}
