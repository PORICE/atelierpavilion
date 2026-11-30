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

const SIGNATURE_INK = '#1E3A5F';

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
    context.font = 'italic 112px "Cormorant Garamond", Georgia, serif';
    context.fillText(typedName.trim(), canvas.width / 2, canvas.height / 2, canvas.width - 48);
    return canvas.toDataURL('image/png');
  };

  const handleSave = async () => {
    if (mode === 'draw' && !hasStroke) {
      setError('Draw your signature or switch to a typed signature.');
      return;
    }
    if (mode === 'type' && !typedName.trim()) {
      setError('Enter the name to use as your typed signature.');
      return;
    }

    const imageDataUrl =
      mode === 'draw'
        ? canvasRef.current?.toDataURL('image/png') ?? ''
        : await buildTypedSignature();

    if (!imageDataUrl) {
      setError('The signature could not be saved. Try again.');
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
        className="w-full max-w-lg rounded-sm border border-[#DCD3C6] dark:border-[#635B50] bg-[#FAF7F2] p-6 dark:bg-[#1C1A18]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="esignature-title"
              className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]"
            >
              Create e-signature
            </h2>
            <p
              id="esignature-description"
              className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]"
            >
              Saved for {clientName || 'this client'}. Add it to future quotations with one click.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close e-signature dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-[#635B50] hover:bg-[#EDE7DC] dark:text-[#DCD3C6] dark:hover:bg-[#37332E] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="group"
          aria-label="Signature method"
          className="mt-5 grid grid-cols-2 gap-1 border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#37332E] p-1"
        >
          <button
            type="button"
            onClick={() => {
              setMode('draw');
              setError('');
            }}
            aria-pressed={mode === 'draw'}
            className={`inline-flex h-11 items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${
              mode === 'draw'
                ? 'bg-[#1E3A5F] text-white'
                : 'text-[#4A443C] dark:text-[#DCD3C6] hover:text-[#191714] dark:hover:text-[#F2EEE7]'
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
            className={`inline-flex h-11 items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${
              mode === 'type'
                ? 'bg-[#1E3A5F] text-white'
                : 'text-[#4A443C] dark:text-[#DCD3C6] hover:text-[#191714] dark:hover:text-[#F2EEE7]'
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
              className="h-40 w-full touch-none border border-[#C9BFB2] dark:border-[#635B50] bg-[#FAF7F2] dark:bg-[#FBFAF8] cursor-crosshair"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
                Draw with a mouse, trackpad, or touchscreen.
              </p>
              <button
                type="button"
                onClick={clearDrawing}
                className="h-11 px-3 text-xs font-medium text-[#1E3A5F] hover:bg-[#EDE7DC] dark:text-[#A8CCF5] dark:hover:bg-[#37332E] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        ) : (
          <label className="mt-4 block">
            <span className="text-xs font-medium text-[#4A443C] dark:text-[#DCD3C6]">
              Typed signature
            </span>
            <input
              type="text"
              value={typedName}
              onChange={(event) => {
                setTypedName(event.target.value);
                setError('');
              }}
              className="mt-1 h-11 w-full border border-[#DCD3C6] dark:border-[#635B50] bg-[#FAF7F2] px-3 text-sm text-[#191714] dark:bg-[#2A2723] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
            />
            <span
              aria-hidden="true"
              className="mt-3 block h-20 border-b border-[#191714] dark:border-[#F2EEE7] text-center font-editorial text-4xl italic leading-[4.5rem] text-[#1E3A5F] dark:text-[#A8CCF5]"
            >
              {typedName || ' '}
            </span>
          </label>
        )}

        {error && (
          <p
            role="alert"
            className="mt-3 border-l-2 border-[#7A5D34] pl-3 text-xs text-[#5B4526] dark:text-[#D4B27C]"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 border border-[#DCD3C6] dark:border-[#635B50] px-4 text-xs font-medium text-[#4A443C] dark:text-[#DCD3C6] hover:bg-[#EDE7DC] dark:hover:bg-[#37332E] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-11 bg-[#1E3A5F] px-4 text-xs font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
          >
            Save e-signature
          </button>
        </div>
      </div>
    </div>
  );
};
