import sharp from "sharp";
export const png = (color: string, width = 40, height = 30) => sharp({ create: { width, height, channels: 3, background: color } }).png().toBuffer();
