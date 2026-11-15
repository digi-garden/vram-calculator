/** Copy locally. Import ./circlenote-tokens.css from your application's CSS entrypoint. */
export interface CircleNoteHeaderProps {
  /** Omit on the portal. Preserve the product's existing displayed tool name. */
  toolName?: string;
}

export function CircleNoteHeader({ toolName }: CircleNoteHeaderProps) {
  return (
    <header className="border-b border-cn-border bg-cn-bg px-4 py-4 text-cn-text sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <a
            href="/"
            className="cn-shell-link rounded-sm font-semibold text-cn-text hover:text-cn-link"
          >
            CircleNote
          </a>
          {toolName && (
            <>
              <span className="text-cn-border-strong" aria-hidden="true">/</span>
              <span className="font-semibold text-cn-text">{toolName}</span>
            </>
          )}
        </div>
        <span className="inline-flex max-w-full items-center rounded-full border border-cn-accent-border px-3 py-1.5 text-xs font-semibold text-cn-accent">
          通信なし・ブラウザ内で完結
        </span>
      </div>
    </header>
  );
}
