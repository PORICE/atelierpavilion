import React, { useEffect, useRef, useState } from 'react';
import { PenLine, Type, X } from 'lucide-react';
import { useFocusTrap } from '../utils/focusTrap';

interface ESignatureDialogProps {
  isOpen: boolean;
  onClose: () => void;
  clientName: string;
  onSave: (imageDataUrl: string) => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

type SignatureMode = 'draw' | 'type';

const SIGNATURE_INK = '#0F766E';

export const ESignatureDialog: React.FC<ESignatureDialogProps> = ({
  isOpen,
  onClose,
  clientName,
  onSave,
  returnFocusRef,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [mode, setMode] = useState<SignatureMode>('draw');
  const [typedName, setTypedName] = useState(clientName);
  const [hasStroke, setHasStroke] = useState(false);
  const [error, setError] = useState('');

  useFocusTrap(isOpen, dialogRef, onClose, returnFocusRef);

  useEffect(() => {
    if (!isOpen) return;

    setMode('draw');
    setTypedName(clientName);
    setHasStroke(false);
    setError('');

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * scale));
    canvas.height = Math.max(1, Math.round(rect.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return;
    context.scale(scale, scale);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 2.8;
    context.strokeStyle = SIGNATURE_INK;
  }, [isOpen, clientName]);

  if (!isOpen) return null;

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const point = getPoint(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineTo(point.x + 0.1, point.y + 0.1);
    context.stroke();
    setHasStroke(true);
    setError('');
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    event.preventDefault();
    const point = getPoint(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clearDrawing = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    setError('');
  };

  const buildTypedSignature = async (): Promise<string> => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 220;
    const context = canvas.getContext('2d');
    if (!context) return '';
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = SIGNATURE_INK;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = 'italic 104px "Geist", Georgia, serif';
    context.fillText(typedName.trim(), canvas.width / 2, canvas.height / 2, canvas.width - 48);
    return canvas.toDataURL('image/png');
  };

  const handleSave = async () => {
    if (mode === 'draw' && !hasStroke) {
      setError('Draw or type your signature.');
      return;
    }
    if (mode === 'type' && !typedName.trim()) {
      setError('Enter your name.');
      return;
    }

    const imageDataUrl =
      mode === 'draw'
        ? canvasRef.current?.toDataURL('image/png') ?? ''
        : await buildTypedSignature();

    if (!imageDataUrl) {
      setError('Could not save signature.');
      return;
    }
    onSave(imageDataUrl);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="esignature-title"
        aria-describedby="esignature-description"
        className="w-full max-w-lg rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white p-6 dark:bg-[#111827] shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="esignature-title"
              className="text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Add E-Signature
            </h2>
            <p
              id="esignature-description"
              className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]"
            >
              For {clientName || 'this quote'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close e-signature dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--ap-radius-md,8px)] text-[#475569] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="group"
          aria-label="Signature method"
          className="mt-4 grid grid-cols-2 gap-1 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-1"
        >
          <button
            type="button"
            onClick={() => {
              setMode('draw');
              setError('');
            }}
            aria-pressed={mode === 'draw'}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-[var(--ap-radius-sm,4px)] text-xs font-semibold cursor-pointer ${
              mode === 'draw'
                ? 'bg-[var(--ap-primary,#0F766E)] text-white'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Draw
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('type');
              setError('');
            }}
            aria-pressed={mode === 'type'}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-[var(--ap-radius-sm,4px)] text-xs font-semibold cursor-pointer ${
              mode === 'type'
                ? 'bg-[var(--ap-primary,#0F766E)] text-white'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            Type
          </button>
        </div>

        {mode === 'draw' ? (
          <div className="mt-4">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-label="Draw your signature here"
              className="h-40 w-full touch-none rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#F8FAFC] cursor-crosshair"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Sign in the box above.
              </p>
              <button
                type="button"
                onClick={clearDrawing}
                className="h-9 px-3 rounded-[var(--ap-radius-md,8px)] text-xs font-medium text-[#0F766E] hover:bg-[#F1F5F9] dark:text-[#2DD4BF] dark:hover:bg-[#1F2937] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        ) : (
          <label className="mt-4 block">
            <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              Full name
            </span>
            <input
              type="text"
              value={typedName}
              onChange={(event) => {
                setTypedName(event.target.value);
                setError('');
              }}
              className="mt-1 h-11 w-full rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white px-3 text-sm text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC] focus:border-[var(--ap-primary,#0F766E)] focus:outline-none"
            />
            <span
              aria-hidden="true"
              className="mt-3 block h-20 border-b border-[#E2E8F0] dark:border-[#1F2937] text-center text-3xl italic leading-[4.5rem] text-[#0F766E] dark:text-[#2DD4BF]"
            >
              {typedName || ' '}
            </span>
          </label>
        )}

        {error && (
          <p
            role="alert"
            className="mt-3 border-l-2 border-[#DC2626] pl-3 text-xs text-[#DC2626] dark:text-[#F87171]"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] px-4 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-10 rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] hover:bg-[var(--ap-primary-hover,#115E59)] px-4 text-xs font-semibold text-white cursor-pointer"
          >
            Save Signature
          </button>
        </div>
      </div>
    </div>
  );
};
