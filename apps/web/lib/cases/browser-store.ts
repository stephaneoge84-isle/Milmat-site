/**
 * MILMAT OS — conservation des dossiers dans le navigateur (démonstration)
 *
 * Les dossiers restent sur l'appareil : rien n'est envoyé à MILMAT et rien
 * n'est chiffré. Données fictives uniquement. Ce fichier est le seul à
 * remplacer le jour où les dossiers seront enregistrés en base.
 */
import { useSyncExternalStore } from "react";
import { initialCases, parseCases, serializeCases, type CaseItem } from "./cases";

const STORAGE_KEY = "milmat-os.demo.cases";
const listeners = new Set<() => void>();
let current: CaseItem[] | null = null;
let saved = true;

function read(): CaseItem[] {
  if (current === null) {
    try {
      current = parseCases(window.localStorage.getItem(STORAGE_KEY)) ?? initialCases;
    } catch {
      current = initialCases;
      saved = false;
    }
  }
  return current;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  current = null;
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function updateCases(change: (cases: CaseItem[]) => CaseItem[]) {
  current = change(read());
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeCases(current));
    saved = true;
  } catch {
    saved = false;
  }
  notify();
}

export function resetCases() {
  current = initialCases;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    saved = true;
  } catch {
    saved = false;
  }
  notify();
}

export function useCases(): CaseItem[] {
  return useSyncExternalStore(subscribe, read, () => initialCases);
}

/** Faux si le navigateur refuse l'enregistrement (navigation privée, espace plein…). */
export function useCasesSaved(): boolean {
  return useSyncExternalStore(subscribe, () => saved, () => true);
}
