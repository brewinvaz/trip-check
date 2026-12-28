"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button, Card, Field, Input } from "@/components/ui";
import { call, Refused } from "@/lib/client/api";
import { useNow } from "@/lib/client/useNow";
import type { User } from "@/lib/types";
import { CodeBoxes } from "./CodeBoxes";

const BETWEEN_CODES = 30;
/** These codes are finished, so the only way on is a new one. */
const SPENT = ["expired", "used", "tries"];

export function SignIn({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Refused | null>(null);
  const [pause, setPause] = useState({ until: 0, seconds: 0 });
  const now = useNow(1000);
  const field = useRef<HTMLInputElement>(null);
  const address = useRef<HTMLInputElement>(null);
  const left = Math.ceil((pause.until - (now ?? pause.until)) / 1000);
  const wait = Math.min(pause.seconds, Math.max(0, left));

  // After an answer the boxes can be typed in again, so put the cursor back.
  useEffect(() => {
    if (sentTo && !busy) field.current?.focus();
  }, [sentTo, busy]);

  // The button that was pressed has gone, or the address needs fixing.
  const changing = useRef(false);
  useEffect(() => {
    if (sentTo === null && (changing.current || error)) address.current?.focus();
    changing.current = sentTo !== null;
  }, [sentTo, error]);

  const pauseFor = (seconds: number) => setPause({ until: Date.now() + seconds * 1000, seconds });

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (reason) {
      const refused = reason instanceof Refused ? reason : new Refused(0, {});
      setError(refused);
      if (refused.status !== 0) setCode("");
      if (refused.retryAfter) pauseFor(refused.retryAfter);
    }
    setBusy(false);
  }

  const send = (to: string) =>
    attempt(async () => {
      await call("/api/signin/code", { body: { email: to } });
      setCode("");
      setSentTo(to);
      pauseFor(BETWEEN_CODES);
    });

  const enter = (digits: string) =>
    attempt(async () => {
      await call<User>("/api/signin", { body: { email: sentTo, code: digits } });
      router.replace(next);
      router.refresh();
    });

  function type(digits: string) {
    setCode(digits);
    if (error) setError(null);
    if (digits.length === 6 && code.length < 6) enter(digits);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sentTo === null) send(email.trim());
    else enter(code);
  }

  const problem = (
    <p id="signin-error" role="alert" className="font-medium text-bad text-sm empty:hidden">
      {error?.message}
    </p>
  );

  return (
    <Card className="p-5">
      {sentTo === null ? (
        <form noValidate onSubmit={submit} className="grid gap-4">
          <h1 className="font-semibold text-[27px] leading-[1.1] tracking-[-.03em]">Sign in</h1>
          <p>We'll email you a six-digit code. The first time, this makes your account.</p>
          <Field label="Email">
            <Input
              ref={address}
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              aria-invalid={error !== null}
              aria-describedby="signin-error"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          {problem}
          <Button type="submit" busy={busy}>
            {busy ? "Sending" : "Email me a code"}
          </Button>
        </form>
      ) : (
        <form noValidate onSubmit={submit} className="grid gap-4">
          <h1 className="font-semibold text-[27px] leading-[1.1] tracking-[-.03em]">
            Enter your code
          </h1>
          <p>
            We sent a six-digit code to <b className="wrap-anywhere font-semibold">{sentTo}</b>. It
            works for 10 minutes.
          </p>
          <CodeBoxes
            value={code}
            onChange={type}
            invalid={error !== null}
            disabled={busy}
            field={field}
          />
          {problem}
          <Button
            type="submit"
            busy={busy}
            disabled={code.length < 6 || SPENT.includes(error?.code ?? "")}
          >
            {busy ? "Checking" : "Sign in"}
          </Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              kind="quiet"
              className="px-1 text-[13px] tabular-nums"
              disabled={busy || wait > 0}
              onClick={() => send(sentTo)}
            >
              {wait > 0
                ? `New code in ${wait > 90 ? `${Math.ceil(wait / 60)} min` : `${wait}\u00a0s`}`
                : "Send another code"}
            </Button>
            <Button
              kind="quiet"
              className="px-1 text-[13px]"
              disabled={busy}
              onClick={() => {
                setSentTo(null);
                setError(null);
              }}
            >
              Use another email
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
