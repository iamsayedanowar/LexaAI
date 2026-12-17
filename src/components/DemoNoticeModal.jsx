import { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

let supportsDisplayTransition;

function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (typeof window === "undefined" || !window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
        return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
}

function supportsTopLayerExit() {
    return typeof window !== "undefined" && Boolean(window.CSS?.supports?.("overlay", "auto")) && canTransitionDisplay();
}

async function closeTopLayer(dialog, returnValue = "") {
    if (!dialog || !dialog.open) return;

    if (!supportsTopLayerExit()) {
        if (dialog.hasAttribute("data-closing")) return;
        dialog.setAttribute("data-closing", "");
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
            await Promise.race([
                Promise.allSettled(animations.map((a) => a.finished)),
                new Promise((resolve) => setTimeout(resolve, 2000)),
            ]);
        }
        if (!dialog.hasAttribute("data-closing")) return;
        dialog.removeAttribute("data-closing");
    }

    if (dialog.open) {
        dialog.close(returnValue);
    }
}

/**
 * Native modal dialog displayed when a user lands on the site,
 * informing them that the application is for demonstration purposes only
 * and none of its features are functional.
 */
const DemoNoticeModal = () => {
    const dialogRef = useRef(null);
    const hasShownRef = useRef(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (!hasShownRef.current) {
            hasShownRef.current = true;
            if (!dialog.open) {
                dialog.showModal();
            }
        }

        const handleCancel = (event) => {
            if (!supportsTopLayerExit()) {
                event.preventDefault();
                closeTopLayer(dialog);
            }
        };

        const handleClose = () => {
            // Read returnValue if needed, then reset to prevent stale values
            const _action = dialog.returnValue || "";
            void _action;
            dialog.returnValue = "";
            dialog.removeAttribute("data-closing");
        };

        dialog.addEventListener("cancel", handleCancel);
        dialog.addEventListener("close", handleClose);

        // Fallback for browsers without native <dialog closedby="any">
        let removeLightDismissFallback;
        if (!("closedBy" in HTMLDialogElement.prototype)) {
            const isOutside = (e) => {
                const r = dialog.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            let pressedOutside = false;
            const handlePointerDown = (e) => {
                pressedOutside = isOutside(e);
            };
            const handlePointerUp = (e) => {
                if (pressedOutside && isOutside(e)) {
                    closeTopLayer(dialog);
                }
                pressedOutside = false;
            };
            dialog.addEventListener("pointerdown", handlePointerDown);
            dialog.addEventListener("pointerup", handlePointerUp);
            removeLightDismissFallback = () => {
                dialog.removeEventListener("pointerdown", handlePointerDown);
                dialog.removeEventListener("pointerup", handlePointerUp);
            };
        }

        return () => {
            dialog.removeEventListener("cancel", handleCancel);
            dialog.removeEventListener("close", handleClose);
            removeLightDismissFallback?.();
        };
    }, []);

    const handleFormSubmit = (event) => {
        if (!supportsTopLayerExit()) {
            event.preventDefault();
            const submitterValue = event.nativeEvent?.submitter?.value ?? "";
            closeTopLayer(dialogRef.current, submitterValue);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            id="demo-notice-dialog"
            closedby="any"
            aria-labelledby="demo-notice-title"
            aria-describedby="demo-notice-desc"
            className="demo-notice-dialog p-0 m-auto max-w-md w-[calc(100%-2rem)] rounded-2xl bg-light-surface dark:bg-dark-surface text-light-onSurface dark:text-dark-onSurface border border-light-outline/20 dark:border-dark-outline/20 shadow-elevation4"
        >
            <form method="dialog" onSubmit={handleFormSubmit} className="p-6 flex flex-col">

                <h1
                    id="demo-notice-title"
                    className="text-titleLarge font-semibold text-light-onSurface dark:text-dark-onSurface leading-snug"
                >
                    Demonstration Purposes Only
                </h1>

                <p
                    id="demo-notice-desc"
                    className="text-bodyMedium text-light-onSurfaceVariant dark:text-dark-onSurfaceVariant mt-2 leading-relaxed"
                >
                    This website is for <strong className="font-semibold text-light-onSurface dark:text-dark-onSurface">demonstration purposes only</strong>, and <strong className="font-semibold text-light-onSurface dark:text-dark-onSurface">none of its features are functional</strong>. You can explore the interface and layout, while sign-in, AI chat, and account actions are inactive.
                </p>

                <div className="flex items-center justify-end gap-2.5 mt-6">
                    <button
                        type="submit"
                        value="acknowledge"
                        autoFocus
                        className="btn filled primary px-5 focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-light-surface dark:focus-visible:ring-offset-dark-surface"
                    >
                        I understand
                    </button>
                </div>
            </form>
        </dialog>
    );
};

export default DemoNoticeModal;
