import type { ReactNode } from "react";
import { WhatsAppIcon } from "./icons";

export type QrCodes = { zalo: ReactNode; whatsapp: ReactNode };
type T = (en: string, vi: string, ko: string) => string;

/**
 * Zalo + WhatsApp as two cards. With a mouse, hovering (or keyboard focus) flips a card to its QR code to scan
 * with the phone; on touch screens the card is simply a link that opens the app.
 */
export function QrCards({ t, zalo, whatsapp, qr }: { t: T; zalo: string; whatsapp: string; qr?: QrCodes }) {
  const cards = [
    { key: "zalo", href: zalo, name: "Zalo", code: qr?.zalo, mark: <b className="qf-zalo">Zalo</b> },
    { key: "wa", href: whatsapp, name: "WhatsApp", code: qr?.whatsapp, mark: <span className="qf-wa"><WhatsAppIcon /></span> },
  ];
  return (
    <div className="qf">
      {cards.map((c) => (
        <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" className={`qf-card is-${c.key}${c.code ? "" : " no-qr"}`}>
          <span className="qf-inner">
            <span className="qf-front">
              {c.mark}
              <strong>{c.name}</strong>
              <small className="qf-hint-mouse">{t("Hover to scan QR", "Rê chuột để quét QR", "마우스를 올려 QR 스캔")}</small>
              <small className="qf-hint-touch">{t(`Tap to open ${c.name}`, `Chạm để mở ${c.name}`, `탭하여 ${c.name} 열기`)}</small>
            </span>
            {c.code ? (
              <span className="qf-back" aria-hidden="true">
                {c.code}
                <small>{t(`Scan with your phone camera`, `Quét bằng camera điện thoại`, `휴대폰 카메라로 스캔`)}</small>
              </span>
            ) : null}
          </span>
        </a>
      ))}
    </div>
  );
}
