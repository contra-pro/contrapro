"use client";
import { useEffect, useRef } from "react";

export function MutationFeedbackNotice({ message }: { message: string }) {
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => { notice.current?.focus(); }, [message]);
  return <p className="form-feedback" role="status" aria-live="polite" aria-atomic="true" tabIndex={-1} ref={notice}>{message}</p>;
}
