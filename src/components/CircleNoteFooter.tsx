/** Copy locally. Caller owns existing policy URLs, link wording and route behavior. */
export type CircleNoteToolId = 'mask-unmask' | 'context-packer' | 'vram-calculator';

export interface CircleNoteFooterLink {
  label: string;
  href?: string | null;
  /** Used for established "準備中" items: text remains visible without a link. */
  disabled?: boolean;
}

export interface CircleNoteFooterProps {
  /** Omit on the portal so all three tools are listed. */
  currentTool?: CircleNoteToolId;
  /** Existing policy and auxiliary links, unchanged in label and destination. */
  policyLinks?: CircleNoteFooterLink[];
  /** Optional existing copyright year. */
  year?: number;
}

const policyOrder = ["安全性とプライバシー","OSSライセンス","利用規約","プライバシーポリシー","お問い合わせ"] as const;

const tools: ReadonlyArray<{ id: CircleNoteToolId; label: string; href: string }> = [
  { id: 'mask-unmask', label: 'Mask & Unmask', href: '/mask-unmask/' },
  { id: 'context-packer', label: 'Context-Packer', href: '/context-packer/' },
  { id: 'vram-calculator', label: 'VRAM Calculator', href: '/vram-calculator/' },
];

export function CircleNoteFooter({
  currentTool,
  policyLinks = [],
  year = 2026,
}: CircleNoteFooterProps) {
  const sortedPolicyLinks = [...policyLinks].sort((a, b) => {
    const aRank = policyOrder.findIndex((name) => a.label.startsWith(name));
    const bRank = policyOrder.findIndex((name) => b.label.startsWith(name));
    return (aRank === -1 ? policyOrder.length : aRank) - (bRank === -1 ? policyOrder.length : bRank);
  });
  const linkClass = 'cn-shell-link rounded-sm text-cn-link underline underline-offset-2 hover:text-cn-accent-hover';
  return (
    <footer className="border-t border-cn-border px-4 py-6 text-center text-sm text-cn-text-muted sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 sm:px-6">
        <nav aria-label="CircleNoteの他のツール" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {tools.filter((tool) => tool.id !== currentTool).map((tool) => (
            <a key={tool.id} href={tool.href} className={linkClass}>{tool.label}</a>
          ))}
        </nav>
        {policyLinks.length > 0 && (
          <nav aria-label="利用規約・プライバシー等" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {sortedPolicyLinks.map((item, index) =>
              item.disabled || !item.href ? (
                <span key={index} aria-disabled="true" className="text-cn-text-subtle">{item.label}</span>
              ) : (
                <a key={index} href={item.href} className={linkClass}>{item.label}</a>
              ),
            )}
          </nav>
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>by <a href="https://digi-garden.com/" className={linkClass}>digi-garden</a></span>
          <span>© {year} digi-garden</span>
        </div>
      </div>
    </footer>
  );
}
