"use client";

import { useLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { usePathname, useRouter } from "@/i18n/navigation";

const LABELS: Record<string, string> = {
  fr: "FR",
  en: "EN",
};

export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex gap-1 rounded-full border border-neutral-300 p-1 text-xs font-medium">
      {routing.locales.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => router.replace(pathname, { locale: loc })}
          aria-current={loc === locale}
          className={`rounded-full px-2.5 py-1 transition-colors ${
            loc === locale
              ? "bg-amber-600 text-white"
              : "text-neutral-600 hover:bg-neutral-100"
          }`}
        >
          {LABELS[loc]}
        </button>
      ))}
    </div>
  );
}
