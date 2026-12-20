"use client";

import { useState, type FormEvent } from "react";

export function NamePromptModal({
  error,
  onSave,
  onSkip,
}: {
  error: string;
  onSave: (name: string) => void;
  onSkip: () => void;
}) {
  const [nameInput, setNameInput] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(nameInput);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1f2c25]/35 p-4 backdrop-blur-[2px]">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-prompt-title"
        className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(27,45,34,0.2)] sm:p-7"
      >
        <p className="text-[11px] font-medium uppercase tracking-[1px] text-[#78a18b]">Welcome to Pennywise</p>
        <h2 id="name-prompt-title" className="mt-1.5 text-[20px] font-semibold tracking-[-0.5px]">What should we call you?</h2>
        <p className="mt-2 text-[12px] text-[#929c96]">Add a name for your personal dashboard. You can change it later in Settings.</p>
        <form onSubmit={submit} className="mt-5">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Your name</span>
            <input
              autoFocus
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              maxLength={60}
              placeholder="username"
              className="h-10 w-full rounded-lg border border-[#e7ebe7] px-3 text-[12px] outline-none placeholder:text-[#b2bbb5] focus:border-[#83b69a]"
            />
          </label>
          {error && <p role="alert" className="mt-3 text-[11px] text-[#b85e54]">{error}</p>}
          <button type="submit" className="mt-5 h-10 w-full rounded-lg bg-[#378466] text-[12px] font-medium text-white transition hover:bg-[#2c7256]">
            Save name
          </button>
          <button type="button" onClick={onSkip} className="mt-2 h-9 w-full rounded-lg text-[11px] font-medium text-[#79847e] hover:bg-[#f5f7f5]">
            Continue as username
          </button>
        </form>
      </section>
    </div>
  );
}
