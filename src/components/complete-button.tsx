"use client";

import { useState, useTransition } from "react";
import { toggleLessonComplete } from "@/app/actions";

export function CompleteButton({ lessonId, done }: { lessonId: string; done: boolean }) {
  const [on, setOn] = useState(done);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={on}
      onClick={() => start(async () => { const r = await toggleLessonComplete(lessonId); if (r.ok) setOn(r.message === "added"); })}
      className={`min-h-11 rounded-xl border px-5 text-sm font-semibold ${on ? "border-good bg-good text-white" : "border-line-2 bg-white hover:border-navy"}`}
    >
      {on ? "✓ Completed" : "Mark as complete"}
    </button>
  );
}
