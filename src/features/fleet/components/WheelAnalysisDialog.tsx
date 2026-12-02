'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, RefreshCw, Search, X } from 'lucide-react';
import type { WheelAnalysisResult } from '@/types/fleet';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

interface WheelAnalysisDialogProps {
    open: boolean;
    loading: boolean;
    error: string | null;
    results: WheelAnalysisResult[];
    warningThreshold: number;
    matchTolerance: number;
    modelNames: string[];
    excludedModel: string;
    startDate: string;
    onClose: () => void;
    onRetry: () => void;
    onExcludedModelChange: (modelName: string) => void;
    onStartDateChange: (startDate: string) => void;
    onSelectWheel: (wheel: WheelAnalysisResult) => void;
}

interface AnalysisDisplayRow extends WheelAnalysisResult {
    rowKey: string;
    label: string;
}

const formatPercent = (value: number | null) =>
    value === null ? '—' : `${(value * 100).toFixed(1)}%`;

const f1Tone = (value: number | null) => {
    if (value === null) return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
    if (value >= 0.8) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
    if (value >= 0.5) return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
    return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300';
};

export const WheelAnalysisDialog = ({
    open,
    loading,
    error,
    results,
    warningThreshold,
    matchTolerance,
    modelNames,
    excludedModel,
    startDate,
    onClose,
    onRetry,
    onExcludedModelChange,
    onStartDateChange,
    onSelectWheel
}: WheelAnalysisDialogProps) => {
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<'warning-f1' | 'tolerance'>('warning-f1');
    const [scope, setScope] = useState<'wheel' | 'trainset'>('wheel');
    const [selectedTrainsetId, setSelectedTrainsetId] = useState('');

    useEffect(() => {
        if (!open) return;

        const previousBodyOverflow = document.body.style.overflow;
        const previousRootOverflow = document.documentElement.style.overflow;
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previousBodyOverflow;
            document.documentElement.style.overflow = previousRootOverflow;
        };
    }, [open]);

    const displayResults = useMemo<AnalysisDisplayRow[]>(() => {
        if (scope === 'wheel') {
            return results.map(row => ({
                ...row,
                rowKey: `${row.trainId}-${row.coachId}-${row.wheelId}`,
                label: `${row.trainId} / ${row.coachId} · ${row.wheelId}`
            }));
        }

        const byTrainset = new Map<string, AnalysisDisplayRow>();
        results.forEach(row => {
            let trainset = byTrainset.get(row.trainId);
            if (!trainset) {
                trainset = {
                    rowKey: row.trainId,
                    label: row.trainId,
                    trainId: row.trainId,
                    coachId: '',
                    wheelId: '',
                    pairedDays: 0,
                    withinToleranceDays: 0,
                    withinToleranceRate: null,
                    truePositive: 0,
                    falsePositive: 0,
                    falseNegative: 0,
                    trueNegative: 0,
                    f1Score: null
                };
                byTrainset.set(row.trainId, trainset);
            }
            trainset.pairedDays += row.pairedDays;
            trainset.withinToleranceDays += row.withinToleranceDays;
            trainset.truePositive += row.truePositive;
            trainset.falsePositive += row.falsePositive;
            trainset.falseNegative += row.falseNegative;
            trainset.trueNegative += row.trueNegative;
        });

        return [...byTrainset.values()].map(row => {
            const f1Denominator = 2 * row.truePositive + row.falsePositive + row.falseNegative;
            return {
                ...row,
                f1Score: f1Denominator === 0 ? null : (2 * row.truePositive) / f1Denominator,
                withinToleranceRate: row.pairedDays === 0 ? null : row.withinToleranceDays / row.pairedDays
            };
        });
    }, [results, scope]);

    const filteredResults = useMemo(() => {
        const term = search.trim().toLowerCase();
        return displayResults
            .filter(row => !term || `${row.trainId} ${row.label}`.toLowerCase().includes(term))
            .sort((a, b) => {
                if (scope === 'trainset') {
                    const aMetric = activeTab === 'warning-f1' ? a.f1Score : a.withinToleranceRate;
                    const bMetric = activeTab === 'warning-f1' ? b.f1Score : b.withinToleranceRate;
                    return (aMetric ?? Number.POSITIVE_INFINITY) - (bMetric ?? Number.POSITIVE_INFINITY);
                }
                return activeTab === 'warning-f1'
                    ? (b.f1Score ?? -1) - (a.f1Score ?? -1)
                    : (b.withinToleranceRate ?? -1) - (a.withinToleranceRate ?? -1);
            });
    }, [displayResults, search, activeTab, scope]);

    const selectedTrainset = scope === 'trainset'
        ? displayResults.find(row => row.trainId === selectedTrainsetId) ?? filteredResults[0]
        : undefined;

    const confusionCounts = useMemo(() => ({
        truePositive: results.reduce((sum, row) => sum + row.truePositive, 0),
        falsePositive: results.reduce((sum, row) => sum + row.falsePositive, 0),
        falseNegative: results.reduce((sum, row) => sum + row.falseNegative, 0),
        trueNegative: results.reduce((sum, row) => sum + row.trueNegative, 0)
    }), [results]);
    const overallF1 = useMemo(() => {
        const { truePositive, falsePositive, falseNegative } = confusionCounts;
        const denominator = 2 * truePositive + falsePositive + falseNegative;
        return denominator === 0 ? null : (2 * truePositive) / denominator;
    }, [confusionCounts]);
    const pairedDays = useMemo(() => results.reduce((sum, row) => sum + row.pairedDays, 0), [results]);
    const totalWithinTolerance = useMemo(() => results.reduce((sum, row) => sum + row.withinToleranceDays, 0), [results]);
    const overallToleranceRate = pairedDays ? totalWithinTolerance / pairedDays : null;

    if (!open) return null;

    return (
        <div className="rv-analysis-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:p-4" role="presentation">
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="wheel-analysis-title"
                className="rv-analysis-dialog flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl"
            >
                <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-4 dark:border-slate-800 dark:bg-slate-950 sm:px-6">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                <span className="font-mono text-sm font-bold">F1</span>
                            </div>
                            <h2 id="wheel-analysis-title" className="text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">
                                Wheel prediction analysis
                            </h2>
                        </div>
                        <p className="mt-2 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                            {activeTab === 'warning-f1'
                                ? `Same-day daily means from ${startDate} onward (inclusive). Warning status is positive at ≥${warningThreshold} mm; the value-match rate is separate.`
                                : `Same-day daily means from ${startDate} onward (inclusive). A match is an absolute difference ≤${matchTolerance.toFixed(2)} mm; this tab reports match rate, not F1.`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close analysis"
                        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </header>

                <div className="rv-analysis-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                    <div className="mb-4 flex w-full max-w-md rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950" role="tablist" aria-label="Analysis metric">
                        <button
                            role="tab"
                            aria-selected={activeTab === 'warning-f1'}
                            onClick={() => setActiveTab('warning-f1')}
                            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${activeTab === 'warning-f1' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                        >
                            Warning F1
                        </button>
                        <button
                            role="tab"
                            aria-selected={activeTab === 'tolerance'}
                            onClick={() => setActiveTab('tolerance')}
                            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${activeTab === 'tolerance' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                        >
                            ±{matchTolerance.toFixed(2)} match
                        </button>
                    </div>

                    <div className="mb-4 flex w-full max-w-sm rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950" role="group" aria-label="Group results by">
                        <button
                            type="button"
                            aria-pressed={scope === 'wheel'}
                            onClick={() => setScope('wheel')}
                            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${scope === 'wheel' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                        >
                            By wheel
                        </button>
                        <button
                            type="button"
                            aria-pressed={scope === 'trainset'}
                            onClick={() => setScope('trainset')}
                            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${scope === 'trainset' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                        >
                            By trainset
                        </button>
                    </div>

                    <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-6 sm:grid-cols-4 sm:gap-3">
                        <SummaryCard label={scope === 'wheel' ? 'Wheels analyzed' : 'Trainsets analyzed'} value={displayResults.length.toLocaleString()} />
                        <SummaryCard label="Paired days" value={pairedDays.toLocaleString()} />
                        <SummaryCard
                            label={activeTab === 'warning-f1' ? 'Overall F1' : 'Match rate'}
                            value={formatPercent(activeTab === 'warning-f1' ? overallF1 : overallToleranceRate)}
                        />
                        <SummaryCard
                            label={activeTab === 'warning-f1' ? 'Within tolerance' : 'Outside tolerance days'}
                            value={activeTab === 'warning-f1'
                                ? formatPercent(overallToleranceRate)
                                : (pairedDays - totalWithinTolerance).toLocaleString()}
                        />
                    </div>

                    {activeTab === 'warning-f1' && scope === 'wheel' && (
                        <ConfusionMatrix
                            title="Overall confusion matrix"
                            subtitle={`Positive = warning status at or above ${warningThreshold} mm · pooled across all same-day wheel pairs`}
                            counts={confusionCounts}
                        />
                    )}
                    {activeTab === 'warning-f1' && scope === 'trainset' && selectedTrainset && (
                        <div>
                            <ConfusionMatrix
                                title={`Trainset ${selectedTrainset.trainId} confusion matrix`}
                                subtitle={`Positive = warning status at or above ${warningThreshold} mm · pooled across this trainset's same-day wheel pairs`}
                                counts={selectedTrainset}
                            />
                            <p className="-mt-3 mb-5 text-[11px] text-slate-500 dark:text-slate-400 sm:mb-6">
                                Showing the lowest-F1 trainset first. Select a trainset in the table to view its matrix.
                            </p>
                        </div>
                    )}

                    <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                          <div className="relative w-full sm:max-w-sm sm:flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                                placeholder={scope === 'wheel' ? 'Filter by train, coach, or wheel' : 'Filter by trainset'}
                                aria-label="Filter analysis results"
                                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            />
                          </div>
                          <label className="flex h-10 shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                              <span>From</span>
                              <input
                                  type="date"
                                  value={startDate}
                                  min="2024-08-01"
                                  disabled={loading}
                                  onChange={event => {
                                      if (event.target.value) onStartDateChange(event.target.value);
                                  }}
                                  aria-label="Analyze records from this date onward"
                                  className="min-w-0 bg-transparent text-xs text-slate-900 outline-none disabled:cursor-wait dark:text-slate-100"
                              />
                          </label>
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                  <button
                                      type="button"
                                      disabled={loading || modelNames.length === 0}
                                      aria-label={excludedModel ? `Hide model ${excludedModel}` : 'Show all models'}
                                      className="flex h-10 max-w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 sm:min-w-48"
                                  >
                                      <span className="truncate">{excludedModel ? `Hidden: ${excludedModel}` : 'Hide model: None'}</span>
                                      <ChevronDown className="h-4 w-4 shrink-0" />
                                  </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start" className="z-[70] max-h-72 overflow-y-auto">
                                  <DropdownMenuRadioGroup
                                      value={excludedModel || '__all_models__'}
                                      onValueChange={value => onExcludedModelChange(value === '__all_models__' ? '' : value)}
                                  >
                                      <DropdownMenuRadioItem value="__all_models__">Show all models</DropdownMenuRadioItem>
                                      {modelNames.map(name => (
                                          <DropdownMenuRadioItem key={name} value={name}>Hide {name}</DropdownMenuRadioItem>
                                      ))}
                                  </DropdownMenuRadioGroup>
                              </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {filteredResults.length.toLocaleString()} of {displayResults.length.toLocaleString()} {scope === 'wheel' ? 'wheels' : 'trainsets'}
                            {scope === 'trainset' && activeTab === 'warning-f1' ? ' · Lowest F1 first' : ''}
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                            <RefreshCw className="h-6 w-6 animate-spin text-indigo-600" />
                            <span>Comparing daily records…</span>
                        </div>
                    ) : error ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900 dark:bg-rose-950/30">
                            <AlertTriangle className="h-7 w-7 text-rose-600 dark:text-rose-400" />
                            <p className="text-sm font-medium text-rose-800 dark:text-rose-200">{error}</p>
                            <button onClick={onRetry} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700">
                                Try again
                            </button>
                        </div>
                    ) : filteredResults.length === 0 ? (
                        <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 px-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                            {results.length === 0
                                ? excludedModel
                                    ? `No same-day pairs remain after hiding “${excludedModel}”. Choose Show all models or hide a different model.`
                                    : 'No same-day measurement and prediction pairs were found in the analysis period.'
                                : `No ${scope === 'wheel' ? 'wheels' : 'trainsets'} match this filter.`}
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                                <thead className="sticky top-0 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {activeTab === 'warning-f1' ? (
                                        <tr>
                                            <th className="px-3 py-3 font-semibold">{scope === 'wheel' ? 'Wheel' : 'Trainset'}</th>
                                            <th className="px-3 py-3 text-right font-semibold">Paired days</th>
                                            <th className="px-3 py-3 text-right font-semibold">±{matchTolerance.toFixed(2)} mm</th>
                                            <th className="px-3 py-3 text-right font-semibold">TP</th>
                                            <th className="px-3 py-3 text-right font-semibold">FP</th>
                                            <th className="px-3 py-3 text-right font-semibold">FN</th>
                                            <th className="px-3 py-3 text-right font-semibold">TN</th>
                                            <th className="px-3 py-3 text-right font-semibold">Warning F1</th>
                                        </tr>
                                    ) : (
                                        <tr>
                                            <th className="px-3 py-3 font-semibold">{scope === 'wheel' ? 'Wheel' : 'Trainset'}</th>
                                            <th className="px-3 py-3 text-right font-semibold">Paired days</th>
                                            <th className="px-3 py-3 text-right font-semibold">Within ±{matchTolerance.toFixed(2)} mm</th>
                                            <th className="px-3 py-3 text-right font-semibold">Outside tolerance</th>
                                            <th className="px-3 py-3 text-right font-semibold">Match rate</th>
                                        </tr>
                                    )}
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredResults.map(row => (
                                        <tr key={row.rowKey} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
                                            <td className="whitespace-nowrap px-3 py-3 font-medium">
                                                {scope === 'wheel' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => onSelectWheel(row)}
                                                        aria-label={`Open train ${row.trainId}, coach ${row.coachId}, wheel ${row.wheelId}`}
                                                        className="rounded text-left text-slate-900 underline decoration-transparent underline-offset-2 transition hover:text-indigo-700 hover:decoration-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-100 dark:hover:text-indigo-300"
                                                    >
                                                        <span>{row.trainId}</span>
                                                        <span className="mx-1 text-slate-400">/</span>
                                                        <span>{row.coachId}</span>
                                                        <span className="mx-1 text-slate-400">·</span>
                                                        <span className="font-mono">{row.wheelId}</span>
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedTrainsetId(row.trainId)}
                                                        aria-pressed={selectedTrainset?.trainId === row.trainId}
                                                        aria-label={`Show confusion matrix for trainset ${row.trainId}`}
                                                        className={`rounded font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${selectedTrainset?.trainId === row.trainId ? 'text-indigo-700 decoration-indigo-500 dark:text-indigo-300' : 'text-slate-900 decoration-transparent hover:text-indigo-700 hover:decoration-indigo-500 dark:text-slate-100 dark:hover:text-indigo-300'}`}
                                                    >
                                                        {row.trainId}
                                                    </button>
                                                )}
                                            </td>
                                            {activeTab === 'warning-f1' ? <>
                                                <td className="px-3 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">{row.pairedDays}</td>
                                                <td className="px-3 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                                                    {row.withinToleranceDays} <span className="text-slate-400">({formatPercent(row.withinToleranceRate)})</span>
                                                </td>
                                                <td className="px-3 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-300">{row.truePositive}</td>
                                                <td className="px-3 py-3 text-right tabular-nums text-rose-700 dark:text-rose-300">{row.falsePositive}</td>
                                                <td className="px-3 py-3 text-right tabular-nums text-amber-700 dark:text-amber-300">{row.falseNegative}</td>
                                                <td className="px-3 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">{row.trueNegative}</td>
                                                <td className="px-3 py-3 text-right">
                                                    <span className={`inline-flex min-w-16 justify-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${f1Tone(row.f1Score)}`}>
                                                        {formatPercent(row.f1Score)}
                                                    </span>
                                                </td>
                                            </> : <>
                                                <td className="px-3 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">{row.pairedDays}</td>
                                                <td className="px-3 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-300">{row.withinToleranceDays}</td>
                                                <td className="px-3 py-3 text-right tabular-nums text-rose-700 dark:text-rose-300">{row.pairedDays - row.withinToleranceDays}</td>
                                            <td className="px-3 py-3 text-right">
                                                    {row.pairedDays === 0 ? (
                                                        <span className="text-xs text-slate-400">No pairs</span>
                                                    ) : (
                                                        <span className={`inline-flex min-w-16 justify-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${f1Tone(row.withinToleranceRate)}`}>
                                                            {formatPercent(row.withinToleranceRate)}
                                                        </span>
                                                    )}
                                                </td>
                                            </>}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <p className="mt-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {activeTab === 'warning-f1'
                            ? 'Overall F1 pools TP, FP, and FN across all wheel/day pairs, then calculates 2TP / (2TP + FP + FN). The table still shows each wheel’s individual F1.'
                            : `Each same-day pair is marked as a match when |daily prediction mean − daily measurement mean| ≤ ${matchTolerance.toFixed(2)} mm. The per-wheel match rate is matches ÷ paired days.`}
                    </p>
                </div>
            </section>
        </div>
    );
};

