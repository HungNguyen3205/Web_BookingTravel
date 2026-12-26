import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { looksLikeMarkdown, markdownToBlocks } from "@/lib/blog/markdown";
import { isPhoto } from "../client";
import { stepOffBlock, toNodes } from "./commands";
import { cleanPaste, type PastedPhoto } from "./paste";

/** Pasting: pictures go where the cursor is, documents keep their structure, Markdown from AI tools becomes real headings and lists. */
export function pasteExtension(place: (pos: number, files: File[]) => void, upload: (photos: PastedPhoto[]) => void) {
  let embedded: PastedPhoto[] = [];
  return Extension.create({
    name: "dbsPaste",
    addProseMirrorPlugins: () => [
      new Plugin({
        props: {
          transformPastedHTML: (html) => {
            const clean = cleanPaste(html);
            embedded = clean.photos;
            return clean.html;
          },
          handleDOMEvents: {
            paste: () => {
              embedded = [];
              // photos embedded in the pasted document start uploading once their places are in
              setTimeout(() => {
                if (embedded.length) upload(embedded);
                embedded = [];
              });
              return false;
            },
          },
          handlePaste: (view, event) => {
            const data = event.clipboardData;
            const files = [...(data?.files ?? [])].filter(isPhoto);
            const html = data?.getData("text/html") ?? "";
            // a copied picture often comes with an <img> tag and no words: use the real file
            if (files.length && !new DOMParser().parseFromString(html, "text/html").body.textContent?.trim()) {
              embedded = [];
              place(view.state.selection.to, files);
              return true;
            }
            const text = data?.getData("text/plain") ?? "";
            stepOffBlock(view);
            if (html || !looksLikeMarkdown(text)) return false;
            const { tr, schema } = view.state;
            view.dispatch(tr.replaceSelection(schema.topNodeType.create(null, toNodes(schema, markdownToBlocks(text))).slice(0)).scrollIntoView());
            return true;
          },
        },
      }),
    ],
  });
}
