import { cn } from "@/lib/utils";

type ToastProps = {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
};

export default function Toast({ message, type = "success", onClose }: ToastProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
      <div className="flex items-start gap-3">
        <span className={cn("mt-1 h-2.5 w-2.5 rounded-full", type === "success" ? "bg-emerald-500" : "bg-red-500")} />
        <div className="flex-1">{message}</div>
        <button className="text-slate-400 transition hover:text-slate-700 dark:hover:text-white" onClick={onClose} type="button">Close</button>
      </div>
    </div>
  );
}
