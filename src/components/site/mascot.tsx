import Image from "next/image";

const SRC = "/images/greeter.webp";

/**
 * The site's greeter: the waving driver-guide character (public/images/greeter.webp, cleaned cut-out of
 * travel-concierge.png). It stands still (owner's request). `head` shows a round face crop for small chat avatars.
 */
export function Mascot({ head = false, className = "", sizes = "320px" }: { head?: boolean; className?: string; sizes?: string }) {
  return (
    <span className={`msc${head ? " is-head" : ""} ${className}`} aria-hidden="true">
      <Image src={SRC} alt="" fill sizes={head ? "96px" : sizes} />
    </span>
  );
}
