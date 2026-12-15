import { useRef, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/notchset/button';
import {
  Dialog,
  DialogClose,
  DialogConfirm,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogKicker,
  DialogTitle,
} from '@/components/ui/notchset/dialog';

/**
 * In-app replacement for window.confirm(), built on the Notchset Dialog.
 * Call `confirmDialog({...})` from anywhere and await the answer;
 * <ConfirmHost /> (mounted once in App) renders it.
 *
 * Pass `action` to run the work inside the dialog: the confirm key shows
 * its scanner while it runs, traces a check, then the dialog closes.
 */
export interface ConfirmOptions {
  title: string;
  message?: string;
  kicker?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Words on the key while `action` runs, and once it is done. */
  loadingLabel?: string;
  successLabel?: string;
  danger?: boolean;
  action?: () => unknown;
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void;
  confirmed: boolean;
}

let current: Pending | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (current) current.resolve(current.confirmed); // only one at a time
  return new Promise((resolve) => {
    current = { ...options, resolve, confirmed: false };
    emit();
  });
}

/** Called once the dialog has closed, whichever way. */
function close() {
  const p = current;
  if (!p) return;
  current = null;
  emit();
  // A confirmed action answers once the panel has folded away (200ms), so
  // whatever the caller changes next happens in view, not behind the scrim.
  if (p.confirmed) setTimeout(() => p.resolve(true), 220);
  else p.resolve(false);
}

export function ConfirmHost() {
  const pending = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
  // Keep the last content while the panel rolls back up.
  const last = useRef<Pending | null>(null);
  if (pending) last.current = pending;
  const shown = pending ?? last.current;

  return (
    <Dialog open={!!pending} onOpenChange={(open) => !open && close()}>
      {shown && (
        <DialogContent closeLabel="Fechar">
          <DialogHeader>
            {shown.kicker && <DialogKicker>{shown.kicker}</DialogKicker>}
            <DialogTitle>{shown.title}</DialogTitle>
          </DialogHeader>
          {shown.message && <DialogDescription>{shown.message}</DialogDescription>}
          <DialogFooter>
            {/* Destructive confirmations start on Cancel, so a stray Enter deletes nothing. */}
            <DialogClose render={<Button variant="outline" size="lg" {...(shown.danger ? { 'data-autofocus': '' } : {})} />}>
              {shown.cancelLabel ?? 'Cancelar'}
            </DialogClose>
            <DialogConfirm
              variant={shown.danger ? 'destructive' : 'default'}
              data-autofocus={shown.danger ? undefined : ''}
              loadingLabel={shown.loadingLabel ?? 'Aguarde'}
              successLabel={shown.successLabel ?? 'Feito'}
              closeDelay={shown.action ? 700 : 0}
              onConfirm={async () => {
                const p = current;
                if (!p) return;
                await p.action?.();
                p.confirmed = true;
              }}
            >
              {shown.confirmLabel ?? 'Confirmar'}
            </DialogConfirm>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
