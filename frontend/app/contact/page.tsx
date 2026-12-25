"use client";

import { useState } from "react";
import { MapPin, Phone, Mail } from "lucide-react";
import Toast from "@/components/Toast";
import { apiFetch } from "@/lib/api";
import Footer from "../components/Footer";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [toast, setToast] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    try {
      await apiFetch("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });
      setToastType("success");
      setToast("Message sent successfully! We'll get back to you soon.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setToastType("error");
      setToast(err instanceof Error ? err.message : "Unable to send message");
    } finally {
      setLoading(false);
    }
  };

  const contactInfo = [
    { icon: MapPin, title: "Address", lines: ["123 Business Street", "New York, NY 10001"] },
    { icon: Phone, title: "Phone", lines: ["0674508491", "Mon – Fri, 9am – 6pm"], href: "tel:+212674508491" },
    { icon: Mail, title: "Email", lines: ["missaadothmane@gmail.com"], href: "mailto:missaadothmane@gmail.com" },
  ];

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-950 placeholder:text-slate-400 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800";

  const labelClass = "mb-1.5 block text-[12px] font-medium text-slate-600 dark:text-slate-400";

  return (
    <main>
      {/* Info cards */}
      <section className="border-b border-slate-200 bg-slate-50 py-14 bg-dark dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-4xl px-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {contactInfo.map(({ icon: Icon, title, lines, href }) => (
              <div
                key={title}
                className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                  <Icon className="h-5 w-5 text-slate-700 dark:text-slate-300" />
                </div>
                <p className="mb-2 text-[13px] font-medium text-slate-950 dark:text-white">
                  {title}
                </p>
                {lines.map((line, index) => (
                  <p key={line} className="text-[13px] text-slate-500 dark:text-slate-400">
                    {href && index === 0 ? <a href={href} className="hover:underline">{line}</a> : line}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact form */}
      <section className="py-16">
        <div className="mx-auto max-w-lg px-6">
          <p className="mb-1 text-center text-[11px] font-medium uppercase tracking-widest text-slate-400">
            Get in touch
          </p>
          <h2 className="mb-8 text-center text-[22px] font-medium text-slate-950 dark:text-white">
            Send us a message
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Name</label>
                <input
                  type="text"
                  className={inputClass}
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  className={inputClass}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Subject</label>
              <input
                type="text"
                className={inputClass}
                placeholder="How can we help?"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Message</label>
              <textarea
                rows={5}
                className={inputClass}
                placeholder="Tell us more..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-lg bg-slate-950 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {loading ? "Sending..." : "Send message"}
            </button>
          </form>
        </div>
      </section>

      {/* Social */}
      <Footer />
      {toast && <Toast message={toast} type={toastType} onClose={() => setToast("")} />}
    </main>
  );
}
