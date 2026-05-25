import React from 'react';

interface SuccessToastProps {
	message: string;
	onDismiss: () => void;
	icon?: React.ReactNode;
}

export function SuccessToast({ message, onDismiss, icon }: SuccessToastProps) {
	return (
		<div className="fixed top-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-success bg-success px-6 py-4 text-foreground-inverse shadow-xl animate-slide-in-right transition-colors duration-200">
			{icon || <div className="w-2 h-2 bg-white rounded-circle" />}
			<span className="font-medium">{message}</span>
				<button
					onClick={onDismiss}
					className="ml-2 rounded p-1 text-foreground-inverse/80 transition-colors duration-200 hover:text-foreground-inverse focus:outline-none focus:ring-2 focus:ring-success"
					aria-label="Dismiss"
				>
					<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
				</svg>
			</button>
		</div>
	);
}
