/**
 * "Video" reel — vertical videos that play right on the page (Reels / Shorts style).
 * The list lives in the database (table `videos`) and is edited in Admin → Video; lib/video-data.ts reads it.
 * This file only holds the shape, so client components can import it.
 *
 * Three kinds of source:
 *  - src:      an .mp4 (uploaded in the admin, or a file in public/videos). Plays muted on the card while it is
 *              on screen; tapping opens the full player with sound.                     → best experience
 *  - youtube:  the id of a YouTube Short / video.
 *  - facebook: the full URL of a PUBLIC Facebook video or reel.
 * YouTube / Facebook cards show the poster and play in the full player.
 */
type L3 = { en: string; vi: string; ko: string };

export type Video = {
  id: string;
  src?: string;
  youtube?: string;
  facebook?: string;
  /** cover picture URL; an .mp4 without one shows its first frame */
  poster?: string;
  title: L3;
  place: L3;
  /** Tour id the "Book this" button opens; none = the tours list. */
  book?: string;
};
