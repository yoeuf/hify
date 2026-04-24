import { useEffect, useState } from "react";

const KEY = "hify.customDepartments";
const EVENT = "hify:departments-changed";

export type CustomDept = { id: string; name: string };

export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || `dept-${Date.now().toString(36)}`
  );
}

export function readDepartments(): CustomDept[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CustomDept[]) : [];
  } catch {
    return [];
  }
}

function writeDepartments(next: CustomDept[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* quota / privacy errors */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function addDepartment(name: string): CustomDept | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const id = slugify(trimmed);
  const cur = readDepartments();
  const existing = cur.find((d) => d.id === id);
  if (existing) return existing;
  const dept = { id, name: trimmed };
  writeDepartments([...cur, dept]);
  return dept;
}

export function updateDepartment(id: string, name: string): CustomDept | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const cur = readDepartments();
  const next = cur.map(d => d.id === id ? { ...d, name: trimmed } : d);
  writeDepartments(next);
  return next.find(d => d.id === id) || null;
}

export function deleteDepartment(id: string) {
  const cur = readDepartments();
  const next = cur.filter(d => d.id !== id);
  writeDepartments(next);
}

export function useCustomDepartments(): CustomDept[] {
  const [val, setVal] = useState<CustomDept[]>(() => readDepartments());
  useEffect(() => {
    const sync = () => setVal(readDepartments());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return val;
}
