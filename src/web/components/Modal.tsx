import React, { useEffect } from 'react';

interface ModalProps {
	isOpen: boolean;
	onClose: () => void;
	title: React.ReactNode;
	children: React.ReactNode;
	maxWidthClass?: string; // e.g., "max-w-4xl"
	disableEscapeClose?: boolean; // when true, Escape won't close the modal (child can handle it)
	actions?: React.ReactNode; // optional actions rendered in header before close
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, maxWidthClass = "max-w-2xl", disableEscapeClose, actions }) => {
	useEffect(() => {
		const handleEscape = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && !disableEscapeClose) {
				onClose();
			}
		};

		if (isOpen) {
			if (!disableEscapeClose) {
				document.addEventListener('keydown', handleEscape);
			}
			document.body.style.overflow = 'hidden';
		}

		return () => {
			if (!disableEscapeClose) {
				document.removeEventListener('keydown', handleEscape);
			}
			document.body.style.overflow = 'unset';
		};
	}, [isOpen, onClose, disableEscapeClose]);

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 dark:bg-black/75 sm:p-4">
			<div className={`w-full max-h-[96vh] overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-2xl transition-colors duration-200 dark:border-neutral-800 dark:bg-neutral-950 ${maxWidthClass}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="modal-title">
				<div data-slot="modal-header" data-density="compact" className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-neutral-200 bg-white/95 px-4 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-neutral-800 dark:bg-neutral-950/95 supports-[backdrop-filter]:dark:bg-neutral-950/80 sm:px-5">
					<div id="modal-title" className="min-w-0 flex-1">
						{typeof title === "string" ? (
							<h2 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100 sm:text-[15px]">
								{title}
							</h2>
						) : (
							title
						)}
					</div>
					<div className="flex shrink-0 items-center gap-2">
						{actions}
							<button
								onClick={onClose}
								className="flex h-7 w-7 items-center justify-center rounded-md p-0 text-xl leading-none text-neutral-400 transition-colors duration-200 hover:bg-neutral-100 hover:text-neutral-600 dark:text-neutral-500 dark:hover:bg-neutral-900 dark:hover:text-neutral-200"
								aria-label="Close modal"
							>
								×
							</button>
					</div>
				</div>
				<div data-slot="modal-body" className="px-4 pb-5 pt-3.5 sm:px-5 sm:pb-6">
					{children}
				</div>
			</div>
		</div>
	);
};

export default Modal;
