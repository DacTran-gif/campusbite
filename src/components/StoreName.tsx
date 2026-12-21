import type { Store } from "../stores.ts";

/** The store's Chinese sign name and its English line; both are shown in either language. */
export default function StoreName({ store }: { store: Store }) {
  return (
    <span className="store-name">
      <span className="store-zh" lang="zh-Hant-TW">{store.nameZh}</span>
      <span className="store-en" lang="en">{store.nameEn}</span>
    </span>
  );
}
