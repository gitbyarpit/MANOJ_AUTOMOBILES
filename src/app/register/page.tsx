"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    password: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          address: form.address,
          password: form.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Registration failed.");
        return;
      }

      window.location.href = "/mechanic/dashboard";
      return;
    } catch {
      setMessage("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

  const fields = [
    { label: "Full Name", name: "name", placeholder: "Enter your full name" },
    { label: "Mobile Number", name: "phone", placeholder: "10-digit mobile number", type: "tel" },
    { label: "Address", name: "address", placeholder: "Enter your address" },
    { label: "Password", name: "password", placeholder: "Minimum 8 characters", type: "password" },
    { label: "Confirm Password", name: "confirmPassword", placeholder: "Re-enter your password", type: "password" },
  ];

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg sm:p-10">
        <Link href="/" className="text-sm font-semibold text-orange-600">
          ← Manoj Automobiles
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          Create your account
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Register yourself to browse and order spare parts.
        </p>

        <form method="post" onSubmit={handleSubmit} className="mt-8 space-y-5">
          {fields.map((field) => (
            <div key={field.name}>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                {field.label}
              </label>

              <input
                name={field.name}
                type={field.type || "text"}
                value={form[field.name as keyof typeof form]}
                onChange={handleChange}
                placeholder={field.placeholder}
                className={inputClass}
                required
                minLength={
                  field.name === "password" ? 8 :
                  field.name === "name" ? 2 :
                  undefined
                }
                maxLength={field.name === "phone" ? 10 : undefined}
                pattern={
                  field.name === "phone" ? "[6-9][0-9]{9}" : undefined
                }
              />
            </div>
          ))}

          {message && (
            <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-orange-600 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-orange-600">
            Login
          </Link>
        </p>
      </div>
    </main>
  );
}
