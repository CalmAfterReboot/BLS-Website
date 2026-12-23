// Shared types for members content stores. No imports, so tests can load it directly.

export interface FileEntry {
  path: string;
}

export interface FileBody {
  path: string;
  content: string;
  /** Version marker. A write must send the sha it started from, so a newer change is never overwritten. */
  sha: string;
}

export class ConflictError extends Error {}
export class NotSignedInError extends Error {}

export interface ContentStore {
  readonly kind: "github" | "sample";
  list(): Promise<FileEntry[]>;
  read(path: string): Promise<FileBody | null>;
  /** The bytes of a picture, or null. The caller checks the path first. */
  readBytes(path: string): Promise<Uint8Array | null>;
  /** sha null creates a new file and fails if one already exists. */
  write(path: string, content: string, sha: string | null, message: string): Promise<{ sha: string }>;
  remove(path: string, sha: string, message: string): Promise<void>;
}
