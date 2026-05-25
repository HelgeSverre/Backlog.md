type ClassValue = string | false | null | undefined;

type Tone =
	| "neutral"
	| "brand"
	| "info"
	| "success"
	| "warning"
	| "danger"
	| "priorityHigh"
	| "priorityMedium"
	| "priorityLow"
	| "statusTodo"
	| "statusInProgress"
	| "statusDone";

export function cx(...values: ClassValue[]): string {
	return values.filter(Boolean).join(" ");
}

export const uiText = {
	title: "text-foreground",
	body: "text-foreground-muted",
	subtle: "text-foreground-subtle",
	inverse: "text-foreground-inverse",
};

export const uiStyles = {
	page: "bg-canvas text-foreground transition-colors duration-200",
	panel: "rounded-xl border border-border bg-surface shadow-sm transition-colors duration-200",
	panelMuted: "rounded-xl border border-border bg-surface-muted transition-colors duration-200",
	panelInset: "rounded-lg border border-border bg-surface-muted/80 transition-colors duration-200",
	field:
		"w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-subtle transition-colors duration-200 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-focus disabled:cursor-not-allowed disabled:opacity-60",
	searchFieldShell:
		"relative rounded-lg border border-border-strong bg-surface transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-transparent focus-within:ring-2 focus-within:ring-focus",
	searchFieldInput:
		"h-9 w-full bg-transparent py-2 text-sm text-foreground placeholder:text-foreground-subtle focus:outline-none",
	label: "text-sm font-medium text-foreground",
	helpText: "text-xs text-foreground-muted",
	primaryButton:
		"inline-flex items-center justify-center rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-foreground-inverse transition-colors duration-200 hover:bg-brand-emphasis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60",
	secondaryButton:
		"inline-flex items-center justify-center rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground-muted transition-colors duration-200 hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60",
	dangerButton:
		"inline-flex items-center justify-center rounded-lg bg-danger px-3 py-1.5 text-sm font-medium text-foreground-inverse transition-colors duration-200 hover:bg-danger-emphasis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60",
	subtleIconButton:
		"inline-flex items-center justify-center rounded-md text-foreground-subtle transition-[background-color,color,box-shadow] duration-200 hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60",
	navItem:
		"flex items-center rounded-lg px-2.5 py-1.5 text-sm font-medium transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
	navIconItem:
		"flex items-center justify-center rounded-md p-2.5 transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
	switchRow:
		"flex items-center justify-between gap-4 rounded-xl px-3 py-3 transition-[background-color,box-shadow] duration-200 hover:bg-surface-muted/70 focus-within:bg-surface-muted/70 focus-within:outline-none focus-within:ring-2 focus-within:ring-focus focus-within:ring-offset-2 focus-within:ring-offset-surface",
	switchTrack:
		"relative h-6 w-11 rounded-circle border border-border-strong bg-surface-muted transition-[background-color,border-color] duration-200 peer-checked:border-brand peer-checked:bg-brand after:absolute after:left-[1px] after:top-[1px] after:h-5 after:w-5 after:rounded-circle after:border after:border-border-strong after:bg-surface after:transition-[transform,background-color,border-color] after:duration-200 after:content-[''] peer-checked:after:translate-x-5 peer-checked:after:border-white peer-checked:after:bg-white peer-disabled:opacity-50",
	badgeBase:
		"inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium transition-colors duration-200",
	emptyState:
		"rounded-xl border border-dashed border-border-strong bg-surface-muted/80 p-6 text-center transition-colors duration-200",
	focusRing: "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
	focusRingWithOffset:
		"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
	focusWithinRing: "focus-within:border-transparent focus-within:ring-2 focus-within:ring-focus",
};

