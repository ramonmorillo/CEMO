import { useMemo, useRef, useState } from 'react';

import { createSaveGuard, type DbResponse, type SaveOutcome } from '../domain/saveGuard';

export type SaveState = { kind: 'idle' } | { kind: 'saving' } | SaveOutcome<unknown>;

/** Guardado explícito con estado visible: «Guardado» solo tras confirmación del servidor. */
export function useSave() {
  const pending = useRef(false);
  const guard = useMemo(() => createSaveGuard(), []);
  const [state, setState] = useState<SaveState>({ kind: 'idle' });
  async function run<T>(op: () => Promise<DbResponse<T>>, onSaved?: (data: T) => void | Promise<void>): Promise<boolean> {
    if (pending.current) return false;
    pending.current = true;
    try {
    setState({ kind: 'saving' });
    const outcome = await guard(op);
    if (outcome.kind === 'busy') return false;

    if (outcome.kind === 'saved') { await onSaved?.(outcome.data); setState(outcome); return true; }
    setState(outcome);
    return false;
    } finally { pending.current = false; }
  }
  return { state, run, saving: state.kind === 'saving', reset: () => setState({ kind: 'idle' }) };
}
