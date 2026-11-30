'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  Check,
  FileImage,
  Loader2,
  Plus,
  Sparkles,
  TestTube2,
  Trash2,
  X,
} from 'lucide-react';
import type { SupplementItem } from '@/types/supplement';
import {
  createSampleBloodworkReport,
  type BloodMarkerItem,
  type BloodMarkerStatus,
  type BloodworkReport,
} from '@/lib/bloodwork-engine';

interface BloodworkPhotoImportModalProps {
  open: boolean;
  onClose: () => void;
  existingSupplements: SupplementItem[];
  onSaveBloodwork: (report: BloodworkReport) => void;
}

type ModalStep = 'capture' | 'analyzing' | 'review';

export default function BloodworkPhotoImportModal({
  open,
  onClose,
  existingSupplements,
  onSaveBloodwork,
}: BloodworkPhotoImportModalProps) {
  const [step, setStep] = useState<ModalStep>('capture');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoMimeType, setPhotoMimeType] = useState<string>('image/jpeg');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftReport, setDraftReport] = useState<BloodworkReport | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setStep('capture');
    setPhotoDataUrl(null);
    setErrorMsg(null);
    setDraftReport(null);
    onClose();
  };

  const handleSelectPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setPhotoMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseSamplePhoto = async () => {
    setErrorMsg(null);
    try {
      const res = await fetch('/images/sample-bloodwork-report.jpg');
      if (!res.ok) throw new Error('Sample image missing');
      const blob = await res.blob();
      setPhotoMimeType(blob.type || 'image/jpeg');
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotoDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      // Direct fallback to editable sample report
      setDraftReport(createSampleBloodworkReport());
      setStep('review');
    }
  };

  const handleAnalyzePhoto = async () => {
    if (!photoDataUrl) return;
    setErrorMsg(null);
    setStep('analyzing');

    try {
      const response = await fetch('/api/analyze-bloodwork', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: photoDataUrl,
          mimeType: photoMimeType,
          existingSupplements: existingSupplements.map((s) => ({
            name: s.name,
            recommendedTime: s.recommendedTime,
            dosagePerServing: s.dosagePerServing,
          })),
        }),
      });

      const data = (await response.json()) as {
        report?: BloodworkReport;
        error?: string;
      };

      if (!response.ok || !data.report) {
        setErrorMsg(
          data.error ||
            'Der Laborbefund konnte nicht automatisch gelesen werden. Du kannst den Befund auch manuell bearbeiten.'
        );
        setStep('capture');
        return;
      }

      setDraftReport(data.report);
      setStep('review');
    } catch {
      setErrorMsg(
        'Netzwerkfehler bei der KI-Analyse. Bitte prüfe deine Verbindung oder nutze den manuellen Modus.'
      );
      setStep('capture');
    }
  };

  const handleOpenManualSample = () => {
    setErrorMsg(null);
    setDraftReport(createSampleBloodworkReport());
    setStep('review');
  };

  const updateMarker = (id: string, patch: Partial<BloodMarkerItem>) => {
    setDraftReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        markers: prev.markers.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      };
    });
  };

  const removeMarker = (id: string) => {
    setDraftReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        markers: prev.markers.filter((m) => m.id !== id),
      };
    });
  };

  const addEmptyMarker = () => {
    setDraftReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        markers: [
          ...prev.markers,
          {
            id: `marker-custom-${Date.now()}`,
            name: 'Neuer Blutwert',
            value: 0,
            unit: 'ng/ml',
            referenceRange: '30 – 80 ng/ml',
            status: 'optimal',
            supplementRecommendation:
              'Individuell erfasster Laborwert – regelmäßig kontrollieren.',
          },
        ],
      };
    });
  };

  const handleConfirmSave = () => {
    if (!draftReport || draftReport.markers.length === 0) return;
    onSaveBloodwork(draftReport);
    handleClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bloodwork-scan-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end justify-center"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="w-full max-h-[92%] rounded-t-[32px] bg-[#0B1222] border-t border-x border-white/[0.14] shadow-[0_-24px_64px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-2.5 shrink-0"
            />

            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-3 pb-3 border-b border-white/[0.08] shrink-0">
              <div>
                <p className="text-[11px] font-medium text-cyan-300 flex items-center gap-1.5">
                  <TestTube2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>KI-Laborbefund-Scanner</span>
                </p>
                <h2
                  id="bloodwork-scan-title"
                  className="font-display text-base font-bold text-white mt-0.5"
                >
                  Blutwerte per Foto importieren
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Blutwerte-Import schließen"
                className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto phone-scroll px-5 py-4 space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-2xl bg-amber-500/12 border border-amber-400/30 p-3 flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed"
                >
                  <AlertTriangle
                    className="h-4 w-4 text-amber-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* STEP 1: CAPTURE PHOTO */}
              {step === 'capture' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Fotografiere deinen Laborbefund oder lade ein Foto hoch. Die KI erkennt automatisch Werte wie Vitamin D, Ferritin, Magnesium, B12 oder hs-CRP und gleicht sie mit deinen Supplements ab.
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleSelectPhoto}
                    className="sr-only"
                    aria-label="Foto des Laborbefunds aufnehmen oder auswählen"
                  />

                  {/* Photo Preview Zone */}
                  <div className="rounded-[24px] bg-[#070B14]/85 border border-dashed border-white/[0.2] overflow-hidden">
                    {photoDataUrl ? (
                      <div className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoDataUrl}
                          alt="Hochgeladener Laborbefund"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-60 object-contain bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotoDataUrl(null)}
                          aria-label="Foto entfernen"
                          className="absolute top-2.5 right-2.5 min-h-[36px] min-w-[36px] rounded-xl bg-black/75 text-white flex items-center justify-center border border-white/20"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-10 px-4 flex flex-col items-center justify-center gap-2.5 text-center hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="h-12 w-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
                          <Camera className="h-6 w-6" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white">
                            Laborbefund fotografieren oder wählen
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            JPG, PNG oder Smartphone-Kamera
                          </p>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2.5">
                    {photoDataUrl ? (
                      <button
                        type="button"
                        onClick={handleAnalyzePhoto}
                        className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.75)]"
                      >
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        <span>Blutwerte per KI auslesen</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleUseSamplePhoto}
                        className="w-full min-h-[46px] rounded-2xl bg-cyan-500/14 hover:bg-cyan-500/24 border border-cyan-400/30 text-xs font-semibold text-cyan-200 flex items-center justify-center gap-2"
                      >
                        <FileImage className="h-4 w-4" aria-hidden="true" />
                        <span>Beispiel-Laborbefund-Foto laden</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleOpenManualSample}
                      className="w-full min-h-[42px] rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-xs font-medium text-slate-300"
                    >
                      Ohne Foto: Beispielwerte direkt bearbeiten
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed text-center">
                    Datenschutz: Dein Foto wird ausschließlich zur Texterkennung analysiert und nicht dauerhaft auf Servern gespeichert.
                  </p>
                </div>
              )}

              {/* STEP 2: ANALYZING */}
              {step === 'analyzing' && (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="h-14 w-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                    <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                  </div>
                  <p className="font-display text-sm font-semibold text-white">
                    Laborbefund wird analysiert…
                  </p>
                  <p className="text-xs text-slate-400 max-w-[260px] leading-relaxed">
                    Biomarker, Einheiten und Referenzbereiche werden erkannt und mit deinen Supplements abgeglichen.
                  </p>
                </div>
              )}

              {/* STEP 3: EDITABLE REVIEW */}
              {step === 'review' && draftReport && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-emerald-500/[0.08] border border-emerald-400/25 p-3 space-y-1">
                    <p className="text-xs font-semibold text-emerald-200">
                      {draftReport.markers.length} Blutwerte erkannt — prüfe &amp; passe bei Bedarf an
                    </p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {draftReport.summary}
                    </p>
                  </div>

                  {/* Lab metadata */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="lab-name-input"
                        className="block text-[11px] text-slate-400 mb-1"
                      >
                        Labor / Bezeichnung
                      </label>
                      <input
                        id="lab-name-input"
                        type="text"
                        value={draftReport.labName}
                        onChange={(e) =>
                          setDraftReport({ ...draftReport, labName: e.target.value })
                        }
                        className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="lab-date-input"
                        className="block text-[11px] text-slate-400 mb-1"
                      >
                        Befund-Datum
                      </label>
                      <input
                        id="lab-date-input"
                        type="date"
                        value={draftReport.labDate}
                        onChange={(e) =>
                          setDraftReport({ ...draftReport, labDate: e.target.value })
                        }
                        className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-2.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  {/* Editable Markers List */}
                  <div className="space-y-2.5">
                    {draftReport.markers.map((marker) => (
                      <div
                        key={marker.id}
                        className="rounded-2xl bg-[#070B14]/85 border border-white/[0.09] p-3 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            aria-label="Biomarker-Name"
                            value={marker.name}
                            onChange={(e) =>
                              updateMarker(marker.id, { name: e.target.value })
                            }
                            className="flex-1 min-h-[38px] rounded-xl bg-slate-950 border border-white/[0.1] px-2.5 text-xs font-semibold text-white focus:outline-none focus:border-cyan-400"
                          />
                          <button
                            type="button"
                            onClick={() => removeMarker(marker.id)}
                            aria-label={`${marker.name} entfernen`}
                            className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="number"
                            step="any"
                            aria-label="Messwert"
                            value={marker.value}
                            onChange={(e) =>
                              updateMarker(marker.id, {
                                value: Number(e.target.value) || 0,
                              })
                            }
                            className="min-h-[38px] rounded-xl bg-slate-950 border border-white/[0.1] px-2.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                          />
                          <input
                            type="text"
                            aria-label="Einheit"
                            value={marker.unit}
                            onChange={(e) =>
                              updateMarker(marker.id, { unit: e.target.value })
                            }
                            className="min-h-[38px] rounded-xl bg-slate-950 border border-white/[0.1] px-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
                          />
                          <select
                            aria-label="Status"
                            value={marker.status}
                            onChange={(e) =>
                              updateMarker(marker.id, {
                                status: e.target.value as BloodMarkerStatus,
                              })
                            }
                            className="min-h-[38px] rounded-xl bg-slate-950 border border-white/[0.1] px-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                          >
                            <option value="niedrig">Niedrig</option>
                            <option value="optimal">Optimal</option>
                            <option value="erhoeht">Erhöht</option>
                          </select>
                        </div>

                        <p className="text-[11px] text-slate-400 leading-snug">
                          Ref: {marker.referenceRange} · {marker.supplementRecommendation}
                        </p>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addEmptyMarker}
                    className="w-full min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-xs font-medium text-cyan-200 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Weiteren Blutwert hinzufügen</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmSave}
                    disabled={draftReport.markers.length === 0}
                    className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.75)]"
                  >
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                    <span>Blutwerte speichern &amp; auswerten</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
