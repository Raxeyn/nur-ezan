export const files = new Map<string, string>();
const join = (parts: unknown[]) => parts.map((p) => (typeof p === 'string' ? p : (p as { uri: string }).uri)).join('/');
export const Paths = { document: 'doc', cache: 'cache' };
export class Directory {
  uri: string;
  exists = true;
  constructor(...parts: unknown[]) {
    this.uri = join(parts);
  }
  create() {}
}
export class File {
  uri: string;
  constructor(...parts: unknown[]) {
    this.uri = join(parts);
  }
  get exists() {
    return files.has(this.uri);
  }
  create() {
    files.set(this.uri, '');
  }
  write(v: string) {
    files.set(this.uri, v);
  }
  text = async () => files.get(this.uri) ?? '';
}
