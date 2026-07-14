import React, {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { createPortal } from "react-dom";

const ModalManagerContext = createContext(null);

function createModalId() {
	if (typeof crypto !== "undefined" && crypto.randomUUID) {
		return crypto.randomUUID();
	}

	return `modal-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ModalManagerProvider({ children }) {
	const [modals, setModals] = useState([]);

	const closeModal = useCallback((id, result) => {
		setModals((current) => {
			if (current.length === 0) return current;

			const targetIndex = id
				? current.findIndex((modal) => modal.id === id)
				: current.length - 1;

			if (targetIndex === -1) return current;

			const target = current[targetIndex];
			target.resolve(result);

			return current.filter((modal) => modal.id !== target.id);
		});
	}, []);

	const closeAll = useCallback(() => {
		setModals((current) => {
			current.forEach((modal) => modal.resolve(undefined));
			return [];
		});
	}, []);

	const openModal = useCallback((Component, props = {}) => {
		return new Promise((resolve) => {
			setModals((current) => [
				...current,
				{
					id: createModalId(),
					Component,
					props,
					resolve,
				},
			]);
		});
	}, []);

	useEffect(() => {
		if (modals.length === 0) return undefined;

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [modals.length]);

	useEffect(() => {
		if (modals.length === 0) return undefined;

		const handleKeyDown = (event) => {
			if (event.key === "Escape") {
				closeModal();
			}
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => {
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [closeModal, modals.length]);

	const value = useMemo(
		() => ({
			openModal,
			closeModal,
			closeAll,
		}),
		[closeAll, closeModal, openModal]
	);

	return (
		<ModalManagerContext.Provider value={value}>
			{children}
			<ModalPortal modals={modals} closeModal={closeModal} />
		</ModalManagerContext.Provider>
	);
}

function ModalPortal({ modals, closeModal }) {
	if (typeof document === "undefined" || modals.length === 0) {
		return null;
	}

	return createPortal(
		<div>
			{modals.map(({ id, Component, props }, index) => {
				const close = (result) => closeModal(id, result);

				return (
					<div
						aria-modal="true"
						key={id}
						onMouseDown={() => close(undefined)}
						role="dialog"
						style={{
							position: "fixed",
							inset: 0,
							zIndex: 1000 + index,
							display: "grid",
							placeItems: "center",
							padding: 24,
							background: "rgba(0, 0, 0, 0.45)",
						}}
					>
						<div
							onMouseDown={(event) => event.stopPropagation()}
							style={{
								width: "min(420px, 100%)",
								maxHeight: "calc(100vh - 48px)",
								overflow: "auto",
								borderRadius: 12,
								background: "#fff",
								boxShadow: "0 20px 60px rgba(0, 0, 0, 0.25)",
							}}
						>
							<Component {...props} close={close} />
						</div>
					</div>
				);
			})}
		</div>,
		document.body
	);
}

export function useModalManager() {
	const context = useContext(ModalManagerContext);

	if (!context) {
		throw new Error(
			"useModalManager must be used inside ModalManagerProvider"
		);
	}

	return context;
}

export function ConfirmModal({
	cancelText = "Cancel",
	close,
	confirmText = "Confirm",
	message,
	title,
}) {
	return (
		<div style={{ padding: 24, textAlign: "left" }}>
			<h2 style={{ margin: "0 0 12px", fontSize: 20 }}>{title}</h2>
			{message ? (
				<p style={{ margin: "0 0 24px", color: "#4b5563" }}>{message}</p>
			) : null}
			<div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
				<button onClick={() => close(false)} type="button">
					{cancelText}
				</button>
				<button onClick={() => close(true)} type="button">
					{confirmText}
				</button>
			</div>
		</div>
	);
}

export default ModalManagerProvider;
