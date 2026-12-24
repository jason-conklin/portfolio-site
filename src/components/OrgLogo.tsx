import seal from "@/assets/njit-seal.svg";
import type { OrgId } from "@/content/experience";

import { Picture } from "./Picture";

/** Decoration: the name of the organization always stands next to it. */
export function OrgLogo({ org }: { org: OrgId }) {
  return (
    <span className="org-logo" data-org={org}>
      {org === "njit" ? (
        <img src={seal} alt="" width={265} height={265} loading="lazy" decoding="async" />
      ) : (
        <Picture media={`logo-${org}`} alt="" sizes="3.25rem" />
      )}
    </span>
  );
}
