import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, RotateCcw, Save, X } from 'lucide-react';
import type { KeepsakeData } from '../types/keepsake.ts';
import { resolveAssetUrl } from '../utils/duration.ts';

interface EditorDrawerProps {
  isOpen: boolean;
  data: KeepsakeData;
  onClose: () => void;
  onSaved: (updated: KeepsakeData) => void;
}

const DEFAULT_HERO_URL = '/src/assets/images/usagi_hero_picnic_1797327741613.jpg';
const DEFAULT_ART_URL = '/src/assets/images/couple_default_photo_1797327740415.jpg';

export function EditorDrawer({ isOpen, data, onClose, onSaved }: EditorDrawerProps) {
  const [draft, setDraft] = useState<KeepsakeData>(data);
  const [pendingHeroDataUrl, setPendingHeroDataUrl] = useState<string | null>(null);
  const [pendingPhotoDataUrl, setPendingPhotoDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(data);
      setPendingHeroDataUrl(null);
      setPendingPhotoDataUrl(null);
      setStatusMessage(null);
    }
  }, [isOpen, data]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileSelected = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'hero' | 'couple',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setStatusMessage({ type: 'error', text: 'Please choose an image smaller than 8 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const resultUrl = reader.result;
        if (target === 'hero') {
          setPendingHeroDataUrl(resultUrl);
          setDraft((prev) => ({ ...prev, heroImageUrl: resultUrl }));
        } else {
          setPendingPhotoDataUrl(resultUrl);
          setDraft((prev) => ({ ...prev, photoUrl: resultUrl }));
        }
        setStatusMessage(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNoteChange = (index: number, field: 'title' | 'detail', value: string) => {
    setDraft((prev) => {
      const nextNotes = prev.littleNotes.map((note, idx) =>
        idx === index ? { ...note, [field]: value } : note,
      );
      return { ...prev, littleNotes: nextNotes };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    try {
      const payload = {
        ...draft,
        heroImageDataUrl: pendingHeroDataUrl ?? undefined,
        photoDataUrl: pendingPhotoDataUrl ?? undefined,
      };
      const res = await fetch('/api/keepsake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Could not save changes.');
      }
      onSaved(result as KeepsakeData);
      setPendingHeroDataUrl(null);
      setPendingPhotoDataUrl(null);
      setStatusMessage({
        type: 'success',
        text: 'Saved to your project. When you publish, your lover will see these updates in read-only mode.',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save changes.';
      setStatusMessage({ type: 'error', text: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit keepsake details"
      className="fixed inset-0 z-50 flex justify-end bg-[#3D2B24]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-[#E8D9BC] bg-[#FFFDF7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8D9BC] bg-[#FFF8E1] px-6 py-4">
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#3D2B24]">
              Edit Keepsake
            </h2>
            <p className="text-xs text-[#765D52]">
              Only visible here in the editor. Hidden automatically when published.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8D9BC] bg-[#FFFDF7] text-[#3D2B24] transition-colors hover:bg-[#FEF0B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#3D2B24]">Header &amp; Anniversary Date</h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-medium text-[#3D2B24]">Couple Names</span>
                <input
                  type="text"
                  value={draft.coupleNames}
                  onChange={(e) => setDraft({ ...draft, coupleNames: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-[#3D2B24]">Together Since</span>
                <input
                  type="date"
                  value={draft.startDate}
                  onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                />
              </label>
            </div>

            <label className="block text-sm">
              <span className="font-medium text-[#3D2B24]">Hero Headline</span>
              <input
                type="text"
                value={draft.heroHeadline}
                onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-[#3D2B24]">Hero Subtitle</span>
              <textarea
                rows={2}
                value={draft.heroSubtitle}
                onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-4 border-t border-[#E8D9BC] pt-6">
            <h3 className="text-sm font-semibold text-[#3D2B24]">First Bunny Picture (Hero)</h3>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={heroFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => handleFileSelected(e, 'hero')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => heroFileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-4 py-2 text-sm font-semibold text-[#3D2B24] transition-colors hover:bg-[#EBB32B] whitespace-nowrap"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Upload Hero Picture</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPendingHeroDataUrl(null);
                  setDraft({ ...draft, heroImageUrl: DEFAULT_HERO_URL });
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8D9BC] bg-[#FFF8E1] px-4 py-2 text-sm font-medium text-[#3D2B24] transition-colors hover:bg-[#FEF0B8] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Use Usagi Picnic</span>
              </button>
            </div>

            {draft.heroImageUrl && (
              <img
                src={resolveAssetUrl(draft.heroImageUrl)}
                alt="Selected hero preview"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full max-w-xs rounded-xl border border-[#E8D9BC] object-cover"
              />
            )}
          </div>

          <div className="space-y-4 border-t border-[#E8D9BC] pt-6">
            <h3 className="text-sm font-semibold text-[#3D2B24]">Photo of Us Together</h3>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => handleFileSelected(e, 'couple')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-4 py-2 text-sm font-semibold text-[#3D2B24] transition-colors hover:bg-[#EBB32B] whitespace-nowrap"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Upload Photo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPendingPhotoDataUrl(null);
                  setDraft({ ...draft, photoUrl: DEFAULT_ART_URL });
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8D9BC] bg-[#FFF8E1] px-4 py-2 text-sm font-medium text-[#3D2B24] transition-colors hover:bg-[#FEF0B8] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Use Bunny Art</span>
              </button>
            </div>

            {draft.photoUrl && (
              <img
                src={resolveAssetUrl(draft.photoUrl)}
                alt="Selected couple preview"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full max-w-xs rounded-xl border border-[#E8D9BC] object-cover"
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-medium text-[#3D2B24]">Photo Caption</span>
                <input
                  type="text"
                  value={draft.photoCaption}
                  onChange={(e) => setDraft({ ...draft, photoCaption: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-[#3D2B24]">Photo Date Label</span>
                <input
                  type="text"
                  value={draft.photoDate}
                  onChange={(e) => setDraft({ ...draft, photoDate: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                />
              </label>
            </div>
          </div>

          <div className="space-y-4 border-t border-[#E8D9BC] pt-6">
            <h3 className="text-sm font-semibold text-[#3D2B24]">Love Letter</h3>

            <label className="block text-sm">
              <span className="font-medium text-[#3D2B24]">Greeting</span>
              <input
                type="text"
                value={draft.letterGreeting}
                onChange={(e) => setDraft({ ...draft, letterGreeting: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-[#3D2B24]">Letter Body</span>
              <textarea
                rows={7}
                value={draft.letterBody}
                onChange={(e) => setDraft({ ...draft, letterBody: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2.5 text-sm leading-relaxed text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-medium text-[#3D2B24]">Closing</span>
                <input
                  type="text"
                  value={draft.letterClosing}
                  onChange={(e) => setDraft({ ...draft, letterClosing: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-[#3D2B24]">Signature</span>
                <input
                  type="text"
                  value={draft.letterSignature}
                  onChange={(e) => setDraft({ ...draft, letterSignature: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3.5 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                />
              </label>
            </div>
          </div>

          <div className="space-y-4 border-t border-[#E8D9BC] pt-6">
            <h3 className="text-sm font-semibold text-[#3D2B24]">Sweet Notes</h3>
            {draft.littleNotes.map((note, index) => (
              <div key={index} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="text-xs font-medium text-[#765D52]">Note {index + 1} Title</span>
                  <input
                    type="text"
                    value={note.title}
                    onChange={(e) => handleNoteChange(index, 'title', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-xs font-medium text-[#765D52]">Detail</span>
                  <input
                    type="text"
                    value={note.detail}
                    onChange={(e) => handleNoteChange(index, 'detail', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E8D9BC] bg-[#FFF8E1]/60 px-3 py-2 text-sm text-[#3D2B24] focus:border-[#D99B16] focus:outline-none"
                  />
                </label>
              </div>
            ))}
          </div>

          {statusMessage && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                statusMessage.type === 'success'
                  ? 'border-[#D4B46A] bg-[#FFF8E1] text-[#3D2B24]'
                  : 'border-[#E6A4B4] bg-[#FDE2EA]/60 text-[#3D2B24]'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B97349]" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C24163]" aria-hidden="true" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-[#E8D9BC] bg-[#FFFDF7] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E8D9BC] bg-[#FFF8E1] px-4 py-2.5 text-sm font-medium text-[#3D2B24] transition-colors hover:bg-[#FEF0B8] whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-5 py-2.5 text-sm font-semibold text-[#3D2B24] transition-colors hover:bg-[#EBB32B] disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
