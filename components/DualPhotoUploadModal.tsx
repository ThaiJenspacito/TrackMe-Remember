'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  RotateCw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  DosageForm,
  GeminiScanAnalysis,
  SupplementItem,
  TimeSlotId,
  WeekdayIndex,
} from '@/types/supplement';
import {
  ALL_WEEKDAYS,
  SLOT_BY_ID,
  TIME_SLOTS,
  VALID_DOSAGE_FORMS,
  WEEKDAY_OPTIONS,
  toggleWeekdayInSchedule,
} from '@/lib/supplement-engine';

interface DualPhotoUploadModalProps {
  open: boolean;
  onClose: () => void;
  existingSupplements: SupplementItem[];
  onAddSupplement: (item: SupplementItem) => void;
}

type ModalStep = 'front' | 'back' | 'analyzing' | 'preview' | 'manual';

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

async function imageUrlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Beispielfoto konnte nicht geladen werden.');
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Konvertierung fehlgeschlagen.'));
    reader.readAsDataURL(blob);
  });
}

export default function DualPhotoUploadModal({
  open,
  onClose,
  existingSupplements,
  onAddSupplement,
}: DualPhotoUploadModalProps) {
  const [step, setStep] = useState<ModalStep>('front');
  const [frontPhoto, setFrontPhoto] = useState<string | null>(null);
  const [backPhoto, setBackPhoto] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  // Editable preview state
  const [preview, setPreview] = useState<GeminiScanAnalysis | null>(null);
  const [editName, setEditName] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editDosage, setEditDosage] = useState('');
  const [editForm, setEditForm] = useState<DosageForm>('Kapsel');
  const [editSlot, setEditSlot] = useState<TimeSlotId>('breakfast');
  const [editTime, setEditTime] = useState('08:15');
  const [editDaysOfWeek, setEditDaysOfWeek] = useState<WeekdayIndex[]>([...ALL_WEEKDAYS]);

  // Manual entry fallback fields
  const [manualName, setManualName] = useState('');
  const [manualBrand, setManualBrand] = useState('');
  const [manualForm, setManualForm] = useState<DosageForm>('Kapsel');
  const [manualDosage, setManualDosage] = useState('');
  const [manualIngredients, setManualIngredients] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const resetAll = () => {
    setStep('front');
    setFrontPhoto(null);
    setBackPhoto(null);
    setErrorMsg(null);
    setPreview(null);
    setEditDaysOfWeek([...ALL_WEEKDAYS]);
    setManualName('');
    setManualBrand('');
    setManualDosage('');
    setManualIngredients('');
    setManualForm('Kapsel');
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const populatePreview = (analysis: GeminiScanAnalysis) => {
    setPreview(analysis);
    setEditName(analysis.name);
    setEditBrand(analysis.brand);
    setEditDosage(analysis.dosagePerServing);
    setEditForm(analysis.dosageForm);
    setEditSlot(analysis.recommendedSlot);
    setEditTime(analysis.recommendedTime);
    setStep('preview');
  };

  const handleFrontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await fileToDataUrl(file);
      setFrontPhoto(dataUrl);
    } catch {
      setErrorMsg('Vorderseiten-Foto konnte nicht geladen werden.');
    }
  };

  const handleBackUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await fileToDataUrl(file);
      setBackPhoto(dataUrl);
    } catch {
      setErrorMsg('Rückseiten-Foto konnte nicht geladen werden.');
    }
  };

  const handleLoadSamplePhotos = async () => {
    setErrorMsg(null);
    setLoadingSample(true);
    try {
      const [frontData, backData] = await Promise.all([
        imageUrlToDataUrl('/images/sample-omega3-front.jpg'),
        imageUrlToDataUrl('/images/sample-omega3-back.jpg'),
      ]);
      setFrontPhoto(frontData);
      setBackPhoto(backData);
      setStep('back');
    } catch {
      setErrorMsg('Beispielfotos konnten nicht geladen werden.');
    } finally {
      setLoadingSample(false);
    }
  };

  const runVisionAnalysis = async () => {
    if (!frontPhoto || !backPhoto) {
      setErrorMsg('Bitte lade zuerst Vorder- und Rückseite hoch.');
      return;
    }
    setErrorMsg(null);
    setStep('analyzing');
    try {
      const res = await fetch('/api/analyze-supplement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          frontImageBase64: frontPhoto,
          backImageBase64: backPhoto,
          existingSupplements,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Analyse fehlgeschlagen.');
      }
      populatePreview(data.analysis as GeminiScanAnalysis);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Die KI-Analyse konnte nicht abgeschlossen werden.'
      );
      setStep('back');
    }
  };

  const handleManualOptimize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) {
      setErrorMsg('Bitte gib den Namen des Supplements ein.');
      return;
    }
    setErrorMsg(null);
    setManualSubmitting(true);
    try {
      const res = await fetch('/api/analyze-supplement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          existingSupplements,
          manualMode: {
            name: manualName.trim(),
            brand: manualBrand.trim() || 'Eigener Eintrag',
            dosageForm: manualForm,
            dosagePerServing: manualDosage.trim() || `1 ${manualForm}`,
            ingredientsText: manualIngredients.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Zeitplan-Optimierung fehlgeschlagen.');
      }
      populatePreview(data.analysis as GeminiScanAnalysis);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Zeitplan konnte nicht berechnet werden.'
      );
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleSaveSupplement = () => {
    if (!preview) return;
    if (!editName.trim()) {
      setErrorMsg('Bitte gib einen Produktnamen an.');
      return;
    }
    const newItem: SupplementItem = {
      id: `supp-${Date.now()}`,
      name: editName.trim(),
      brand: editBrand.trim() || preview.brand,
      dosageForm: editForm,
      dosagePerServing: editDosage.trim() || preview.dosagePerServing,
      servingInstruction: preview.servingInstruction,
      ingredients: preview.ingredients,
      additives: preview.additives,
      timeSlot: editSlot,
      recommendedTime: editTime || SLOT_BY_ID[editSlot].defaultTime,
      daysOfWeek: editDaysOfWeek,
      whyThisTime: preview.whyThisTime,
      conflictResolution: preview.conflictResolution ?? null,
      synergies: preview.synergies,
      reminderEnabled: true,
      accentTone: preview.conflictResolution ? 'amber' : preview.accentTone,
      frontPhotoDataUrl: frontPhoto ?? undefined,
      backPhotoDataUrl: backPhoto ?? undefined,
      createdAt: new Date().toISOString(),
    };
    onAddSupplement(newItem);
    handleClose();
  };

  const isFlipped = step === 'back';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="scan-modal-title"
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
            {/* Grab Handle */}
            <div aria-hidden="true" className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-2.5 shrink-0" />

            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 pt-3 pb-3 border-b border-white/[0.08] shrink-0">
              <div>
                <p className="text-[11px] font-medium text-cyan-300">
                  {step === 'front' && 'Schritt 1 von 2 · Vorderseite'}
                  {step === 'back' && 'Schritt 2 von 2 · Nährwerttabelle'}
                  {step === 'analyzing' && 'Gemini Vision + Chronobiologie'}
                  {step === 'preview' && 'KI-Ergebnis & Feinanpassung'}
                  {step === 'manual' && 'Manuelle Eingabe'}
                </p>
                <h2
                  id="scan-modal-title"
                  className="font-display text-base font-bold text-white mt-0.5"
                >
                  Supplement hinzufügen
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Scan-Dialog schließen"
                className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto phone-scroll px-5 py-4 space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-2xl bg-amber-500/12 border border-amber-400/30 p-3 flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* STEP 1 & 2: 3D FLIP CARD FOR FRONT & BACK PHOTO UPLOAD */}
              {(step === 'front' || step === 'back') && (
                <div className="space-y-4">
                  {/* Segmented Side Switcher */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setStep('front')}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                        step === 'front'
                          ? 'bg-emerald-500 text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <span>1. Vorderseite</span>
                      {frontPhoto && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep('back')}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                        step === 'back'
                          ? 'bg-cyan-500 text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <span>2. Rückseite</span>
                      {backPhoto && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  </div>

                  {/* 3D Flip Stage */}
                  <div className="perspective-1000 w-full">
                    <motion.div
                      animate={{ rotateY: isFlipped ? 180 : 0 }}
                      transition={{ type: 'spring', stiffness: 170, damping: 22 }}
                      className="preserve-3d relative w-full min-h-[296px]"
                    >
                      {/* FRONT FACE */}
                      <div className="backface-hidden absolute inset-0 rounded-[26px] bg-gradient-to-b from-[#131D33]/90 to-[#0B1221]/95 border border-emerald-400/25 p-4 flex flex-col justify-between shadow-[0_20px_44px_-16px_rgba(0,0,0,0.8)]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-emerald-300">
                            Foto 1 · Produkt-Vorderseite
                          </span>
                          <span className="text-[11px] text-slate-400">Name · Marke · Form</span>
                        </div>

                        <div className="relative my-3 flex-1 min-h-[168px] rounded-2xl border border-dashed border-white/[0.16] bg-[#070B14]/70 overflow-hidden flex flex-col items-center justify-center text-center">
                          {frontPhoto ? (
                            <img
                              src={frontPhoto}
                              alt="Hochgeladene Supplement-Vorderseite"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="p-3 flex flex-col items-center">
                              <div className="h-12 w-12 rounded-2xl bg-emerald-500/12 border border-emerald-400/25 flex items-center justify-center text-emerald-300 mb-2.5">
                                <Camera className="h-5 w-5" aria-hidden="true" />
                              </div>
                              <p className="text-xs font-medium text-slate-200">
                                Vorderseite fotografieren oder wählen
                              </p>
                              <p className="text-[11px] text-slate-400 mt-1 max-w-[230px]">
                                Erkennt Produktname, Marke und Darreichungsform automatisch.
                              </p>
                            </div>
                          )}
                        </div>

                        <input
                          ref={frontInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleFrontUpload}
                          className="sr-only"
                          aria-label="Foto der Vorderseite hochladen"
                        />

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => frontInputRef.current?.click()}
                            className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white border border-white/[0.12] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Upload className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                            <span>{frontPhoto ? 'Neu wählen' : 'Foto wählen'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setStep('back')}
                            disabled={!frontPhoto}
                            className="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-950 flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                          >
                            <span>Zur Rückseite</span>
                            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* BACK FACE (Rotated 180deg) */}
                      <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-[26px] bg-gradient-to-b from-[#112036]/90 to-[#0B1221]/95 border border-cyan-400/25 p-4 flex flex-col justify-between shadow-[0_20px_44px_-16px_rgba(0,0,0,0.8)]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-cyan-300">
                            Foto 2 · Rückseite &amp; Nährwerte
                          </span>
                          <span className="text-[11px] text-slate-400">Wirkstoffe · Dosierung</span>
                        </div>

                        <div className="relative my-3 flex-1 min-h-[168px] rounded-2xl border border-dashed border-white/[0.16] bg-[#070B14]/70 overflow-hidden flex flex-col items-center justify-center text-center">
                          {backPhoto ? (
                            <img
                              src={backPhoto}
                              alt="Hochgeladene Supplement-Rückseite mit Nährwerttabelle"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="p-3 flex flex-col items-center">
                              <div className="h-12 w-12 rounded-2xl bg-cyan-500/12 border border-cyan-400/25 flex items-center justify-center text-cyan-300 mb-2.5">
                                <ImagePlus className="h-5 w-5" aria-hidden="true" />
                              </div>
                              <p className="text-xs font-medium text-slate-200">
                                Nährwerttabelle &amp; Zutaten erfassen
                              </p>
                              <p className="text-[11px] text-slate-400 mt-1 max-w-[235px]">
                                Extrahiert alle Wirkstoffe, Dosierungen und prüft Interaktionen.
                              </p>
                            </div>
                          )}
                        </div>

                        <input
                          ref={backInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleBackUpload}
                          className="sr-only"
                          aria-label="Foto der Rückseite hochladen"
                        />

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => backInputRef.current?.click()}
                            className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white border border-white/[0.12] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Upload className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                            <span>{backPhoto ? 'Neu wählen' : 'Foto wählen'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={runVisionAnalysis}
                            disabled={!frontPhoto || !backPhoto}
                            className="flex-1 min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-400 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-950 flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                          >
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                            <span>KI analysieren</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Quick Test Demo Photos & Manual Option */}
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-200">
                          Kein Fläschchen griffbereit?
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Lade Studio-Beispielfotos (Nordic Bio Omega-3) für den echten Gemini-Scan.
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleLoadSamplePhotos}
                        disabled={loadingSample}
                        className="min-h-[44px] px-3 rounded-xl bg-cyan-500/14 hover:bg-cyan-500/22 border border-cyan-400/30 text-xs font-medium text-cyan-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        {loadingSample ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Omega-3 Beispiel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setStep('manual');
                        }}
                        className="min-h-[44px] px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <span>Manuell eingeben</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP: ANALYZING */}
              {step === 'analyzing' && (
                <div className="py-12 flex flex-col items-center text-center space-y-4">
                  <div className="relative h-20 w-20 rounded-3xl bg-emerald-500/12 border border-emerald-400/30 flex items-center justify-center">
                    <Loader2 className="h-9 w-9 text-cyan-300 animate-spin" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5 max-w-[290px]">
                    <h3 className="font-display text-base font-semibold text-white">
                      Analysiere Etikett &amp; Chronobiologie…
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Gemini Vision liest Wirkstoffe und Dosierungen aus und prüft Synergien sowie Konflikte mit deinen {existingSupplements.length} bestehenden Supplements.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP: MANUAL ENTRY */}
              {step === 'manual' && (
                <form onSubmit={handleManualOptimize} className="space-y-3.5">
                  <div>
                    <label htmlFor="manual-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Produktname *
                    </label>
                    <input
                      id="manual-name"
                      type="text"
                      required
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="z. B. Zinkbisglycinat 25 mg"
                      className="w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="manual-brand" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Marke
                      </label>
                      <input
                        id="manual-brand"
                        type="text"
                        value={manualBrand}
                        onChange={(e) => setManualBrand(e.target.value)}
                        placeholder="z. B. Pure Labs"
                        className="w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label htmlFor="manual-form" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Darreichungsform
                      </label>
                      <select
                        id="manual-form"
                        value={manualForm}
                        onChange={(e) => setManualForm(e.target.value as DosageForm)}
                        className="w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                      >
                        {VALID_DOSAGE_FORMS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="manual-dosage" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Dosierung pro Portion
                    </label>
                    <input
                      id="manual-dosage"
                      type="text"
                      value={manualDosage}
                      onChange={(e) => setManualDosage(e.target.value)}
                      placeholder="z. B. 1 Kapsel (25 mg Zink)"
                      className="w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label htmlFor="manual-ingredients" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Wirkstoffe (kommagetrennt)
                    </label>
                    <input
                      id="manual-ingredients"
                      type="text"
                      value={manualIngredients}
                      onChange={(e) => setManualIngredients(e.target.value)}
                      placeholder="z. B. Zink 25 mg, Vitamin B6 2 mg"
                      className="w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep('front')}
                      className="min-h-[46px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Foto-Scan</span>
                    </button>
                    <button
                      type="submit"
                      disabled={manualSubmitting}
                      className="flex-1 min-h-[46px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-semibold text-slate-950 flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                    >
                      {manualSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Optimalen Zeitpunkt berechnen</span>
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 3: EDITABLE 3D PREVIEW CARD */}
              {step === 'preview' && preview && (
                <div className="space-y-4">
                  {/* 3D Preview Card */}
                  <div className="rounded-[24px] bg-gradient-to-br from-[#111C33] via-[#0D1527] to-[#08101E] border border-emerald-400/30 p-4 shadow-[0_22px_46px_-14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)] space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Optimierter Vorschlag</span>
                      </span>
                      <span className="font-mono tabular-nums text-xs text-cyan-300">
                        {SLOT_BY_ID[editSlot]?.label} · {editTime} Uhr
                      </span>
                    </div>

                    {/* Editable Fields */}
                    <div className="space-y-2.5">
                      <div>
                        <label htmlFor="edit-name" className="block text-[11px] text-slate-400 mb-1">
                          Produktname
                        </label>
                        <input
                          id="edit-name"
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full min-h-[42px] rounded-xl bg-[#070B14]/85 border border-white/[0.12] px-3 text-sm font-medium text-white focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="edit-brand" className="block text-[11px] text-slate-400 mb-1">
                            Marke
                          </label>
                          <input
                            id="edit-brand"
                            type="text"
                            value={editBrand}
                            onChange={(e) => setEditBrand(e.target.value)}
                            className="w-full min-h-[42px] rounded-xl bg-[#070B14]/85 border border-white/[0.12] px-3 text-xs text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                        <div>
                          <label htmlFor="edit-form" className="block text-[11px] text-slate-400 mb-1">
                            Form
                          </label>
                          <select
                            id="edit-form"
                            value={editForm}
                            onChange={(e) => setEditForm(e.target.value as DosageForm)}
                            className="w-full min-h-[42px] rounded-xl bg-[#070B14]/85 border border-white/[0.12] px-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                          >
                            {VALID_DOSAGE_FORMS.map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="edit-dosage" className="block text-[11px] text-slate-400 mb-1">
                          Dosierung pro Portion
                        </label>
                        <input
                          id="edit-dosage"
                          type="text"
                          value={editDosage}
                          onChange={(e) => setEditDosage(e.target.value)}
                          className="w-full min-h-[42px] rounded-xl bg-[#070B14]/85 border border-white/[0.12] px-3 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="edit-slot" className="block text-[11px] text-slate-400 mb-1">
                            Zeitfenster
                          </label>
                          <select
                            id="edit-slot"
                            value={editSlot}
                            onChange={(e) => {
                              const nextSlot = e.target.value as TimeSlotId;
                              setEditSlot(nextSlot);
                              setEditTime(SLOT_BY_ID[nextSlot].defaultTime);
                            }}
                            className="w-full min-h-[42px] rounded-xl bg-[#070B14]/85 border border-white/[0.12] px-2.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                          >
                            {TIME_SLOTS.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="edit-time" className="block text-[11px] text-slate-400 mb-1">
                            Uhrzeit
                          </label>
                          <input
                            id="edit-time"
                            type="time"
                            value={editTime}
                            onChange={(e) => setEditTime(e.target.value)}
                            className="w-full min-h-[42px] rounded-xl bg-[#070B14]/85 border border-white/[0.12] px-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                      </div>

                      {/* Weekday Selector (daysOfWeek) */}
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Einnahme-Wochentage</span>
                          <button
                            type="button"
                            onClick={() => setEditDaysOfWeek([...ALL_WEEKDAYS])}
                            className="text-[10px] text-cyan-300 hover:underline"
                          >
                            Täglich
                          </button>
                        </div>
                        <div
                          role="group"
                          aria-label="Wochentage auswählen"
                          className="grid grid-cols-7 gap-1"
                        >
                          {WEEKDAY_OPTIONS.map((day) => {
                            const active = editDaysOfWeek.includes(day.id);
                            return (
                              <button
                                key={`scan-day-${day.id}`}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setEditDaysOfWeek((prev) =>
                                    toggleWeekdayInSchedule(prev, day.id)
                                  )
                                }
                                className={`min-h-[34px] rounded-lg text-[10px] font-semibold transition-colors ${
                                  active
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'bg-[#070B14] border border-white/[0.1] text-slate-400 hover:text-white'
                                }`}
                              >
                                {day.short}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Extracted Ingredients */}
                    {preview.ingredients.length > 0 && (
                      <div className="pt-2.5 border-t border-white/[0.08] space-y-1 text-xs">
                        <p className="text-[11px] font-medium text-slate-400">
                          Erkannte Wirkstoffe
                        </p>
                        {preview.ingredients.slice(0, 5).map((ing, idx) => (
                          <div
                            key={`${ing.name}-${idx}`}
                            className="flex items-center justify-between gap-2 text-slate-200"
                          >
                            <span className="truncate">{ing.name}</span>
                            <span className="font-mono tabular-nums text-slate-300 shrink-0">
                              {ing.amount}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Chronobiology Explanation */}
                    <div className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3 space-y-2 text-xs leading-relaxed">
                      <p className="text-[11px] font-semibold text-cyan-300">
                        Warum diese Uhrzeit?
                      </p>
                      <p className="text-slate-200">{preview.whyThisTime}</p>
                      {preview.conflictResolution && (
                        <div className="rounded-xl bg-amber-500/12 border border-amber-400/25 p-2.5 text-amber-200 flex items-start gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{preview.conflictResolution.summary}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Save CTA */}
                  <div className="flex items-center gap-2 pb-2">
                    <button
                      type="button"
                      onClick={() => setStep('front')}
                      className="min-h-[48px] px-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-slate-200 whitespace-nowrap"
                    >
                      Zurück
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveSupplement}
                      className="flex-1 min-h-[48px] px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-[0_12px_28px_-8px_rgba(16,185,129,0.75)] whitespace-nowrap"
                    >
                      <Check className="h-4.5 w-4.5 stroke-[2.5]" aria-hidden="true" />
                      <span>Zum Plan hinzufügen</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
