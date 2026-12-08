// Preview mode: an admin sees the public site rendered from draft content.
// The flag lives in sessionStorage, so it only affects the tab it was turned
// on in and ends when that tab closes.
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "iskolar:cms-preview";
const listeners = new Set<() => void>();

export function isPreviewMode(): boolean {
	try {
		return sessionStorage.getItem(STORAGE_KEY) === "1";
	} catch {
		return false;
	}
}

export function setPreviewMode(on: boolean): void {
	try {
		if (on) sessionStorage.setItem(STORAGE_KEY, "1");
		else sessionStorage.removeItem(STORAGE_KEY);
	} catch {
		// Storage blocked: preview simply stays off.
	}
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function usePreviewMode(): boolean {
	return useSyncExternalStore(subscribe, isPreviewMode, () => false);
}

/** Only paths on this site, so the preview link cannot send anyone elsewhere. */
export function safePreviewPath(path: string | undefined): string {
	if (!path || !path.startsWith("/") || path.startsWith("//")) return "/";
	return path;
}
