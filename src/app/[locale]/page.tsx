import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { CodeGenerator } from "@/components/CodeGenerator";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";

export default async function Home(props: PageProps<"/[locale]">) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("header");
  const footerT = await getTranslations("footer");

  return (
    <div className="flex flex-1 flex-col items-center bg-neutral-50">
      <header className="flex w-full max-w-5xl items-center justify-between px-4 pt-10 pb-6 sm:px-6 lg:px-0">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-xl"
            aria-hidden
          >
            🎟️
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              {t("title")}
            </h1>
            <p className="text-sm text-neutral-600">{t("subtitle")}</p>
          </div>
        </div>
        <LocaleSwitcher />
      </header>

      <main className="w-full max-w-5xl flex-1 px-4 pb-16 sm:px-6 lg:px-0">
        <CodeGenerator />
      </main>

      <footer className="w-full max-w-5xl px-4 pb-8 text-xs text-neutral-400 sm:px-6 lg:px-0">
        <p>{footerT("note")}</p>
        <p className="mt-1">
          © {new Date().getFullYear()}{" "}
          <a href="https://riadh-mnasri.pro" className="hover:underline">
            Riadh MNASRI
          </a>
        </p>
      </footer>
    </div>
  );
}
