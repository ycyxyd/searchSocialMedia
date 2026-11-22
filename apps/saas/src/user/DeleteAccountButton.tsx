import { useState } from "react";
import { logout } from "wasp/client/auth";
import { deleteOwnAccount } from "wasp/client/operations";
import { Button } from "../client/components/ui/button";

export function DeleteAccountButton() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setBusy(true);
    setError(null);
    try {
      await deleteOwnAccount();
      await logout();
    } catch {
      setError("The account could not be deleted. Please try again.");
      setBusy(false);
    }
  }

  if (!confirming) {
    return (
      <Button variant="link" className="text-destructive" onClick={() => setConfirming(true)}>
        Delete account
      </Button>
    );
  }
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirming(false)}>
          Cancel
        </Button>
        <Button variant="destructive" size="sm" disabled={busy} onClick={onDelete}>
          {busy ? "Deleting..." : "Delete for good"}
        </Button>
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