const toneStyles: Record<Tone, { soft: string; solid: string; dot: string }> = {
	neutral: {
		soft: "border-border bg-surface-muted text-foreground-muted",
		solid: "border-border bg-surface-inverse text-foreground-inverse",
		dot: "bg-surface-muted-strong",
	},
	brand: {
		soft: "border-brand-soft bg-brand-soft text-brand",
		solid: "border-brand bg-brand text-foreground-inverse",
		dot: "bg-brand",
	},
	info: {
		soft: "border-info-soft bg-info-soft text-info",
		solid: "border-info bg-info text-foreground-inverse",
		dot: "bg-info",
	},
	success: {
		soft: "border-success-soft bg-success-soft text-success",
		solid: "border-success bg-success text-foreground-inverse",
		dot: "bg-success",
	},
	warning: {
		soft: "border-warning-soft bg-warning-soft text-warning",
		solid: "border-warning bg-warning text-foreground-inverse",
		dot: "bg-warning",
	},
	danger: {
		soft: "border-danger-soft bg-danger-soft text-danger",
		solid: "border-danger bg-danger text-foreground-inverse",
		dot: "bg-danger",
	},
	priorityHigh: {
		soft: "border-priority-high-soft bg-priority-high-soft text-priority-high",
		solid: "border-priority-high bg-priority-high text-foreground-inverse",
		dot: "bg-priority-high",
	},
	priorityMedium: {
		soft: "border-priority-medium-soft bg-priority-medium-soft text-priority-medium",
		solid: "border-priority-medium bg-priority-medium text-foreground-inverse",
		dot: "bg-priority-medium",
	},
	priorityLow: {
		soft: "border-priority-low-soft bg-priority-low-soft text-priority-low",
		solid: "border-priority-low bg-priority-low text-foreground-inverse",
		dot: "bg-priority-low",
	},
	statusTodo: {
		soft: "border-status-todo-soft bg-status-todo-soft text-status-todo",
		solid: "border-status-todo bg-status-todo text-foreground-inverse",
		dot: "bg-status-todo",
	},
	statusInProgress: {
		soft: "border-status-in-progress-soft bg-status-in-progress-soft text-status-in-progress",
		solid: "border-status-in-progress bg-status-in-progress text-foreground-inverse",
		dot: "bg-status-in-progress",
	},
	statusDone: {
		soft: "border-status-done-soft bg-status-done-soft text-status-done",
		solid: "border-status-done bg-status-done text-foreground-inverse",
		dot: "bg-status-done",
	},
};

export function toneBadgeClass(tone: Tone): string {
	return cx(uiStyles.badgeBase, toneStyles[tone].soft);
}

export function toneSolidBadgeClass(tone: Tone): string {
	return cx(uiStyles.badgeBase, toneStyles[tone].solid);
}

export function toneDotClass(tone: Tone): string {
	return toneStyles[tone].dot;
}

export function priorityTone(priority?: string): Tone {
	switch ((priority ?? "").toLowerCase()) {
		case "high":
			return "priorityHigh";
		case "medium":
			return "priorityMedium";
		case "low":
			return "priorityLow";
		default:
			return "neutral";
	}
}

export function priorityBadgeClass(priority?: string): string | null {
	if (!priority) {
		return null;
	}
	return toneBadgeClass(priorityTone(priority));
}

export function priorityDotClass(priority?: string): string {
	return toneDotClass(priorityTone(priority));
}

export function statusTone(status?: string): Tone {
	const statusLower = (status ?? "").toLowerCase();
	if (statusLower.includes("done") || statusLower.includes("complete")) {
		return "statusDone";
	}
	if (statusLower.includes("progress") || statusLower.includes("doing")) {
		return "statusInProgress";
	}
	if (statusLower.includes("blocked") || statusLower.includes("stuck")) {
		return "danger";
	}
	return "statusTodo";
}

export function statusBadgeClass(status?: string): string {
	return toneBadgeClass(statusTone(status));
}

export function statusSolidBadgeClass(status?: string): string {
	return toneSolidBadgeClass(statusTone(status));
}

export function statusDotClass(status?: string): string {
	return toneDotClass(statusTone(status));
}
