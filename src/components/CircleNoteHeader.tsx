/** Copy locally. Import ./circlenote-tokens.css from your application's CSS entrypoint. */
export interface CircleNoteHeaderProps {
  /** Omit on the portal. Preserve the product's existing displayed tool name. */
  toolName?: string;
  /** A short one-line description displayed below the tool name. */
  description?: string;
}

export function CircleNoteHeader({ toolName, description }: CircleNoteHeaderProps) {
  return (
    <header className="border-b border-cn-border bg-cn-bg py-4 text-cn-text">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <a href="/" className="cn-shell-link rounded-xs font-semibold text-cn-text hover:text-cn-link">
              CircleNote
            </a>
            {toolName && (
              <>
                <span className="text-cn-border-strong" aria-hidden="true">/</span>
                <h1 className="text-base font-semibold text-cn-text">{toolName}</h1>
              </>
            )}
          </div>
          {description && <p className="mt-0.5 text-xs text-cn-text-muted">{description}</p>}
        </div>
        <span className="inline-flex max-w-full items-center rounded-full border border-cn-accent-border px-3 py-1.5 text-xs font-semibold text-cn-accent">
          通信なし・ブラウザ内で完結
        </span>
      </div>
    </header>
  );
}
