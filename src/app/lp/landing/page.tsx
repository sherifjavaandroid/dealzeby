"use client";

import { useEffect } from "react";

const AMAZON_LINKS = [
  "/go/1",
  "/go/2",
  "/go/3",
  "/go/4",
  "/go/5",
  "/go/6",
  "/go/7",
  "/go/8",
  "/go/9",
  "/go/10",
];

function pickIndex(): number {
  try {
    const key = "rr_idx_v7";
    const next =
      (parseInt(localStorage.getItem(key) || "0", 10) || 0) + 1;
    localStorage.setItem(key, String(next));
    return (next - 1) % AMAZON_LINKS.length;
  } catch {
    return Math.floor(Math.random() * AMAZON_LINKS.length);
  }
}

export default function LandingPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const force = params.get("force");
    let idx: number;

    if (force !== null && /^\d$/.test(force)) {
      idx = parseInt(force) % AMAZON_LINKS.length;
    } else {
      idx = pickIndex();
    }

    window.location.replace(AMAZON_LINKS[idx]);
  }, []);

  return (
    <html>
      <head>
        <meta name="referrer" content="strict-origin" />
      </head>
      <body>
        <p style={{ color: "#999", textAlign: "center", marginTop: "40vh" }}>
          Redirecting...
        </p>
      </body>
    </html>
  );
}
