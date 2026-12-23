"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";

type Status = "idle" | "loading" | "success" | "error";

/**
 * ARC reader application form. Same shape as SubscribeForm: local state, POST
 * to a route handler, a Status union driving inline messaging, and a honeypot
 * field named `company` that real people never fill.
 */
export function ArcApplyForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [goodreadsUrl, setGoodreadsUrl] = useState("");
  const [amazonProfileUrl, setAmazonProfileUrl] = useState("");
  const [company, setCompany] = useState(""); // honeypot — must stay empty
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const done = status === "success";
  const busy = status === "loading";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !reason.trim() || busy || done) return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/arc/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          reason,
          goodreadsUrl,
          amazonProfileUrl,
          company,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      // One message for every accepted submission, including a repeat from an
      // address already on file. Telling the caller "you've already applied"
      // would confirm that this address is known to the programme, which is a
      // roster of who may hold the unpublished manuscript. Repeat applicants
      // find out by email instead.
      setStatus("success");
      setMessage("Request received. Watch your inbox.");
      track("arc_application", { status: "applied" });
      setReason("");
      setGoodreadsUrl("");
      setAmazonProfileUrl("");
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <form className="subscribeForm arcApplyForm" onSubmit={onSubmit}>
      <label htmlFor="arc-name">Name</label>
      <input
        id="arc-name"
        name="name"
        type="text"
        placeholder="Your name"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        maxLength={100}
        disabled={busy || done}
      />

      <label htmlFor="arc-email">Email address</label>
      <input
        id="arc-email"
        name="email"
        type="email"
        placeholder="reader@example.com"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        maxLength={254}
        disabled={busy || done}
      />

      <label htmlFor="arc-reason">What do you like to read?</label>
      <textarea
        id="arc-reason"
        name="reason"
        rows={4}
        placeholder="A favourite book or two, and why this one appeals to you (at least 20 characters)."
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        required
        minLength={20}
        maxLength={1000}
        disabled={busy || done}
      />

      <label htmlFor="arc-goodreads">Goodreads profile (optional)</label>
      <input
        id="arc-goodreads"
        name="goodreadsUrl"
        type="url"
        placeholder="https://www.goodreads.com/user/show/…"
        value={goodreadsUrl}
        onChange={(e) => setGoodreadsUrl(e.target.value)}
        maxLength={300}
        disabled={busy || done}
      />

      <label htmlFor="arc-amazon">Amazon reviewer profile (optional)</label>
      <input
        id="arc-amazon"
        name="amazonProfileUrl"
        type="url"
        placeholder="https://www.amazon.com/gp/profile/…"
        value={amazonProfileUrl}
        onChange={(e) => setAmazonProfileUrl(e.target.value)}
        maxLength={300}
        disabled={busy || done}
      />

      <button type="submit" className="arcApplyButton" disabled={busy || done}>
        {busy ? "Sending…" : done ? "Requested ✓" : "Get my free copy"}
      </button>

      {/* Honeypot — hidden from people, tempting to bots. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
        style={{
          position: "absolute",
          left: "-9999px",
          width: 1,
          height: 1,
          opacity: 0,
        }}
      />

      {message ? (
        <p className={`subscribeMsg ${status === "error" ? "isError" : "isOk"}`}>
          {message}
        </p>
      ) : (
        <p>
          I approve requests by hand. Once approved, you read the book in your browser. A review is welcome but never required.
        </p>
      )}
    </form>
  );
}
