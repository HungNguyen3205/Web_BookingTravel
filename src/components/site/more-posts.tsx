"use client";
import { useState, type ReactNode } from "react";

/** The home page lists every post: the first ones at once, the rest (already on the page) after a tap. */
export function MorePosts({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="gb-grid gb-more" hidden={!open}>
        {children}
      </div>
      {!open && (
        <p className="gb-more-btn">
          <button type="button" className="gd-btn" onClick={() => setOpen(true)}>
            {label}
          </button>
        </p>
      )}
    </>
  );
}
