"use client";

import { useState, useEffect } from "react";
import { requestNotificationPermission } from "@/lib/firebase";

export default function NotificationPrompt() {
  const [show, setShow] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) return;
    if (!("serviceWorker" in navigator)) return;

    const alreadySubscribed = localStorage.getItem("push_subscribed") === "1";
    const dismissed = localStorage.getItem("push_dismissed") === "1";

    if (Notification.permission === "granted" && !alreadySubscribed) {
      // Already granted but not subscribed to topic yet — do it silently
      handleAllow();
      return;
    }

    if (alreadySubscribed || dismissed) return;
    if (Notification.permission === "denied") return;

    // Show prompt after 5 seconds for new visitors
    const timer = setTimeout(() => setShow(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  async function registerSW() {
    try {
      const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");

      // Wait for the SW to be active
      const sw = reg.installing || reg.waiting || reg.active;
      if (sw && sw.state !== "activated") {
        await new Promise<void>((resolve) => {
          sw.addEventListener("statechange", () => {
            if (sw.state === "activated") resolve();
          });
        });
      }

      // Send config to SW
      const activeSW = reg.active || (await navigator.serviceWorker.ready).active;
      activeSW?.postMessage({
        type: "FIREBASE_CONFIG",
        config: {
          apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
          authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
          storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
          messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
          appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        },
      });
    } catch {
      // SW registration failed silently
    }
  }

  async function handleAllow() {
    try {
      await registerSW();
      const token = await requestNotificationPermission();
      if (token) {
        // Subscribe token to "deals" topic via API
        await fetch("/api/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        localStorage.setItem("push_subscribed", "1");
        localStorage.setItem("fcm_token", token);
        setSubscribed(true);
        setTimeout(() => setShow(false), 2000);
      } else {
        setShow(false);
      }
    } catch {
      setShow(false);
    }
  }

  function handleDismiss() {
    localStorage.setItem("push_dismissed", "1");
    setShow(false);
  }

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 animate-slide-up">
      <div className="bg-white dark:bg-[#1a1a1a] border border-[var(--border)] rounded-xl shadow-2xl p-5">
        {subscribed ? (
          <p className="text-center text-green-600 font-semibold">
            You&apos;re subscribed! We&apos;ll notify you about the best deals.
          </p>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <div className="bg-blue-100 dark:bg-blue-900 rounded-lg p-2 shrink-0">
                <svg
                  className="w-6 h-6 text-blue-600 dark:text-blue-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-sm">
                  Get the Best Tech Deals
                </h3>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Get notified when we find exclusive discounts on laptops,
                  desktops & accessories. No spam — only the best deals.
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleAllow}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Yes, Notify Me
              </button>
              <button
                onClick={handleDismiss}
                className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] py-2 px-4 transition-colors"
              >
                Not now
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