const SummaryCard = ({ label, value }: { label: string; value: string }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 sm:p-4">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:text-xs">{label}</p>
        <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-2xl">{value}</p>
    </div>
);

const ConfusionMatrix = ({
    title,
    subtitle,
    counts
}: {
    title: string;
    subtitle: string;
    counts: Pick<WheelAnalysisResult, 'truePositive' | 'falsePositive' | 'falseNegative' | 'trueNegative'>;
}) => (
    <section aria-label={title} className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950 sm:p-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">{title}</h3>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">{subtitle}</p>
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Actual rows · Predicted columns</div>
        </div>
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-1.5 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)] sm:gap-2">
            <div />
            <div className="flex min-h-10 items-center justify-center rounded-lg px-1 text-center text-[10px] font-semibold text-slate-600 dark:text-slate-300 sm:text-xs">
                Predicted: not warning
            </div>
            <div className="flex min-h-10 items-center justify-center rounded-lg px-1 text-center text-[10px] font-semibold text-slate-600 dark:text-slate-300 sm:text-xs">
                Predicted: warning
            </div>

            <div className="flex items-center pr-1 text-[10px] font-semibold leading-tight text-slate-600 dark:text-slate-300 sm:text-xs">
                Actual: not warning
            </div>
            <ConfusionCell label="True Negative (TN)" value={counts.trueNegative} tone="slate" />
            <ConfusionCell label="False Positive (FP)" value={counts.falsePositive} tone="rose" />

            <div className="flex items-center pr-1 text-[10px] font-semibold leading-tight text-slate-600 dark:text-slate-300 sm:text-xs">
                Actual: warning
            </div>
            <ConfusionCell label="False Negative (FN)" value={counts.falseNegative} tone="amber" />
            <ConfusionCell label="True Positive (TP)" value={counts.truePositive} tone="emerald" />
        </div>
    </section>
);

const CONFUSION_TONES = {
    slate: 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
    rose: 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200',
    amber: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
};

const ConfusionCell = ({
    label,
    value,
    tone
}: {
    label: string;
    value: number;
    tone: keyof typeof CONFUSION_TONES;
}) => (
    <div className={`flex min-h-20 flex-col items-center justify-center rounded-lg border px-2 py-2 text-center sm:min-h-24 ${CONFUSION_TONES[tone]}`}>
        <span className="text-[9px] font-semibold leading-tight opacity-75 sm:text-xs">{label}</span>
        <span className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{value.toLocaleString()}</span>
    </div>
);
