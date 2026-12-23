// Lector de códigos de barras con la cámara del celular o la tablet.
// Usa @zxing (funciona en iPhone, donde Safari no trae lector propio). La cámara exige conexión segura (https:// o localhost).
import { useEffect, useRef, useState } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  onCode: (code: string) => void;
  /** Cobro: se queda abierto y sigue leyendo (un código tras otro). Almacén: lee uno y se cierra. */
  continuous?: boolean;
  title?: string;
}

function explain(e: unknown): string {
  const name = (e as { name?: string })?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'No diste permiso a la cámara. Permítelo en los ajustes del navegador para este sitio y vuelve a intentarlo.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No se encontró una cámara en este equipo.';
  if (name === 'NotReadableError') return 'La cámara está ocupada por otra aplicación. Ciérrala e inténtalo de nuevo.';
  return 'No se pudo abrir la cámara.';
}

export function Scanner({ open, onClose, onCode, continuous = false, title = 'Escanear código de barras' }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef({ onCode, onClose });
  cb.current = { onCode, onClose };
  const [err, setErr] = useState('');
  const [last, setLast] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    let stopped = false;
    let controls: { stop: () => void } | undefined;
    setErr(''); setLast(''); setReady(false);
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setErr(window.isSecureContext ? 'Este navegador no permite usar la cámara.' : 'La cámara solo funciona con conexión segura. Abre Ventax con https:// (npm run lan) y acepta el aviso del certificado.');
        return;
      }
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
        const hints = new Map<number, unknown>();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.ITF, BarcodeFormat.QR_CODE]);
        hints.set(DecodeHintType.TRY_HARDER, true);
        const reader = new BrowserMultiFormatReader(hints as never, { delayBetweenScanAttempts: 90 });
        let lastCode = '', lastAt = 0;
        const c = await reader.decodeFromConstraints(
          { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
          video.current!,
          (result) => {
            if (!result || stopped) return;
            const code = result.getText().trim();
            const now = Date.now();
            const seenAgo = now - lastAt;
            lastAt = now;                                                      // última vez que se vio ese código
            // el mismo código solo cuenta otra vez si salió de la cámara (más de 1.2 s sin verse): no suma doble por apuntar quieto
            if (!code || (code === lastCode && seenAgo < 1200)) return;
            lastCode = code;
            try { navigator.vibrate?.(60); } catch { /* sin vibración */ }
            setLast(code);
            cb.current.onCode(code);
            if (!continuous) cb.current.onClose();
          },
        );
        if (stopped) c.stop(); else { controls = c; setReady(true); }
      } catch (e) { if (!stopped) setErr(explain(e)); }
    })();
    return () => { stopped = true; controls?.stop(); };
  }, [open, continuous]);

  if (!open) return null;
  return (
    <div className={`scanner ${continuous ? 'half' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="scanner-bar">
        <b>{title}</b>
        <button type="button" onClick={onClose} aria-label="Cerrar la cámara">Cerrar</button>
      </div>
      <div className="scanner-view">
        <video ref={video} muted playsInline autoPlay />
        {!err && <div className="scanner-frame" aria-hidden="true" />}
        {!err && !ready && <div className="scanner-msg">Abriendo la cámara…</div>}
        {err && <div className="scanner-msg err">{err}</div>}
      </div>
      <div className="scanner-foot">
        {last ? <>Leído: <b>{last}</b>{continuous ? ' · sigue escaneando' : ''}</> : 'Apunta al código de barras, sin moverte mucho'}
      </div>
    </div>
  );
}

export function CameraButton({ onClick, label = 'Escanear con la cámara' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className="camtn" onClick={onClick} aria-label={label} title={label}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><path d="M7 12h10" />
      </svg>
    </button>
  );
}
