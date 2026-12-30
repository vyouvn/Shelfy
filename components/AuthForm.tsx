"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "sign-up") {
        const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
            username: username.trim().toLowerCase(),
            },
            emailRedirectTo:
            `${window.location.origin}/auth/callback?next=/`,
        },
        });

        if (error) {
          setError(error.message);
          return;
        }

        if (!data.session) {
          setMessage(
            "Account created. Check your email to confirm your account."
          );
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          setError(error.message);
          return;
        }
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isSignUp = mode === "sign-up";

  return (
    <div className="card w-full max-w-md bg-base-100 rounded-xl border border-base-content/20">
      <div className="card-body">
        <h1 className="card-title text-4xl justify-center mt-6 font-serif">
          {isSignUp ? "Create an Account" : "Welcome Back"}
        </h1>

        <p className="text-sm mx-auto opacity-70">
          {isSignUp
            ? "Create an account to start building your library."
            : "Sign in to access your personal library."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">

          {isSignUp && (
            <label className="form-control w-full">
                <span className="label-text font-semibold mb-2">Username</span>

                <input
                type="text"
                className="input input-bordered w-full mb-4"
                placeholder="Enter your username"
                autoComplete="username"
                value={username}
                onChange={(event) =>
                    setUsername(event.target.value.toLowerCase())
                }
                minLength={3}
                maxLength={20}
                pattern="[a-z0-9_]{3,20}"
                title="Use 3–20 characters: lowercase letters, numbers, and underscores."
                required
                />
            </label>
          )}
          <label className="form-control w-full">
            <span className="label-text font-semibold mb-2">Email address</span>

            <input
              type="email"
              className="input input-bordered w-full mb-4"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="form-control w-full">
            <span className="label-text font-semibold mb-2">Password</span>

            <input
              type="password"
              className="input input-bordered w-full mb-4"
              placeholder="Enter your password"
              autoComplete={
                isSignUp ? "new-password" : "current-password"
              }
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          <div className="flex justify-between">
            <label className="label font-semibold">
              <input type="checkbox" className="checkbox" />
              Remember me
            </label>
            <a className="link link-primary link-hover">Forgot password?</a>
          </div>

          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="text-sm text-success">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isSignUp
                ? "Create Account"
                : "Sign In"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">
          {isSignUp ? "Already have an account? " : "Don't have an account? "}

          <Link
            href={isSignUp ? "/auth/login" : "/auth/sign-up"}
            className="link link-primary link-hover"
          >
            {isSignUp ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </div>
    </div>
  );
}
