import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Crosshair,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  KARACHI_AREAS,
  KARACHI_CENTER,
} from '../config/constants.js';
import { api } from '../config/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useIncidents } from '../context/IncidentContext.jsx';
import { fileToBase64, validateImageFile } from '../utils/format.js';
import { formatCoords, isInKarachiBounds } from '../utils/geo.js';
import AppShell from '../components/layout/AppShell.jsx';
import KarachiMap from '../components/map/KarachiMap.jsx';
import SeverityTag from '../components/common/SeverityTag.jsx';

const STEPS = ['Details', 'Location', 'Evidence', 'AI Review & Submit'];

export default function ReportIncidentPage() {
  const { isAuthenticated } = useAuth();
  const { incidents, submitIncident } = useIncidents();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(INCIDENT_CATEGORIES[0]);
  const [severity, setSeverity] = useState('Medium');

  const [area, setArea] = useState('Gulshan-e-Iqbal');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState(KARACHI_AREAS[0].lat);
  const [lng, setLng] = useState(KARACHI_AREAS[0].lng);
  const [locLoading, setLocLoading] = useState(false);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState(null);

  const [dupLoading, setDupLoading] = useState(false);
  const [duplicates, setDuplicates] = useState([]);
  const [dupAiNote, setDupAiNote] = useState(null);
  const [selectedDuplicateId, setSelectedDuplicateId] = useState(null);
  const [confirmedSeparate, setConfirmedSeparate] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        if (!isInKarachiBounds(nextLat, nextLng)) {
          toast.error('Detected coordinates are outside Karachi bounds. Please pin your location manually.');
        } else {
          setLat(nextLat);
          setLng(nextLng);
          toast.success('Current location pinned.');
        }
        setLocLoading(false);
      },
      () => {
        toast.error('Location permission denied. You can click directly on the map.');
        setLocLoading(false);
      },
      { timeout: 10000 }
    );
  };

  const handleAreaChange = (areaName) => {
    setArea(areaName);
    const match = KARACHI_AREAS.find((a) => a.name === areaName);
    if (match) {
      setLat(match.lat);
      setLng(match.lng);
    }
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview('');
  };

  const runReviewChecks = async () => {
    setAiError('');
    setAiLoading(true);
    setDupLoading(true);

    try {
      let imagePayload = null;
      if (imageFile) {
        const base64 = await fileToBase64(imageFile);
        imagePayload = { data: base64, mime_type: imageFile.type };
      }

      const [analysisRes, dupRes] = await Promise.allSettled([
        api.post('/ai/analyze-incident', {
          title,
          description,
          category,
          severity,
          address: address || area,
          image: imagePayload,
        }),
        api.post('/ai/detect-duplicate', {
          title,
          description,
          category,
          address: address || area,
          latitude: lat,
          longitude: lng,
          useAi: false,
          existingIncidents: incidents.slice(0, 100),
        }),
      ]);

      if (analysisRes.status === 'fulfilled' && analysisRes.value?.data?.analysis) {
        setAiAnalysis(analysisRes.value.data.analysis);
      } else {
        setAiAnalysis(null);
        setAiError(
          analysisRes.reason?.message || 'AI analysis is currently unavailable. You can still submit manually.'
        );
      }

      if (dupRes.status === 'fulfilled') {
        setDuplicates(dupRes.value?.data?.matches || []);
        setDupAiNote(dupRes.value?.data?.aiAssessment || null);
      }
    } catch (err) {
      setAiError(err.message || 'Could not complete pre-submission checks.');
    } finally {
      setAiLoading(false);
      setDupLoading(false);
    }
  };

  const goNext = () => {
    if (step === 0) {
      if (title.trim().length < 4) {
        toast.error('Please enter a concise title (at least 4 characters).');
        return;
      }
      if (description.trim().length < 10) {
        toast.error('Please describe the problem in at least 10 characters.');
        return;
      }
    }

    if (step === 1) {
      if (address.trim().length < 3) {
        toast.error('Please enter a street address, landmark, or block name.');
        return;
      }
      if (!isInKarachiBounds(lat, lng)) {
        toast.error('Coordinates must fall within Karachi boundaries.');
        return;
      }
    }

    const nextStep = Math.min(STEPS.length - 1, step + 1);
    setStep(nextStep);
    if (nextStep === 3) {
      runReviewChecks();
    }
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in first to submit a report.');
      navigate('/login');
      return;
    }

    if (duplicates.length > 0 && !confirmedSeparate) {
      toast.error('Please confirm whether this is a separate incident before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitIncident(
        {
          title,
          description,
          category,
          severity,
          area,
          address,
          latitude: lat,
          longitude: lng,
          ai_detected_category: aiAnalysis?.category || null,
          ai_severity: aiAnalysis?.severity || null,
          ai_summary: aiAnalysis?.summary || null,
          ai_suggested_action: aiAnalysis?.suggested_action || null,
          ai_confidence: aiAnalysis?.confidence ?? null,
          possible_duplicate_of: selectedDuplicateId,
        },
        imageFile
      );

      toast.success('Incident submitted successfully.');
      navigate(`/incidents/${created.id}`);
    } catch (err) {
      toast.error(err.message || 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Report a Water Problem"
      subtitle="Submit location-accurate incident details with optional evidence photo and AI triage review."
    >
      {!isAuthenticated ? (
        <div className="p-4 rounded-xl bg-amber-500/[0.08] border border-amber-400/25 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-slate-200">
            You can fill out this report and run checks now, and sign in to save your submission.
          </p>
          <Link
            to="/login"
            className="px-4 py-1.5 rounded-lg aab-btn-primary text-xs whitespace-nowrap"
          >
            Sign In
          </Link>
        </div>
      ) : null}

      {/* Stepper */}
      <div className="max-w-4xl">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {STEPS.map((label, idx) => {
            const isActive = idx === step;
            const isDone = idx < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => idx < step && setStep(idx)}
                className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-medium text-left transition-all border ${
                  isActive
                    ? 'bg-cyan-400/[0.11] border-cyan-400/40 text-cyan-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]'
                    : isDone
                    ? 'bg-slate-900/70 border-slate-400/[0.16] text-slate-200 hover:bg-slate-800/70 hover:border-cyan-400/25'
                    : 'bg-slate-950/50 border-slate-400/[0.08] text-slate-500 cursor-default'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[11px] shrink-0 ${
                    isActive
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : isDone
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-slate-800/80 text-slate-500'
                  }`}
                >
                  {isDone ? <Check className="w-3 h-3" aria-hidden="true" /> : idx + 1}
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-4xl rounded-2xl aab-surface p-6 sm:p-8 space-y-6">
        <AnimatePresence mode="wait">
        {step === 0 ? (
          <motion.div
            key="step-0"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <div className="space-y-1.5">
              <label htmlFor="inc-title" className="block text-sm font-medium text-slate-200">
                Incident title
              </label>
              <input
                id="inc-title"
                type="text"
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Burst water pipe near University Road service lane"
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">Quick category selection</p>
              <div className="flex flex-wrap gap-2">
                {INCIDENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      category === cat
                        ? 'bg-cyan-400/18 border-cyan-400/50 text-cyan-200 shadow-[0_0_16px_-6px_rgba(34,211,238,0.55)]'
                        : 'bg-slate-900/60 border-slate-400/[0.12] text-slate-400 hover:text-white hover:border-slate-400/30'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="inc-category" className="block text-sm font-medium text-slate-200">
                  Category
                </label>
                <select
                  id="inc-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
                >
                  {INCIDENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="inc-severity" className="block text-sm font-medium text-slate-200">
                  Suggested severity (optional)
                </label>
                <select
                  id="inc-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
                >
                  {INCIDENT_SEVERITIES.map((sev) => (
                    <option key={sev} value={sev}>
                      {sev}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="inc-desc" className="block text-sm font-medium text-slate-200">
                Detailed description
              </label>
              <textarea
                id="inc-desc"
                rows={5}
                maxLength={4000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you observed, how long it has lasted, how many homes or lanes are affected, and any immediate hazards."
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm resize-y leading-relaxed"
              />
              <p className="text-xs text-slate-500 text-right font-mono tabular-nums">
                {description.length} / 4000
              </p>
            </div>
          </motion.div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-5 aab-fade-up">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="inc-area" className="block text-sm font-medium text-slate-200">
                  Karachi neighborhood
                </label>
                <select
                  id="inc-area"
                  value={area}
                  onChange={(e) => handleAreaChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
                >
                  {KARACHI_AREAS.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="inc-address" className="block text-sm font-medium text-slate-200">
                  Street address or landmark
                </label>
                <input
                  id="inc-address"
                  type="text"
                  maxLength={240}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Block, street, or nearest landmark"
                  className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Click anywhere on the map to adjust the pin, or use device GPS.
              </p>
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locLoading}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-400/[0.08] border border-cyan-400/25 text-xs font-medium text-cyan-200 hover:bg-cyan-400/[0.15] disabled:opacity-50 transition-colors"
              >
                {locLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )}
                Use my current location
              </button>
            </div>

            <KarachiMap
              incidents={incidents.filter((i) => i.status !== 'Resolved' && i.status !== 'Rejected')}
              center={[lat || KARACHI_CENTER[0], lng || KARACHI_CENTER[1]]}
              zoom={13}
              heightClass="h-[360px]"
              pickerMode
              pickedCoords={{ lat, lng }}
              onPickLocation={(newLat, newLng) => {
                setLat(newLat);
                setLng(newLng);
              }}
            />

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="inc-lat" className="text-xs font-medium text-slate-400">
                  Latitude
                </label>
                <input
                  id="inc-lat"
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl aab-input text-sm font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="inc-lng" className="text-xs font-medium text-slate-400">
                  Longitude
                </label>
                <input
                  id="inc-lng"
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl aab-input text-sm font-mono tabular-nums"
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5 aab-fade-up">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Upload supporting photo (optional)
              </h2>
              <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                Accepts JPEG, PNG, or WebP images up to 5 MB. Clear photos help AI triage and administrator verification.
              </p>
            </div>

            {!imagePreview ? (
              <label className="group flex flex-col items-center justify-center border border-dashed border-slate-500/40 hover:border-cyan-400/55 rounded-2xl py-14 px-6 bg-[#050b17]/80 hover:bg-cyan-400/[0.03] transition-all cursor-pointer text-center">
                <div className="w-12 h-12 rounded-2xl bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center mb-3.5 transition-transform duration-200 group-hover:scale-105">
                  <Upload className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                </div>
                <span className="text-sm font-medium text-slate-100">
                  Choose an image from your device
                </span>
                <span className="text-xs text-slate-500 mt-1.5">JPEG, PNG, or WebP · Max 5 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-slate-400/[0.15] bg-[#040a16]">
                <img
                  src={imagePreview}
                  alt="Uploaded incident preview"
                  className="w-full max-h-[360px] object-contain mx-auto"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  className="absolute top-3.5 right-3.5 p-2 rounded-xl bg-[#040914]/90 text-slate-200 hover:text-white border border-slate-400/25 backdrop-blur-md transition-colors"
                  aria-label="Remove uploaded image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-6 aab-fade-up">
            {/* Summary of citizen submission */}
            <div className="pb-5 border-b border-slate-400/[0.1] space-y-2">
              <p className="text-xs text-slate-400 font-mono">
                {category} · Suggested {severity} · {area} · {formatCoords(lat, lng)}
              </p>
              <h2 className="font-display text-xl font-semibold text-white">{title}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{description}</p>
              <p className="text-xs text-slate-500">{address}</p>
            </div>

            {/* AI Analysis Panel */}
            <div className="rounded-2xl bg-[#050c19]/90 border border-cyan-400/20 p-5 sm:p-6 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-white">
                    Gemini AI Triage Preview
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={runReviewChecks}
                  disabled={aiLoading}
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200 disabled:opacity-50 transition-colors"
                >
                  {aiLoading ? 'Analyzing...' : 'Re-run analysis'}
                </button>
              </div>

              {aiLoading ? (
                <div className="flex items-center gap-2.5 text-sm text-slate-400 py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                  Analyzing report description and image...
                </div>
              ) : aiError ? (
                <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3.5 leading-relaxed">
                  {aiError}
                </p>
              ) : aiAnalysis ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    <span className="text-slate-300">
                      Detected: <strong className="text-white">{aiAnalysis.category}</strong>
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      Severity: <SeverityTag severity={aiAnalysis.severity} />
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-300 font-mono tabular-nums">
                      Confidence: {Math.round(aiAnalysis.confidence * 100)}%
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{aiAnalysis.summary}</p>
                  <p className="text-xs text-cyan-300 leading-relaxed">
                    Suggested next step: {aiAnalysis.suggested_action}
                  </p>
                  <div className="pt-1 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(aiAnalysis.category);
                        setSeverity(aiAnalysis.severity);
                        toast.success('Applied AI suggested category and severity.');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-400/12 border border-cyan-400/30 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 transition-colors"
                    >
                      Apply AI category &amp; severity
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    AI suggestions are not verified facts. Administrators confirm final classification and dispatch status.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Duplicate Detection Panel */}
            <div className="rounded-2xl bg-[#050c19]/90 border border-slate-400/[0.12] p-5 sm:p-6 space-y-3.5">
              <h3 className="font-display text-base font-semibold text-white">
                Nearby Duplicate Check
              </h3>

              {dupLoading ? (
                <div className="flex items-center gap-2.5 text-sm text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                  Checking nearby open reports...
                </div>
              ) : duplicates.length === 0 ? (
                <p className="text-sm text-emerald-400">
                  No closely matching open incidents were found near this location.
                </p>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-start gap-2.5 text-xs text-amber-200 bg-amber-500/[0.08] border border-amber-400/25 rounded-xl p-3.5 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                      Found {duplicates.length} nearby open report(s) that may describe a similar issue. Your report will not be discarded — review them below and confirm.
                    </p>
                  </div>

                  {dupAiNote?.reason ? (
                    <p className="text-xs text-slate-300 leading-relaxed">{dupAiNote.reason}</p>
                  ) : null}

                  <div className="space-y-2.5">
                    {duplicates.map((match) => (
                      <div
                        key={match.id}
                        className="p-4 rounded-xl bg-slate-900/70 border border-slate-400/[0.12] flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{match.title}</p>
                          <p className="text-xs text-slate-400">
                            {match.category} · {match.distance_km} km away · {Math.round(match.match_score * 100)}% match
                            {match.is_demo ? ' · Sample' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <Link
                            to={`/incidents/${match.id}`}
                            className="text-xs text-cyan-300 hover:text-cyan-200 font-medium"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedDuplicateId(
                                selectedDuplicateId === match.id ? null : match.id
                              )
                            }
                            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                              selectedDuplicateId === match.id
                                ? 'bg-cyan-400/20 border-cyan-400/45 text-cyan-200'
                                : 'border-slate-500/40 text-slate-300 hover:text-white hover:border-slate-400/60'
                            }`}
                          >
                            {selectedDuplicateId === match.id ? 'Linked' : 'Link as related'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-300 cursor-pointer leading-relaxed">
                    <input
                      type="checkbox"
                      checked={confirmedSeparate}
                      onChange={(e) => setConfirmedSeparate(e.target.checked)}
                      className="mt-0.5 accent-cyan-400"
                    />
                    <span>
                      I confirm this is a separate report (or should still be submitted alongside the existing record).
                    </span>
                  </label>
                </div>
              )}
            </div>
          </div>
        ) : null}
        </AnimatePresence>

        {/* Footer actions */}
        <div className="pt-5 border-t border-slate-400/[0.1] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || submitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl aab-btn-secondary text-sm font-medium disabled:opacity-35 disabled:pointer-events-none"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl aab-btn-primary text-sm"
            >
              Continue
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || aiLoading}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl aab-btn-primary text-sm disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Submitting...
                </>
              ) : (
                'Submit Incident Report'
              )}
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
