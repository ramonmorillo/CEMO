import type { SaveState } from '../../lib/useSave';
import { Notice } from './Notice';

export function SaveStatus({ state }: { state: SaveState }) {
  switch (state.kind) {
    case 'saving': return <p className="cemo-hint" role="status">Guardando…</p>;
    case 'saved': return <Notice tone="success">{import.meta.env.MODE==='offline'?'Guardado en la demo hasta recargar.':'Guardado y confirmado por el servidor.'}</Notice>;
    case 'rejected': return <Notice tone="danger" title="No guardado">{state.message}</Notice>;
    case 'network_error': return <Notice tone="danger" title="Guardado sin confirmar">{state.message}</Notice>;
    default: return null;
  }
}
