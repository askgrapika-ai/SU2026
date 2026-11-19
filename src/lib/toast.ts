/**
 * Lightweight browser toast notifications for Bharatiya Samskruti Utsav 2026
 * Pure DOM implementation with zero external dependencies
 */

type ToastType = "success" | "error" | "info" | "warning";

function showFloatingToast(message: string, type: ToastType = "info") {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const containerId = "bsu-toast-container";
  let container = document.getElementById(containerId);
  if (!container) {
    container = document.createElement("div");
    container.id = containerId;
    container.className =
      "fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none max-w-sm w-full px-4";
    document.body.appendChild(container);
  }

  const toastEl = document.createElement("div");
  toastEl.className = `pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-xl shadow-lg border text-xs font-medium transition-all duration-300 transform translate-y-2 opacity-0 ${
    type === "success"
      ? "bg-white text-emerald-800 border-emerald-300 shadow-emerald-500/10"
      : type === "error"
      ? "bg-white text-rose-800 border-rose-300 shadow-rose-500/10"
      : type === "warning"
      ? "bg-white text-amber-800 border-amber-300 shadow-amber-500/10"
      : "bg-white text-slate-800 border-slate-300 shadow-slate-500/10"
  }`;

  const iconSvg =
    type === "success"
      ? '<svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>'
      : type === "error"
      ? '<svg class="w-4 h-4 text-rose-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>'
      : '<svg class="w-4 h-4 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';

  toastEl.innerHTML = `
    <div class="flex items-center gap-2.5">
      ${iconSvg}
      <span>${message}</span>
    </div>
  `;

  container.appendChild(toastEl);

  // Trigger animate in
  requestAnimationFrame(() => {
    toastEl.classList.remove("translate-y-2", "opacity-0");
    toastEl.classList.add("translate-y-0", "opacity-100");
  });

  // Remove after 3.5 seconds
  setTimeout(() => {
    toastEl.classList.remove("opacity-100");
    toastEl.classList.add("opacity-0", "translate-y-2");
    setTimeout(() => {
      if (toastEl.parentNode) {
        toastEl.parentNode.removeChild(toastEl);
      }
    }, 300);
  }, 3500);
}

export const toast = {
  success: (msg: string) => showFloatingToast(msg, "success"),
  error: (msg: string) => showFloatingToast(msg, "error"),
  info: (msg: string) => showFloatingToast(msg, "info"),
  warning: (msg: string) => showFloatingToast(msg, "warning"),
};
