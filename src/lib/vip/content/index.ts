import "server-only";
import { getVipConfig } from "../config";
import { mockProvider } from "./mock";
import { githubProvider, gitlabProvider } from "./remote";
import type { ContentProvider } from "./types";

export function getContentProvider(): ContentProvider {
  const cfg = getVipConfig();
  const env = process.env;
  switch (cfg.contentSource) {
    case "github":
      return githubProvider(env.VIP_CONTENT_REPO!, env.VIP_CONTENT_TOKEN!, env.VIP_CONTENT_REF || "main");
    case "gitlab":
      return gitlabProvider(env.VIP_CONTENT_REPO!, env.VIP_CONTENT_TOKEN!, env.VIP_CONTENT_REF || "main", env.VIP_CONTENT_GITLAB_URL || undefined);
    default:
      return mockProvider;
  }
}

export type { ContentProvider, VipPost, VipPostMeta } from "./types";
