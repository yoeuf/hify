import React, { useState, useEffect } from "react";

interface DateInputProps {
  value: string; // YYYY-MM-DD or ""
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
}

function isoToDigits(iso: string): string {
  if (!iso || iso.length < 10) return "";
  return iso.slice(8, 10) + iso.slice(5, 7) + iso.slice(0, 4);
}

function digitsToDisplay(digits: string): string {
  if (!digits.length) return "";
  const d = digits.slice(0, 2);
  const m = digits.slice(2, 4);
  const y = digits.slice(4, 8);
  if (digits.length <= 2) return d;
  if (digits.length <= 4) return `${d}/${m}`;
  return `${d}/${m}/${y}`;
}

function digitsToIso(digits: string): string {
  if (digits.length < 8) return "";
  return `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;
}

export const DateInput: React.FC<DateInputProps> = ({
  value,
  onChange,
  className,
  placeholder = "JJ/MM/AAAA",
  autoFocus,
}) => {
  const [raw, setRaw] = useState(() => isoToDigits(value));

  useEffect(() => {
    const digits = isoToDigits(value);
    if (digits !== raw) setRaw(digits);
  }, [value]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = raw.slice(0, -1);
      setRaw(next);
      if (!next) onChange("");
      return;
    }
    if (e.key === "Delete") {
      e.preventDefault();
      setRaw("");
      onChange("");
      return;
    }
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
      return;
    }
    if (raw.length >= 8) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    const next = raw + e.key;
    setRaw(next);
    const iso = digitsToIso(next);
    if (iso) onChange(iso);
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const text = e.clipboardData.getData("text").trim();
    const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      const digits = isoMatch[3] + isoMatch[2] + isoMatch[1];
      setRaw(digits);
      onChange(text);
      return;
    }
    const digits = text.replace(/\D/g, "").slice(0, 8);
    setRaw(digits);
    if (!digits) { onChange(""); return; }
    const iso = digitsToIso(digits);
    if (iso) onChange(iso);
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      autoFocus={autoFocus}
      value={digitsToDisplay(raw)}
      onChange={() => {}}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      placeholder={placeholder}
      className={`
        w-full h-[var(--h-unit)] px-5
        bg-[var(--bg-sidebar)] border rounded-[var(--radius-md)]
        text-[14px] font-bold text-[var(--text-main)]
        placeholder:text-[var(--text-muted2)] placeholder:font-normal
        focus:bg-[var(--bg-card)] focus:border-[var(--accent-crimson)] focus:ring-4 focus:ring-[var(--primary-soft)]
        border-[var(--border)] outline-none transition-all
        ${className ?? ""}
      `}
    />
  );
};
