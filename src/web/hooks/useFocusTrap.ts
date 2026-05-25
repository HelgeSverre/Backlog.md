"use client";

import { useEffect, useRef } from "react";

interface UseFocusTrapOptions {
	isOpen: boolean;
	initialFocus?: string | React.RefObject<HTMLElement>;
	returnFocus?: boolean;
	escapeDeactivates?: boolean;
}

/**
 * Custom hook for trapping focus within a modal/dialog element.
 * @param options.isOpen - Whether the modal is open
 * @param options.initialFocus - Selector or ref for the element to focus initially
 * @param options.returnFocus - Whether to return focus to the previously focused element when closing
 * @param options.escapeDeactivates - Whether pressing Escape should deactivate the trap
 */
export function useFocusTrap<T extends HTMLElement>({
	isOpen,
	initialFocus,
	returnFocus = true,
	escapeDeactivates = true,
}: UseFocusTrapOptions) {
	const trapRef = useRef<T>(null);
	const previouslyFocusedElement = useRef<HTMLElement | null>(null);

	useEffect(() => {
		if (!isOpen) return;

		// Store the previously focused element
		previouslyFocusedElement.current = document.activeElement as HTMLElement;

		const trapElement = trapRef.current;
		if (!trapElement) return;

		// Find all focusable elements within the trap
		const focusableElements = getFocusableElements(trapElement);

		// Find initial focus element
		let initialFocusElement: HTMLElement | null = null;
		if (initialFocus) {
			if (typeof initialFocus === "string") {
				initialFocusElement = trapElement.querySelector(initialFocus);
			} else if (initialFocus.current) {
				initialFocusElement = initialFocus.current;
			}
		}

		// If no specific initial focus, try to focus the first focusable element
		if (!initialFocusElement && focusableElements.length > 0) {
			initialFocusElement = focusableElements[0];
		}

		// Focus the initial element
		if (initialFocusElement) {
			(initialFocusElement as HTMLElement).focus();
		}

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape" && escapeDeactivates) {
				return;
			}

			if (event.key === "Tab") {
				handleTabKey(event, focusableElements);
			}
		};

		trapElement.addEventListener("keydown", handleKeyDown);

		return () => {
			trapElement.removeEventListener("keydown", handleKeyDown);

			// Return focus to the previously focused element
			if (returnFocus && previouslyFocusedElement.current) {
				setTimeout(() => {
					previouslyFocusedElement.current?.focus();
				}, 0);
			}
		};
	}, [isOpen, initialFocus, returnFocus, escapeDeactivates]);

	return trapRef;
}

/**
 * Get all focusable elements within a container
 */
function getFocusableElements(container: HTMLElement): HTMLElement[] {
	const focusableSelectors = [
		"a[href]:not([tabindex='-1'])",
		"button:not([disabled]):not([tabindex='-1'])",
		"input:not([disabled]):not([type='hidden']):not([tabindex='-1'])",
		"select:not([disabled]):not([tabindex='-1'])",
		"textarea:not([disabled]):not([tabindex='-1'])",
		"[tabindex]:not([tabindex='-1'])",
		"[contenteditable]:not([tabindex='-1'])",
		"details:not([tabindex='-1']) > summary:first-of-type",
	].join(", ");

	return Array.from(container.querySelectorAll<HTMLElement>(focusableSelectors)).filter((el) => {
		// Filter out elements that are not visible
		const style = window.getComputedStyle(el);
		return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
	});
}

/**
 * Handle tab key navigation within the focus trap
 */
function handleTabKey(event: KeyboardEvent, focusableElements: HTMLElement[]) {
	if (focusableElements.length === 0) return;

	const firstElement = focusableElements[0];
	const lastElement = focusableElements[focusableElements.length - 1];

	const activeElement = document.activeElement as HTMLElement;

	if (event.shiftKey && activeElement === firstElement) {
		// Shift+Tab on first element - loop to last
		event.preventDefault();
		lastElement.focus();
	} else if (!event.shiftKey && activeElement === lastElement) {
		// Tab on last element - loop to first
		event.preventDefault();
		firstElement.focus();
	}
}
