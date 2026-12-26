import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { POSTS_TAG } from "@/lib/posts";
import type { Hooks } from "./http";
import { deliver } from "./webhooks";

/** After an article went public or was taken down: this site's own blog refreshes at once; other websites get a webhook. */
export const hooks: Hooks = {
  changed(site, delivery) {
    if (site.isHome) revalidateTag(POSTS_TAG, { expire: 0 });
    if (delivery) after(() => deliver(delivery));
  },
};
