import React from 'react';
import {
    Activity, AlertTriangle, ArrowDownWideNarrow, Calendar as CalendarIcon,
    ChevronDown, ChevronRight, Download, Menu, RefreshCw, Search, Train as TrainIcon
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup,
    DropdownMenuRadioItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { Coach, Train, FilteredCoach } from '@/types/fleet';
import { WheelAnalysisDialog } from '@/components/views/WheelAnalysisDialog';

const LIMIT_WARNING = 34.0;

const statusLabel = (status: string) => status === 'critical' ? 'Critical' : status === 'warning' ? 'Watch' : 'Nominal';

export const FleetDashboard = (props: any) => {
    const {
        fleetData, setView, setSelectedTrainId, setSelectedCoachId, searchTerm, setSearchTerm,
        viewMode, setViewMode, statusFilter, setStatusFilter, coachTypeFilter, setCoachTypeFilter,
        sortBy, setSortBy, selectedDate, setSelectedDate, isLoading, loadData,
        filteredItems, filteredCriticalCount, filteredWarningCount, handleTrainSelect,
        handleWheelClick, handleAnalysisWheelSelect,
        downloadAllCoachViews, isDownloading, downloadProgress, criticalIssues,
        isMobile, isSidebarOpen, setIsSidebarOpen, loadAnalysis, isAnalysisOpen,
        setIsAnalysisOpen, isAnalysisLoading, analysisError, analysisResults,
        analysisWarningThreshold, analysisTolerance, analysisModelNames, analysisExcludedModel,
        changeAnalysisExcludedModel, analysisStartDate, changeAnalysisStartDate
    } = props;

    const totalCoaches = fleetData.reduce((sum: number, train: Train) => sum + train.coaches.length, 0);
    const allWheelCount = fleetData.reduce((sum: number, train: Train) => sum + train.coaches.reduce((coachSum, coach) => coachSum + coach.wheels.length, 0), 0);
    const formationCoaches: Array<{ trainId: string; coach: Coach }> = fleetData.flatMap((train: Train) =>
        train.coaches.map((coach: Coach) => ({ trainId: train.id, coach }))
    );
    const coachStatusCounts = {
        healthy: formationCoaches.filter(({ coach }) => coach.status === 'healthy').length,
        warning: formationCoaches.filter(({ coach }) => coach.status === 'warning').length,
        critical: formationCoaches.filter(({ coach }) => coach.status === 'critical').length
    };
    const openCoach = (trainId: string, coachId: string) => {
        setSelectedTrainId(trainId);
        setSelectedCoachId(coachId);
        setView('TRAIN');
    };
    const handleCoachSelect = (coach: FilteredCoach) => {
        openCoach(coach.trainId, coach.id);
    };

    return (
        <div className="rv-app">
            <header className="rv-topbar">
                <div className="rv-brand-lockup">
                    <button className="rv-icon-button rv-mobile-menu" onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label={isSidebarOpen ? 'Close issue log' : 'Open issue log'} aria-expanded={isSidebarOpen} aria-controls="rv-exception-rail">
                        <Menu size={18} />
                    </button>
                    <div className="rv-brand-mark"><TrainIcon size={17} strokeWidth={2.2} /></div>
                    <div className="rv-brand-name">RAIL<span>VIEW</span><small>FLEET INTELLIGENCE</small></div>
                </div>
                <div className="rv-topbar-right">
                    <div className="rv-live"><span /> SYSTEM ONLINE</div>
                    <div className="rv-header-rule" />
                    <span className="rv-header-meta">OPS / 01</span>
                    <button className="rv-icon-button rv-desktop-menu" onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label={isSidebarOpen ? 'Show exception log' : 'Hide exception log'} aria-expanded={!isSidebarOpen} aria-controls="rv-exception-rail"><Menu size={18} /></button>
                </div>
            </header>

            <div className={`rv-workspace ${!isMobile && isSidebarOpen ? 'rv-rail-collapsed' : ''}`}>
                <main className="rv-main">
                    <div className="rv-eyebrow"><span>NETWORK MONITOR</span><span className="rv-eyebrow-line" /><span>LIVE CONDITION REPORT&nbsp; / &nbsp;{selectedDate ? format(selectedDate, 'dd.MM.yyyy') : 'NO DATE'}</span></div>

                    <section className="rv-hero">
                        <div className="rv-hero-copy">
                            <div className="rv-kicker"><span className="rv-kicker-square" /> ROLLING STOCK / CONDITION INDEX</div>
                            <h1>THE<br /><span>FLEET</span><i>—</i></h1>
                            <div className="rv-hero-footer">
                                <p>Wheel wear surveillance<br />for the moving network.</p>
                                <div className="rv-hero-index"><span>REPORT NO.</span><b>RV—026</b></div>
                            </div>
                        </div>
                        <div className="rv-hero-art rv-fleet-matrix" aria-label="Coach formations and condition">
                            <div className="rv-art-index">COACH FORMATION / CONDITION MAP</div>
                            <div className="rv-matrix-content">
                                <div className="rv-formation-list" role="group" aria-label="Coach condition in trainset formation order">
                                    {fleetData.map((train: Train) => (
                                        <div className="rv-formation-row" key={train.id}>
                                            <span className="rv-formation-train">{train.id}</span>
                                            <div className="rv-formation-track">
                                                {train.coaches.map(coach => (
                                                    <button
                                                        key={`${train.id}-${coach.id}`}
                                                        type="button"
                                                        className={`rv-formation-coach rv-formation-${coach.status}`}
                                                        onClick={() => openCoach(train.id, coach.id)}
                                                        title={`${train.id} / ${coach.id} — ${statusLabel(coach.status)}`}
                                                        aria-label={`${train.id}, coach ${coach.id}, ${statusLabel(coach.status)}. Open coach detail.`}
                                                    >
                                                        {coach.id}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                    {fleetData.length === 0 && <span className="rv-matrix-empty">NO COACHES REPORTED</span>}
                                </div>
                                <div className="rv-matrix-summary">
                                    <div><span className="rv-matrix-total">{String(totalCoaches).padStart(2, '0')}</span><span className="rv-matrix-total-label">COACHES<br />IN FORMATION</span></div>
                                    <p>Rows follow trainset order.<br />Select any coach to inspect.</p>
                                </div>
                            </div>
                            <div className="rv-matrix-legend" aria-label="Coach status counts">
                                <span className="rv-matrix-legend-healthy"><i />NOMINAL <b>{coachStatusCounts.healthy}</b></span>
                                <span className="rv-matrix-legend-warning"><i />WARNING <b>{coachStatusCounts.warning}</b></span>
                                <span className="rv-matrix-legend-critical"><i />CRITICAL <b>{coachStatusCounts.critical}</b></span>
                            </div>
                        </div>
                    </section>

                    <section className="rv-stat-grid" aria-label="Fleet summary">
                        <div className="rv-stat"><span className="rv-stat-label">TRAINSETS</span><b>{String(fleetData.length).padStart(2, '0')}</b><span className="rv-stat-foot">IN SERVICE</span></div>
                        <div className="rv-stat"><span className="rv-stat-label">COACH UNITS</span><b>{String(totalCoaches).padStart(2, '0')}</b><span className="rv-stat-foot">ACROSS NETWORK</span></div>
                        <div className="rv-stat"><span className="rv-stat-label">WHEEL POINTS</span><b>{String(allWheelCount).padStart(3, '0')}</b><span className="rv-stat-foot">MEASURED</span></div>
                        <div className="rv-stat rv-stat-alert"><span className="rv-stat-label">NEEDS REVIEW</span><b>{String(criticalIssues.length).padStart(2, '0')}</b><span className="rv-stat-foot"><i /> ACTIVE EXCEPTIONS</span></div>
                    </section>

                    <section className="rv-inventory">
                        <div className="rv-section-heading">
                            <div><span className="rv-section-number">01 / INVENTORY</span><h2>Fleet register</h2></div>
                            <div className="rv-section-caption">{filteredItems.length} RECORDS <span>—</span> SORTED BY {sortBy.toUpperCase()}</div>
                        </div>
                        <div className="rv-controls">
                            <label className="rv-search"><Search size={16} /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="SEARCH TRAIN / COACH" aria-label="Search trains and coaches" /><kbd>↵</kbd></label>
                            <div className="rv-control-group">
                                <Popover><PopoverTrigger asChild><button className="rv-control-button"><CalendarIcon size={14} />{selectedDate ? format(selectedDate, 'dd MMM yyyy') : 'SELECT DATE'}</button></PopoverTrigger><PopoverContent className="w-auto p-0" align="end"><Calendar mode="single" selected={selectedDate} onSelect={setSelectedDate} initialFocus /></PopoverContent></Popover>
                                <button className="rv-control-button rv-today" onClick={() => setSelectedDate(new Date())}>TODAY</button>
                                <button className="rv-control-button rv-refresh" onClick={loadData} disabled={isLoading} aria-label="Refresh data"><RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /><span>{isLoading ? 'SYNCING' : 'SYNC'}</span></button>
                            </div>
                        </div>
                        <div className="rv-filter-row">
                            <div className="rv-filter-stack">
                                <span className="rv-filter-label">STATUS</span>
                                <div className="rv-segmented">
                                    {(['all', 'critical', 'warning'] as const).map((filter) => <button key={filter} className={`${statusFilter === filter ? 'is-active' : ''} ${filter !== 'all' ? `is-${filter}` : ''}`} onClick={() => setStatusFilter(filter)}>{filter === 'all' ? 'ALL' : filter === 'critical' ? `CRIT ${filteredCriticalCount}` : `WATCH ${filteredWarningCount}`}</button>)}
                                </div>
                            </div>
                            <div className="rv-filter-stack">
                                <span className="rv-filter-label">VIEW BY</span>
                                <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'trainset' | 'coach')}><TabsList className="rv-view-tabs"><TabsTrigger value="trainset">TRAINSET</TabsTrigger><TabsTrigger value="coach">COACH</TabsTrigger></TabsList></Tabs>
                            </div>
                            {viewMode === 'coach' && <div className="rv-filter-stack"><span className="rv-filter-label">TYPE</span><div className="rv-type-filter">{(['all', 'D', 'P', 'M', 'F'] as const).map(type => <button key={type} onClick={() => setCoachTypeFilter(type)} className={coachTypeFilter === type ? 'is-active' : ''}>{type === 'all' ? 'ALL' : type}</button>)}</div></div>}
                            {viewMode === 'coach' && <DropdownMenu><DropdownMenuTrigger asChild><button className="rv-sort-button"><ArrowDownWideNarrow size={14} /> SORT <ChevronDown size={12} /></button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuRadioGroup value={sortBy} onValueChange={(value) => setSortBy(value as 'status' | 'trainset' | 'wear')}><DropdownMenuRadioItem value="status">Status priority</DropdownMenuRadioItem><DropdownMenuRadioItem value="trainset">Trainset order</DropdownMenuRadioItem><DropdownMenuRadioItem value="wear">Highest wear</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu>}
                            <div className="rv-filter-actions">
                                <button className="rv-action-button" onClick={() => loadAnalysis()} disabled={isAnalysisLoading}><Activity size={14} /> {isAnalysisLoading ? 'ANALYZING' : 'ANALYSIS'}</button>
                                <button className="rv-action-button rv-action-export" onClick={downloadAllCoachViews} disabled={isDownloading || fleetData.length === 0}><Download size={14} /> {downloadProgress ? `${downloadProgress.current}/${downloadProgress.total}` : 'EXPORT'}</button>
                            </div>
                        </div>

                        {viewMode === 'trainset' ? <div className="rv-record-grid">
                            {(filteredItems as Train[]).map((train, index) => <button key={train.id} className={`rv-record-card rv-status-${train.status}`} onClick={() => handleTrainSelect(train.id)}>
                                <span className="rv-card-index">TS / {String(index + 1).padStart(2, '0')}</span><ChevronRight size={16} className="rv-card-arrow" />
                                <TrainIcon size={20} className="rv-card-icon" /><strong>{train.id}</strong>
                                <span className="rv-card-bottom"><i />{statusLabel(train.status)}<span>{train.coaches.length} COACHES</span></span>
                            </button>)}
                        </div> : <div className="rv-record-grid">
                            {(filteredItems as FilteredCoach[]).map((coach, index) => <button key={`${coach.trainId}-${coach.id}`} className={`rv-record-card rv-status-${coach.status}`} onClick={() => handleCoachSelect(coach)}>
                                <span className="rv-card-index">UNIT / {String(index + 1).padStart(2, '0')}</span><ChevronRight size={16} className="rv-card-arrow" />
                                <strong>{coach.id}</strong><span className="rv-card-train">{coach.trainId}</span>
                                <span className="rv-card-bottom"><i />{statusLabel(coach.status)}<span>{coach.status !== 'healthy' ? `${coach.maxWear.toFixed(2)} MM` : 'NOMINAL'}</span></span>
                            </button>)}
                        </div>}
                        {filteredItems.length === 0 && <div className="rv-empty">NO MATCHING RECORDS <span>— ADJUST FILTERS OR SEARCH TERMS</span></div>}
                    </section>
                    <footer className="rv-footer"><span>RAILVIEW / NETWORK CONDITION MONITOR</span><span>LIMIT: {LIMIT_WARNING.toFixed(1)} MM <b>·</b> INTERNAL USE ONLY</span></footer>
                </main>

                {isMobile && isSidebarOpen && <button className="rv-mobile-scrim" aria-label="Close issue log" onClick={() => setIsSidebarOpen(false)} />}
                <aside id="rv-exception-rail" className={`rv-issue-rail ${isMobile && !isSidebarOpen ? 'rv-issue-closed' : ''}`}>
                    <div className="rv-issue-header"><span className="rv-section-number">02 / EXCEPTION LOG</span><h2><AlertTriangle size={17} /> Action<br />required<span className="rv-issue-count">{String(criticalIssues.length).padStart(2, '0')}</span></h2><p>Wheel points above {LIMIT_WARNING.toFixed(1)} mm require inspection.</p></div>
                    <div className="rv-issue-list">
                        {criticalIssues.map((issue: any, index: number) => <button key={`${issue.train}-${issue.coach}-${issue.wheel.id}`} className={`rv-issue-card rv-status-${issue.wheel.status}`} onClick={() => { handleTrainSelect(issue.train); setSelectedCoachId(issue.coach); handleWheelClick(issue.wheel); setIsSidebarOpen(false); }}>
                            <span className="rv-issue-number">EXC / {String(index + 1).padStart(2, '0')}</span><ChevronRight size={14} className="rv-issue-arrow" />
                            <strong>{issue.train} <i>/</i> {issue.coach}</strong><span className="rv-issue-wheel">WHEEL {issue.wheel.position}</span>
                            <span className="rv-issue-reading">{issue.wheel.meanVal}<small> MM</small></span>
                            <span className="rv-issue-status"><i />{statusLabel(issue.wheel.status)}</span>
                        </button>)}
                        {criticalIssues.length === 0 && <div className="rv-no-issues"><span>✓</span><b>ALL CLEAR</b><p>No wheels exceed the current review threshold.</p></div>}
                    </div>
                    <button className="rv-analysis-link" onClick={() => loadAnalysis()}><Activity size={14} /> OPEN PREDICTION ANALYSIS <ChevronRight size={13} /></button>
                </aside>
                <WheelAnalysisDialog
                    open={isAnalysisOpen} loading={isAnalysisLoading} error={analysisError}
                    results={analysisResults} warningThreshold={analysisWarningThreshold}
                    matchTolerance={analysisTolerance} modelNames={analysisModelNames}
                    excludedModel={analysisExcludedModel} startDate={analysisStartDate}
                    onClose={() => setIsAnalysisOpen(false)} onRetry={() => loadAnalysis()}
                    onExcludedModelChange={changeAnalysisExcludedModel} onStartDateChange={changeAnalysisStartDate}
                    onSelectWheel={handleAnalysisWheelSelect}
                />
            </div>
        </div>
    );
};
