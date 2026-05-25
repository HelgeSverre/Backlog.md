import { useHealthCheckContext } from "../contexts/HealthCheckContext";
import { SuccessToast } from "./SuccessToast";

export function HealthIndicator() {
	const { isOnline, retry } = useHealthCheckContext();

	// Show offline banner when connection is lost
	if (!isOnline) {
		return (
			<div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between bg-danger px-4 py-3 text-sm text-foreground-inverse shadow-lg animate-slide-in-down transition-colors duration-200">
				<div className="flex items-center gap-3">
					<div className="w-2 h-2 bg-white rounded-circle animate-pulse" />
					<span className="font-medium">
						Server disconnected
					</span>
				</div>
					<button
						onClick={retry}
						className="rounded bg-danger-emphasis px-3 py-1.5 text-xs font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-danger"
					>
						Retry
					</button>
			</div>
		);
	}

	return null;
}

// Success toast component for when connection is restored
export function HealthSuccessToast({ onDismiss }: { onDismiss: () => void }) {
	return (
		<SuccessToast 
			message="Connection restored!" 
			onDismiss={onDismiss}
		/>
	);
}
