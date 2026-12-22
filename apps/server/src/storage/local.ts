import { createReadStream } from "node:fs";
import { copyFile, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Storage } from "./types";

export class LocalStorage implements Storage {
  readonly kind = "local";
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  private file(key: string) {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Bad storage key");
    return full;
  }

  async put(key: string, data: Buffer) {
    await mkdir(path.dirname(this.file(key)), { recursive: true });
    await writeFile(this.file(key), data);
  }

  async putFile(key: string, localPath: string) {
    await mkdir(path.dirname(this.file(key)), { recursive: true });
    await copyFile(localPath, this.file(key));
  }

  async downloadTo(key: string, localPath: string) {
    await copyFile(this.file(key), localPath);
  }

  async list(prefix: string) {
    const dir = this.file(prefix.replace(/\/$/, "") + "/.keep").replace(/\/\.keep$/, "");
    try {
      const names = await readdir(dir);
      return names.sort().map((n) => `${prefix.replace(/\/$/, "")}/${n}`);
    } catch {
      return [];
    }
  }

  async size(key: string) {
    try {
      return (await stat(this.file(key))).size;
    } catch {
      return null;
    }
  }

  stream(key: string, range?: { start: number; end: number }) {
    return createReadStream(this.file(key), range);
  }

  async deletePrefix(prefix: string) {
    await rm(this.file(prefix.replace(/\/$/, "") + "/.keep").replace(/\/\.keep$/, ""), { recursive: true, force: true });
  }
}
