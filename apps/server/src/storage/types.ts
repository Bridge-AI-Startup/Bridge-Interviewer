import type { Readable } from "node:stream";

/** Where recordings live: a local folder in development, S3 in production. */
export interface Storage {
  readonly kind: "local" | "s3";
  put(key: string, data: Buffer): Promise<void>;
  putFile(key: string, localPath: string): Promise<void>;
  downloadTo(key: string, localPath: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
  size(key: string): Promise<number | null>;
  /** Byte range is inclusive, like HTTP. */
  stream(key: string, range?: { start: number; end: number }): Readable;
  deletePrefix(prefix: string): Promise<void>;
  /** S3 only: a time-limited direct link. */
  presignedUrl?(key: string, seconds: number): Promise<string>;
}
