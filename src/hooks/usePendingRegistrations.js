import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMembership } from "@/hooks/useMembership";

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

// Live pending RegistrationSubmission count for Invite badges (owner/admin/coach only).
export function usePendingRegistrations(pollMs = 60000) {
  const { canInvite, isAuthenticated } = useMembership();
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const reload = async () => {
    if (!isAuthenticated || !canInvite) {
      setPendingCount(0);
      return;
    }
    setLoading(true);
    try {
      const [regs, joins] = await Promise.all([
        base44.entities.RegistrationSubmission.filter({ status: "pending" }).catch(() => []),
        base44.entities.MembershipRequest.filter({ status: "pending" }).catch(() => []),
      ]);
      setPendingCount(rows(regs).length + rows(joins).length);
    } catch {
      setPendingCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
    if (!isAuthenticated || !canInvite || !pollMs) return undefined;
    const id = window.setInterval(reload, pollMs);
    return () => window.clearInterval(id);
  }, [isAuthenticated, canInvite, pollMs]);

  return { pendingCount, loading, reload };
}
