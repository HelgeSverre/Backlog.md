import React from "react";
import { cx, uiStyles } from "../lib/ui-styles";
import ThemeToggle from "./ThemeToggle";

interface NavigationProps {
	projectName: string;
}

const Navigation: React.FC<NavigationProps> = ({ projectName }) => {
	return (
		<nav className="h-16 border-b border-border bg-surface/95 px-6 backdrop-blur transition-colors duration-200">
			<div className="flex h-full items-center justify-between">
				<div className="flex min-w-0 items-center gap-2.5">
					<h1 className="truncate text-lg font-semibold text-foreground">
						{projectName || "Loading..."}
					</h1>
					<span className="whitespace-nowrap text-xs text-foreground-subtle">powered by</span>
					<a
						href="https://backlog.md"
						target="_blank"
						rel="noopener noreferrer"
						className={cx(
							"whitespace-nowrap rounded-sm text-xs text-brand transition-colors duration-200 hover:text-brand-emphasis hover:underline focus-visible:ring-offset-surface",
							uiStyles.focusRingWithOffset,
						)}
					>
						Backlog.md
					</a>
				</div>
				<ThemeToggle />
			</div>
		</nav>
	);
};

export default Navigation;
