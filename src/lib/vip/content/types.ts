// A members-only post. The body is Markdown, rendered on the server.
export interface VipPostMeta {
  slug: string;
  title: string;
  summary: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** One of the site's layers: Network, Identity & devices, Cloud, Platform. */
  layer: string;
}

export interface VipPost extends VipPostMeta {
  body: string;
}

/**
 * Where members-only content comes from. Implementations run on the server
 * only, at request time, so nothing they return is baked into the build.
 */
export interface ContentProvider {
  readonly name: string;
  listPosts(): Promise<VipPostMeta[]>;
  getPost(slug: string): Promise<VipPost | null>;
}

// Slugs become part of an upstream API path, so keep them to a tight charset.
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
