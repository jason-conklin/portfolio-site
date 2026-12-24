import type { ReactNode } from "react";

import { Icon } from "@/components/Icon";

interface ExternalLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

export function ExternalLink({ href, children, className = "link" }: ExternalLinkProps) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
      <span className="ml-1 inline-block align-[-0.08em]">
        <Icon name="external" size={14} />
      </span>
    </a>
  );
}
