"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  DiscountCodeValidationError,
  createDiscountCodes,
  toCsv,
  type DiscountCode,
  type DiscountType,
} from "@/lib/promoCode";

const STORAGE_KEY = "promocode:codes";

interface FormState {
  prefix: string;
  type: DiscountType;
  value: string;
  quantity: string;
  length: string;
  expiresAt: string;
  safeCharset: boolean;
}

const initialForm: FormState = {
  prefix: "",
  type: "percentage",
  value: "20",
  quantity: "10",
  length: "8",
  expiresAt: "",
  safeCharset: true,
};

function loadStoredCodes(): DiscountCode[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DiscountCode[]) : [];
  } catch {
    return [];
  }
}

export function CodeGenerator() {
  const t = useTranslations();
  const [form, setForm] = useState<FormState>(initialForm);
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // localStorage is only readable client-side; hydrate after mount to keep
    // the server-rendered markup (empty list) and the first client render in sync.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCodes(loadStoredCodes());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(codes));
  }, [codes, hydrated]);

  useEffect(() => {
    if (!copiedCode) return;
    const timeout = window.setTimeout(() => setCopiedCode(null), 1500);
    return () => window.clearTimeout(timeout);
  }, [copiedCode]);

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }),
    []
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const generated = createDiscountCodes({
        type: form.type,
        value: Number(form.value),
        quantity: Number(form.quantity),
        length: Number(form.length),
        prefix: form.prefix || undefined,
        safeCharset: form.safeCharset,
        expiresAt: form.expiresAt
          ? new Date(form.expiresAt).toISOString()
          : null,
      });
      setCodes((prev) => [...generated, ...prev]);
    } catch (err) {
      if (err instanceof DiscountCodeValidationError) {
        setError(t(`errors.${err.reason}`));
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
    }
  }

  function handleCopy(code: string) {
    navigator.clipboard?.writeText(code).then(() => setCopiedCode(code));
  }

  function handleDelete(code: string) {
    setCodes((prev) => prev.filter((c) => c.code !== code));
  }

  function handleClearAll() {
    setCodes([]);
    setConfirmingClear(false);
  }

  function handleExportCsv() {
    const csv = toCsv(codes);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "promocode-codes.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex w-full max-w-3xl flex-col gap-8">
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:grid-cols-2"
      >
        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
          {t("form.prefix")}
          <input
            type="text"
            value={form.prefix}
            onChange={(e) =>
              setForm((f) => ({ ...f, prefix: e.target.value }))
            }
            placeholder={t("form.prefixHelp")}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
          {t("form.type")}
          <select
            value={form.type}
            onChange={(e) =>
              setForm((f) => ({ ...f, type: e.target.value as DiscountType }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            <option value="percentage">{t("form.typePercentage")}</option>
            <option value="fixed">{t("form.typeFixed")}</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
          {t("form.value")}
          <input
            type="number"
            value={form.value}
            onChange={(e) =>
              setForm((f) => ({ ...f, value: e.target.value }))
            }
            min={form.type === "percentage" ? 1 : 0.01}
            max={form.type === "percentage" ? 100 : undefined}
            step={form.type === "percentage" ? 1 : 0.01}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <span className="text-xs font-normal text-neutral-500">
            {form.type === "percentage"
              ? t("form.valuePercentageHelp")
              : t("form.valueFixedHelp")}
          </span>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
          {t("form.quantity")}
          <input
            type="number"
            value={form.quantity}
            onChange={(e) =>
              setForm((f) => ({ ...f, quantity: e.target.value }))
            }
            min={1}
            max={500}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
          {t("form.length")}
          <input
            type="number"
            value={form.length}
            onChange={(e) =>
              setForm((f) => ({ ...f, length: e.target.value }))
            }
            min={4}
            max={20}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
          {t("form.expiresAt")}
          <input
            type="date"
            value={form.expiresAt}
            onChange={(e) =>
              setForm((f) => ({ ...f, expiresAt: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <span className="text-xs font-normal text-neutral-500">
            {t("form.expiresAtHelp")}
          </span>
        </label>

        <label className="col-span-1 flex items-center gap-2 text-sm font-medium text-neutral-700 sm:col-span-2">
          <input
            type="checkbox"
            checked={form.safeCharset}
            onChange={(e) =>
              setForm((f) => ({ ...f, safeCharset: e.target.checked }))
            }
            className="h-4 w-4 rounded border-neutral-300 text-amber-600 focus:ring-amber-500"
          />
          {t("form.safeCharset")}
        </label>

        {error && (
          <p className="col-span-1 text-sm font-medium text-red-600 sm:col-span-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="col-span-1 rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-amber-700 sm:col-span-2"
        >
          {t("form.submit")}
        </button>
      </form>

      <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4">
          <span className="text-sm font-medium text-neutral-600">
            {t("list.count", { count: codes.length })}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={codes.length === 0}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("list.exportCsv")}
            </button>
            {confirmingClear ? (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-neutral-600">
                  {t("list.clearConfirm")}
                </span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-700"
                >
                  {t("list.clearAll")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                disabled={codes.length === 0}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("list.clearAll")}
              </button>
            )}
          </div>
        </div>

        {codes.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-500">
            {t("list.empty")}
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {codes.map((discountCode) => (
              <li
                key={discountCode.code}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-sm font-semibold text-neutral-900">
                    {discountCode.code}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {discountCode.type === "percentage"
                      ? `-${discountCode.value}%`
                      : `-${discountCode.value}`}
                    {" · "}
                    {t("list.expiresAt")}
                    {": "}
                    {discountCode.expiresAt
                      ? dateFormatter.format(new Date(discountCode.expiresAt))
                      : t("list.noExpiration")}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(discountCode.code)}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                  >
                    {copiedCode === discountCode.code
                      ? t("list.copied")
                      : t("list.copy")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(discountCode.code)}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    {t("list.delete")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
