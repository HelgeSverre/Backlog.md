import React, { useEffect, useRef } from "react";
import { cx, uiStyles } from "../lib/ui-styles";
import { useFocusTrap } from "../hooks/useFocusTrap";

interface ModalProps {
	isOpen: boolean;
	onClose: () => void;
	title: React.ReactNode;
	children: React.ReactNode;
	maxWidthClass?: string;
	disableEscapeClose?: boolean;
	actions?: React.ReactNode;
	/**
	 * CSS selector or ref for the element to focus initially when the modal opens.
	 * Defaults to the modal title input if available, otherwise the first focusable element.
	 */
	initialFocus?: string | React.RefObject<HTMLElement>;
}

const Modal: React.FC<ModalProps> = ({
	isOpen,
	onClose,
	title,
	children,
	maxWidthClass = "max-w-2xl",
	disableEscapeClose,
	actions,
	initialFocus,
}) => {
	const modalRef = useRef<HTMLDivElement>(null);
	const focusTrapRef = useFocusTrap<HTMLDivElement>({
		isOpen,
		initialFocus: initialFocus || "[data-slot=\"modal-title-input\"]",
		escapeDeactivates: false, // Let the modal handle escape key
	});
	useEffect(() => {
		const handleEscape = (e: KeyboardEvent) => {
			if (e.key === "Escape" && !disableEscapeClose) {
				onClose();
			}
		};

		if (isOpen) {
			if (!disableEscapeClose) {
				document.addEventListener("keydown", handleEscape);
			}
			document.body.style.overflow = "hidden";
		}

		return () => {
			if (!disableEscapeClose) {
				document.removeEventListener("keydown", handleEscape);
			}
			document.body.style.overflow = "unset";
		};
	}, [isOpen, onClose, disableEscapeClose]);

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 dark:bg-black/75 sm:p-4">
			<div
				ref={(node) => {
					modalRef.current = node;
					if (focusTrapRef.current) {
						focusTrapRef.current = node;
					}
				}}
				className={`w-full max-h-[96vh] overflow-y-auto rounded-xl border border-border bg-surface shadow-2xl transition-colors duration-200 ${maxWidthClass}`}
				onClick={(e) => e.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-labelledby="modal-title"
			>
				<div
					data-slot="modal-header"
					data-density="compact"
					className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-surface/80 sm:px-5"
				>
					<div id="modal-title" className="min-w-0 flex-1">
						{typeof title === "string" ? (
							<h2 className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
								{title}
							</h2>
						) : (
							title
						)}
					</div>
					<div className="flex shrink-0 items-center gap-2">
						{actions}
						<button
							type="button"
							onClick={onClose}
							className={cx(
								uiStyles.subtleIconButton,
								"h-7 w-7 p-0 text-xl leading-none focus-visible:ring-offset-surface",
							)}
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
