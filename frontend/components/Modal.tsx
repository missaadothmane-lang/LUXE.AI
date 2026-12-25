import type { ReactNode } from "react";

type ModalProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export default function Modal({ title, children, onClose }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <section className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 max-h-[90vh] flex flex-col">
        <div className="mb-5 flex items-center justify-between flex-shrink-0">
          <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>
          <button className="rounded-xl px-3 py-1.5 text-sm text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800" onClick={onClose} type="button">Close</button>
        </div>
        <div className="overflow-y-auto pr-1 flex-grow">
          {children}
        </div>
      </section>
    </div>
  );
}
