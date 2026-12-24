"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { browserAuthClient } from "./browser";

export function SessionSync({onSignedOut}:{onSignedOut?:()=>void}) {
  const router = useRouter();
  useEffect(() => {
    try {
      const { data } = browserAuthClient().auth.onAuthStateChange(event => {
        if (event === "SIGNED_OUT") onSignedOut?.();
        if (event === "SIGNED_OUT" || event === "TOKEN_REFRESHED") router.refresh();
      });
      return () => data.subscription.unsubscribe();
    } catch { /* Missing public configuration does not grant or simulate authentication. */ }
  }, [router,onSignedOut]);
  return null;
}
