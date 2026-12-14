import { asset } from "@/lib/paths";

/** Логотип сайта cashsoft.ru (знак + надпись), 538×132 px — для чёткости на экранах с высокой плотностью. */
export function Logo() {
  return <img className="brand-logo" src={asset("logo-cashsoft.webp")} alt="cashsoft.ru" width={538} height={132} decoding="async" />;
}

/** Логотип из админки (если загружен) или стандартный. */
export function SiteLogo({ src }: { src: string }) {
  if (!src) return <Logo />;
  return <img className="brand-logo" src={src} alt="cashsoft.ru" width={538} height={132} />;
}
