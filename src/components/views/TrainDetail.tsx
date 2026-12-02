import React, { useState } from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    ResponsiveContainer, ReferenceLine, Area, ComposedChart, BarChart, Bar, Cell
} from 'recharts';
import {
    AlertTriangle, Search, ChevronRight, Activity,
    ArrowLeft, Info, X, RefreshCw, ChevronDown, Download, Menu, Calendar as CalendarIcon
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { Wheel, Coach, Train, WheelTrendPoint, FilteredCoach } from '@/types/fleet';
import { StatusIndicator } from '@/components/ui/StatusIndicator';
import { WheelButton } from '@/components/ui/WheelButton';

const LIMIT_WARNING = 34.0;
const LIMIT_CRITICAL = 35.0;
const MODEL_COLORS = ['#2563eb', '#dc2626', '#9333ea', '#0891b2', '#ca8a04', '#db2777', '#16a34a', '#ea580c'];

export const TrainDetail = (props: any) => {
    const { fleetData, setFleetData, view, setView, selectedTrainId, setSelectedTrainId, selectedCoachId, setSelectedCoachId, selectedWheel, setSelectedWheel, searchTerm, setSearchTerm, viewMode, setViewMode, statusFilter, setStatusFilter, coachTypeFilter, setCoachTypeFilter, sortBy, setSortBy, wheelViewMode, setWheelViewMode, wheelTrends, setWheelTrends, sampleRate, setSampleRate, modelNames, excludedModelName, setExcludedModelName, modelComparisonMode, setModelComparisonMode, selectedDate, setSelectedDate, downloadProgress, setDownloadProgress, cancelledRef, isDownloading, setIsDownloading, isSidebarOpen, setIsSidebarOpen, isMobile, getStdColor, isClient, setIsClient, isLoading, setIsLoading, loadAllWheelTrends, loadData, selectedTrainData, selectedCoachData, criticalIssues, filteredItems, filteredCriticalCount, filteredWarningCount, handleTrainSelect, handleWheelClick, downloadAllCoachViews, closeWheelModal, cancelDownload } = props;

    const [showMinMax, setShowMinMax] = useState(false);
    const [showStd, setShowStd] = useState(true);
    const getModelColor = (modelName: string) => {
        const index = modelNames.indexOf(modelName);
        return MODEL_COLORS[(index >= 0 ? index : 0) % MODEL_COLORS.length];
    };

        if (!selectedTrainData) return null;

        const c = selectedTrainData.coaches;
        const formationString = `Formation: ${c.map((co: any) => co.id).join(' - ')}`;

        const wheelsUp = selectedCoachData?.wheels.filter((w: any) => w.position.includes('U')) || [];
        const wheelsDown = selectedCoachData?.wheels.filter((w: any) => w.position.includes('D')) || [];
        const flaggedWheelCount = selectedCoachData?.wheels.filter((wheel: any) => wheel.status !== 'healthy').length ?? 0;
        const criticalWheelCount = selectedCoachData?.wheels.filter((wheel: any) => wheel.status === 'critical').length ?? 0;

        return (
            <div className="rv-train-screen flex min-h-screen w-full min-w-0 bg-slate-50 font-sans dark:bg-slate-900 overflow-x-hidden">
                <div className="relative flex min-h-screen min-w-0 w-full flex-1 flex-col overflow-x-hidden">
                    
                    <header className="rv-detail-topbar z-10 flex w-full min-w-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:gap-4 sm:px-4 md:px-6 md:py-4">
                        <div className="rv-detail-brand-lockup">
                            <div className="rv-brand-wordmark" aria-label="RailView"><span className="rv-wordmark-main">RAIL<span className="rv-wordmark-outline">VIEW</span></span><small>ROLLING STOCK / 01</small></div>
                        </div>
                        <div className="rv-detail-brand-divider" />
                        <button 
                            onClick={() => setView('FLEET')}
                            className="p-1.5 md:p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                        <div className="flex min-w-0 flex-1 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="hover:text-indigo-600 cursor-pointer truncate" onClick={() => setView('FLEET')}>Fleet</span>
                            <ChevronRight className="w-2 h-2 md:w-3 md:h-3 flex-shrink-0" />
                            <span className="font-bold text-slate-800 dark:text-slate-200 text-xs md:text-sm md:text-base truncate">{selectedTrainId}</span>
                        </div>
                        <div className="ml-auto flex w-full min-w-0 flex-wrap items-center justify-end gap-2 sm:w-auto">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <button
                                         className="flex h-9 min-w-0 max-w-full items-center gap-2 truncate rounded-lg border border-slate-200 bg-white px-2 text-xs hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 sm:px-3 sm:text-sm"
                                    >
                                        <CalendarIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                        {selectedDate ? format(selectedDate, 'PPP') : 'Pick a date'}
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="end">
                                    <Calendar
                                        mode="single"
                                        selected={selectedDate}
                                        onSelect={(date) => {
                                            setSelectedDate(date);
                                        }}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            
                            <button
                                onClick={() => setSelectedDate(new Date())}
                                 className="h-9 whitespace-nowrap rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700"
                            >
                                Today
                            </button>
                            
                            <div className="text-right hidden md:block">
                                <div className="text-xs text-slate-400 dark:text-slate-500">Last Inspection</div>
                                <div className="text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300">Today, 08:00 AM</div>
                            </div>
                        </div>
                    </header>

                    <main className="min-w-0 flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
                        <section className="rv-detail-formation mb-5 sm:mb-8">
                            <div className="mb-3 flex min-w-0 items-end justify-between">
                                <h3 className="rv-detail-formation-title min-w-0 break-words text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:text-sm">
                                    {formationString}
                                </h3>
                            </div>
                             <div className="rv-detail-formation-track flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain px-2 pb-4 pt-2 sm:gap-2 md:pb-6">
                                {selectedTrainData.coaches.map((coach: any, index: number) => {
                                    const isUnitCoupler = index === 2 || index === 5;
                                    const isLast = index === 8;

                                    return (
                                        <div className="flex shrink-0 items-center" key={coach.id}>
                                              <button
                                                  onClick={() => setSelectedCoachId(coach.id)}
                                                  data-selected={selectedCoachId === coach.id}
                                                  className={`rv-detail-coach-chip rv-detail-coach-${coach.status} ${selectedCoachId === coach.id ? 'is-selected' : ''}`}
                                              >
                                                 <span className={`text-xs sm:text-sm md:text-lg font-bold ${selectedCoachId === coach.id ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-300'} truncate`}>{coach.id}</span>
                                                <StatusIndicator status={coach.status} />
                                            </button>
                                            
                                              {!isLast && (
                                                 <div className="flex items-center justify-center w-4 md:w-8 relative">
                                                    {isUnitCoupler ? (
                                                        <div className="flex flex-col items-center gap-0.5">
                                                            <div className="w-6 h-1.5 bg-slate-800 dark:bg-slate-400 rounded-full"></div>
                                                            <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500">+</div>
                                                        </div>
                                                    ) : (
                                                        <div className="w-4 h-1 bg-slate-300 dark:bg-slate-700"></div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                          <section id="coach-detail-section" className="rv-coach-panel flex min-w-0 flex-1 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4 lg:p-8">
                              <div className="mb-5 flex min-w-0 flex-col gap-4 xl:mb-8 xl:flex-row xl:items-start xl:justify-between">
                                  <div className="rv-coach-tools flex min-w-0 flex-col gap-3">
                                       <div className="min-w-0">
                                            <h2 className="rv-coach-panel-title text-base font-bold text-slate-800 dark:text-slate-200 sm:text-lg md:text-xl">Coach {selectedCoachId} — Wheel arrangement</h2>
                                           <p className="text-xs text-slate-400 dark:text-slate-500 sm:text-sm">{modelComparisonMode ? 'Daily average prediction by model' : wheelViewMode === 'compact' ? 'Select a wheel to view detailed wear analysis' : 'All wheel wear trends'}</p>
                                       </div>
                                          <div className="rv-coach-control-row flex items-center gap-2 sm:gap-3">
                                              <Tabs className="rv-coach-view-toggle shrink-0" value={wheelViewMode} onValueChange={(value) => setWheelViewMode(value as 'compact' | 'detail')}>
                                                  <TabsList>
                                                      <TabsTrigger value="compact">Compact</TabsTrigger>
                                                      <TabsTrigger value="detail">Detail</TabsTrigger>
                                                  </TabsList>
                                              </Tabs>
                                             <label className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-xs font-medium text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200 sm:px-3">
                                                <input
                                                    type="checkbox"
                                                    checked={modelComparisonMode}
                                                    disabled={modelNames.length === 0}
                                                    onChange={(event) => setModelComparisonMode(event.target.checked)}
                                                    className="h-4 w-4 cursor-pointer rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-wait"
                                                />
                                                <span>Compare models</span>
                                            </label>
                                            {!modelComparisonMode && <>
                                             <div className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 sm:px-3">
                                               <input 
                                                   type="checkbox" 
                                                   id="showMinMax" 
                                                   checked={showMinMax} 
                                                   onChange={(e) => setShowMinMax(e.target.checked)} 
                                                   className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                               />
                                               <label htmlFor="showMinMax" className="text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                                                   Show Min/Max
                                               </label>
                                           </div>
                                            <div className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 sm:px-3">
                                               <input 
                                                   type="checkbox" 
                                                   id="showStd" 
                                                   checked={showStd} 
                                                   onChange={(e) => setShowStd(e.target.checked)} 
                                                   className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                               />
                                               <label htmlFor="showStd" className="text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                                                   Show Std Dev
                                               </label>
                                           </div>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                     <button className="flex items-center gap-1 whitespace-nowrap rounded bg-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-300 sm:px-3">
                                                        <span className="sm:hidden">Sample: {sampleRate}</span>
                                                        <span className="hidden sm:inline">Sample Rate: {sampleRate}</span>
                                                       <ChevronDown className="w-3 h-3" />
                                                   </button>
                                               </DropdownMenuTrigger>
                                               <DropdownMenuContent>
                                                   <DropdownMenuRadioGroup value={sampleRate.toString()} onValueChange={(value) => setSampleRate(parseInt(value))}>
                                                       <DropdownMenuRadioItem value="1">1 day</DropdownMenuRadioItem>
                                                       <DropdownMenuRadioItem value="3">3 days</DropdownMenuRadioItem>
                                                       <DropdownMenuRadioItem value="7">7 days</DropdownMenuRadioItem>
                                                       <DropdownMenuRadioItem value="15">15 days</DropdownMenuRadioItem>
                                                       <DropdownMenuRadioItem value="30">30 days</DropdownMenuRadioItem>
                                                </DropdownMenuRadioGroup>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                            </>}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button
                                                    disabled={modelNames.length === 0}
                                                    aria-label={excludedModelName ? `Hide model ${excludedModelName}` : 'Show all models'}
                                                    className="flex min-w-0 max-w-full items-center gap-1 rounded bg-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 disabled:cursor-wait disabled:opacity-60 dark:bg-slate-700 dark:text-slate-300 sm:px-3"
                                                >
                                                    <span className="truncate">{excludedModelName ? `Hidden: ${excludedModelName}` : 'Hide model: None'}</span>
                                                    <ChevronDown className="h-3 w-3 shrink-0" />
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
                                                <DropdownMenuRadioGroup
                                                    value={excludedModelName || '__show_all_models__'}
                                                    onValueChange={(value) => setExcludedModelName(value === '__show_all_models__' ? '' : value)}
                                                >
                                                    <DropdownMenuRadioItem value="__show_all_models__">Show all models</DropdownMenuRadioItem>
                                                    {modelNames.map((modelName: string) => (
                                                        <DropdownMenuRadioItem key={modelName} value={modelName}>
                                                            Hide {modelName}
                                                        </DropdownMenuRadioItem>
                                                    ))}
                                                </DropdownMenuRadioGroup>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                   </div>

                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] sm:gap-4 sm:text-xs xl:justify-end">
                                          {modelComparisonMode ? <>
                                            {modelNames.map((modelName: string) => (
                                                <div key={modelName} className="flex min-w-0 items-center gap-1.5">
                                                    <span className="h-2 w-3 shrink-0 rounded-full" style={{ backgroundColor: getModelColor(modelName) }} />
                                                    <span className="max-w-40 truncate text-slate-600 dark:text-slate-300">{modelName}</span>
                                                </div>
                                            ))}
                                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                                <span className="h-0.5 w-3 shrink-0 bg-green-500" /> Actual SH
                                            </div>
                                          </> : <>
                                           <div className="flex items-center gap-1 md:gap-2 min-w-0">
                                              <div className="w-2 h-2 md:w-3 md:h-3 bg-slate-200 dark:bg-slate-700 rounded border border-slate-300 dark:border-slate-600 flex-shrink-0"></div>
                                              <span className="text-slate-500 dark:text-slate-400 truncate">
                                                 <span>Healthy (&lt;{LIMIT_WARNING}mm)</span>
                                              </span>
                                          </div>
                                           <div className="flex items-center gap-1 md:gap-2 min-w-0">
                                              <div className="w-2 h-2 md:w-3 md:h-3 bg-amber-100 dark:bg-amber-950 rounded border border-amber-500 dark:border-amber-700 flex-shrink-0"></div>
                                              <span className="text-slate-500 dark:text-slate-400 truncate">
                                                 <span>Warning (&gt;{LIMIT_WARNING}mm)</span>
                                              </span>
                                          </div>
                                          <div className="flex items-center gap-1 md:gap-2 min-w-0">
                                              <div className="w-2 h-2 md:w-3 md:h-3 bg-rose-100 dark:bg-rose-950 rounded border border-rose-600 dark:border-rose-700 flex-shrink-0"></div>
                                              <span className="text-slate-500 dark:text-slate-400 truncate">
                                                 <span>Critical (&gt;{LIMIT_CRITICAL}mm)</span>
                                              </span>
                                           </div>
                                          </>}
                                       </div>

                              </div>

                              <div className="rv-coach-metrics" aria-label={`Summary for coach ${selectedCoachId}`}>
                                  <div className="rv-coach-metric"><span>UNIT CONDITION</span><strong className={`rv-metric-${selectedCoachData?.status ?? 'healthy'}`}>{selectedCoachData?.status === 'critical' ? 'CRITICAL' : selectedCoachData?.status === 'warning' ? 'WATCH' : 'NORMAL'}</strong></div>
                                  <div className="rv-coach-metric"><span>WHEEL POSITIONS</span><strong>{selectedCoachData?.wheels.length ?? 0}<small> / 8</small></strong></div>
                                  <div className="rv-coach-metric"><span>FLAGGED WHEELS</span><strong className={flaggedWheelCount > 0 ? 'rv-metric-warning' : ''}>{String(flaggedWheelCount).padStart(2, '0')}<small>{criticalWheelCount > 0 ? ` · ${criticalWheelCount} CRITICAL` : ''}</small></strong></div>
                                  <div className="rv-coach-metric"><span>PEAK WEAR</span><strong>{selectedCoachData?.maxWear?.toFixed(2) ?? '—'}<small> MM</small></strong></div>
                              </div>

                              {wheelViewMode === 'compact' ? (
                                   <div className="relative mx-auto w-full max-w-4xl pl-8 sm:pl-12">
                                      <div className="absolute top-1/2 left-0 w-full h-20 md:h-32 -translate-y-1/2 flex flex-col justify-between pointer-events-none">
                                          <div className="w-full h-1 md:h-2 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
                                          <div className="w-full h-1 md:h-2 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
                                      </div>

                                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 xs:gap-3 sm:gap-4 md:gap-8 relative z-0">
                                          {[0, 1, 2, 3].map(idx => {
                                              const upWheel = wheelsUp.find((w: any) => w.position === `${idx+1}U`);
                                              const downWheel = wheelsDown.find((w: any) => w.position === `${idx+1}D`);

                                              return (
                                                  <div key={idx} className="flex flex-col gap-8 xs:gap-10 sm:gap-12 md:gap-24 items-center">
                                                      {upWheel && <WheelButton wheel={upWheel} onClick={() => handleWheelClick(upWheel)} />}
                                                      {downWheel && <WheelButton wheel={downWheel} onClick={() => handleWheelClick(downWheel)} />}
                                                  </div>
                                              )
                                          })}
                                      </div>

                                      <div className="absolute left-0 top-1 whitespace-nowrap text-[8px] font-bold text-slate-400 dark:text-slate-500 sm:text-[9px] md:top-4 md:text-xs">UP SIDE</div>
                                      <div className="absolute bottom-1 left-0 whitespace-nowrap text-[8px] font-bold text-slate-400 dark:text-slate-500 sm:text-[9px] md:bottom-4 md:text-xs">DOWN SIDE</div>
                                  </div>
                             ) : (
                                   <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 p-1 min-h-0 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                     {selectedCoachData?.wheels.sort((a: any, b: any) => {
                                         const aIsU = a.position.includes('U');
                                         const bIsU = b.position.includes('U');
                                         if (aIsU && !bIsU) return -1;
                                         if (!aIsU && bIsU) return 1;
                                         const aNum = parseInt(a.position);
                                         const bNum = parseInt(b.position);
                                         return aNum - bNum;
                                     }).map((wheel: any) => (
                                              <div key={wheel.id} className="flex h-full min-h-[220px] min-w-0 flex-col rounded-lg border border-slate-200 bg-slate-50 px-1 py-3 dark:border-slate-700 dark:bg-slate-800 sm:min-h-[240px] md:p-4">
                                              <div className="flex items-center justify-center gap-1 md:gap-2 mb-2">
                                                  <div className="text-xs md:text-sm font-bold">{wheel.position}</div>
                                                  <StatusIndicator status={wheel.status} size="sm" />
                                                  {wheel.status !== 'healthy' && (
                                                      <div className={`text-[8px] md:text-[10px] font-bold uppercase px-1 py-0.5 rounded ${wheel.status === 'critical' ? 'bg-rose-600 text-white' : 'bg-amber-500 text-white'}`}>
                                                          {wheel.status}
                                                      </div>
                                                  )}
                                              </div>
                                                <div className="flex min-h-[170px] w-full min-w-0 flex-1 items-center justify-center sm:min-h-[190px]">
                                                   {(wheelTrends[wheel.id] && wheelTrends[wheel.id].length > 0) ? (
                                                        <ResponsiveContainer width="95%" height="95%">
                                                              <ComposedChart data={wheelTrends[wheel.id]} margin={{ top: 1, right: 1, left: 1, bottom: 1 }}>
                                                               <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                                                <XAxis
                                                                    dataKey="date"
                                                                    tick={{fontSize: 8, fill: 'hsl(var(--muted-foreground))'}}
                                                                    tickFormatter={(val) => {
                                                                        const d = new Date(val);
                                                                        return d.getDate().toString();
                                                                    }}
                                                                    tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                                    axisLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                                />
                                                                 <YAxis
                                                                     domain={[30, 36]}
                                                                     tick={{fontSize: 8, fill: 'hsl(var(--muted-foreground))'}}
                                                                     tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                                     axisLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                                     width={20}
                                                                 />
                                                                  {showStd && !modelComparisonMode && <YAxis
                                                                     yAxisId="std"
                                                                     orientation="right"
                                                                     domain={[0, 2]}
                                                                     tick={{fontSize: 7, fill: 'hsl(var(--muted-foreground))'}}
                                                                     tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                                     axisLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                                     width={25}
                                                                 />}
                                                              <Tooltip
                                                                  formatter={(value, name) => [typeof value === 'number' ? value.toFixed(3) : value, name]}
                                                                  contentStyle={{
                                                                      borderRadius: 'var(--radius)',
                                                                      border: '1px solid hsl(var(--border))',
                                                                      background: 'hsl(var(--card))',
                                                                      color: 'hsl(var(--card-foreground))',
                                                                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                                                  }}
                                                                  labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: '0.5rem' }}
                                                                  cursor={{stroke: 'hsl(var(--accent))'}}
                                                              />
                                                              <ReferenceLine y={LIMIT_CRITICAL} stroke="#e11d48" strokeDasharray="2 2" />
                                                              <ReferenceLine y={LIMIT_WARNING} stroke="#f59e0b" strokeDasharray="2 2" />
                                                                {modelComparisonMode ? modelNames.map((modelName: string) => (
                                                                    <Line
                                                                        key={modelName}
                                                                        type="monotone"
                                                                        dataKey={(entry: any) => entry.modelMeans?.[modelName]}
                                                                        stroke={getModelColor(modelName)}
                                                                        strokeWidth={1.5}
                                                                        dot={false}
                                                                        name={modelName}
                                                                        animationDuration={0}
                                                                        connectNulls={true}
                                                                    />
                                                                )) : <Line
                                                                    type="monotone"
                                                                    dataKey="valMean"
                                                                    stroke="#f97316"
                                                                   strokeWidth={1}
                                                                   dot={false}
                                                                   name="Mean"
                                                                    animationDuration={0}
                                                                    connectNulls={true}
                                                                />}
                                                                {!modelComparisonMode && showMinMax && <Line
                                                                   type="monotone"
                                                                   dataKey="valMin"
                                                                   stroke="#3b82f6"
                                                                   strokeWidth={1}
                                                                   dot={false}
                                                                   name="Min"
                                                                   animationDuration={0}
                                                                   connectNulls={true}
                                                               />}
                                                                {!modelComparisonMode && showMinMax && <Line
                                                                   type="monotone"
                                                                   dataKey="valMax"
                                                                   stroke="#ef4444"
                                                                   strokeWidth={1}
                                                                   dot={false}
                                                                   name="Max"
                                                                   animationDuration={0}
                                                                   connectNulls={true}
                                                               />}
                                                                  <Line
                                                                      type="monotone"
                                                                      dataKey="actual"
                                                                      stroke="#22c55e"
                                                                      strokeWidth={1}
                                                                      dot={{ fill: '#22c55e', r: 1 }}
                                                                      name="Actual SH"
                                                                      animationDuration={0}
                                                                      connectNulls={false}
                                                                  />
                                                                  {showStd && !modelComparisonMode && <Bar
                                                                     dataKey="valStd"
                                                                     yAxisId="std"
                                                                     name="Std Dev"
                                                                 >
                                                                     {wheelTrends[wheel.id].map((entry: any, index: number) => (
                                                                         <Cell key={`cell-${index}`} fill={getStdColor(entry.valStd)} />
                                                                     ))}
                                                                 </Bar>}
                                                           </ComposedChart>
                                                      </ResponsiveContainer>
                                                 ) : (
                                                      <div className="flex items-center justify-center h-full text-slate-500 dark:text-slate-400 text-[10px]">Loading...</div>
                                                 )}
                                             </div>
                                         </div>
                                     ))}
                                 </div>
                             )}
                        </section>
                    </main>
                </div>

                 {selectedWheel && (
                       <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-sm sm:p-4">
                           <div className="flex h-[calc(100dvh-1rem)] max-h-[56rem] w-[calc(100vw-1rem)] max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl animate-in fade-in-95 duration-300 dark:bg-slate-900 sm:h-[85vh] sm:w-[90vw] sm:rounded-2xl">
                            
                             <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/50 sm:p-4 md:p-6">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                         <span className="whitespace-nowrap rounded bg-slate-200 px-2 py-1 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300 sm:text-xs">
                                            {selectedTrainId} / {selectedCoachId}
                                        </span>
                                         <h2 className="text-base font-bold text-slate-800 dark:text-slate-200 sm:text-xl md:text-2xl">Wheel Position {selectedWheel.position}</h2>
                                    </div>
                                     <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">Current Wear Value: <strong className="text-slate-800 dark:text-slate-200">{selectedWheel.currentVal} mm</strong></p>
                                </div>
                                <button onClick={closeWheelModal} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                                    <X className="text-slate-500 dark:text-slate-400" />
                                </button>
                            </div>

                              <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4 md:p-6">
                                 <div className="mb-3 flex flex-col items-start justify-between gap-3 sm:mb-4 sm:flex-row sm:items-center">
                                      <h3 className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 sm:text-sm md:text-base">
                                         <Activity className="w-3 h-3 md:w-4 md:h-4 text-indigo-500" /> Wear Level Trend Analysis
                                     </h3>
                                       <div className="flex flex-wrap gap-x-3 gap-y-2 text-[10px] text-slate-500 dark:text-slate-400 sm:gap-4 sm:text-xs">
                                          {modelComparisonMode ? <>
                                              {modelNames.map((modelName: string) => (
                                                  <div key={modelName} className="flex items-center gap-1.5">
                                                      <span className="h-2 w-3 shrink-0 rounded-full" style={{ backgroundColor: getModelColor(modelName) }} />
                                                      <span className="max-w-36 truncate">{modelName}</span>
                                                  </div>
                                              ))}
                                              <div className="flex items-center gap-1.5">
                                                  <span className="h-0.5 w-3 shrink-0 bg-green-500" /> Actual SH
                                              </div>
                                          </> : <>
                                          <div className="flex items-center gap-1">
                                              <div className="w-3 h-1 bg-rose-500"></div> Condemning Limit ({LIMIT_CRITICAL}mm)
                                          </div>
                                         <div className="flex items-center gap-1">
                                             <div className="w-3 h-1 bg-amber-500"></div> Warning Limit ({LIMIT_WARNING}mm)
                                         </div>
                                          <div className="flex items-center gap-1">
                                              <div className="w-3 h-1 bg-green-500"></div> Actual SH
                                          </div>
                                          </>}
                                       </div>
                                </div>

                                  <div className="min-h-[240px] w-full min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50/50 p-2 dark:border-slate-800 dark:bg-black/20 sm:min-h-[300px] sm:p-4">
                                     {(wheelTrends[selectedWheel.id] && wheelTrends[selectedWheel.id].length > 0) ? (
                                          <ResponsiveContainer width="100%" height="100%">
                                              <ComposedChart data={wheelTrends[selectedWheel.id]} margin={{ top: 10, right: 40, left: 10, bottom: 10 }}>
                                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                                  <XAxis
                                                      dataKey="date"
                                                      tick={{fontSize: 12, fill: 'hsl(var(--muted-foreground))'}}
                                                      tickFormatter={(val) => {
                                                          const d = new Date(val);
                                                          return `${d.getDate()}/${d.getMonth()+1}`;
                                                      }}
                                                      tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                      axisLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                  />
                                                  <YAxis
                                                      domain={[30, 36]}
                                                      tick={{fontSize: 12, fill: 'hsl(var(--muted-foreground))'}}
                                                      label={{ value: 'Wear Depth (mm)', angle: -90, position: 'insideLeft', style: { fill: 'hsl(var(--muted-foreground))' } }}
                                                      tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                      axisLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                  />
                                                   {showStd && !modelComparisonMode && <YAxis
                                                      yAxisId="std"
                                                      orientation="right"
                                                      domain={[0, 2]}
                                                      tick={{fontSize: 10, fill: 'hsl(var(--muted-foreground))'}}
                                                      label={{ value: 'Daily Std (mm)', angle: 90, position: 'insideRight', style: { fill: 'hsl(var(--muted-foreground))' } }}
                                                      tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                      axisLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                                                      width={45}
                                                  />}
                                                   <Tooltip
                                                       formatter={(value, name) => [typeof value === 'number' ? value.toFixed(3) : value, name]}
                                                       contentStyle={{
                                                           borderRadius: 'var(--radius)',
                                                           border: '1px solid hsl(var(--border))',
                                                           background: 'hsl(var(--card))',
                                                           color: 'hsl(var(--card-foreground))',
                                                           boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                                       }}
                                                       labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: '0.5rem' }}
                                                       cursor={{stroke: 'hsl(var(--accent))'}}
                                                   />

                                                  <ReferenceLine y={LIMIT_CRITICAL} stroke="#e11d48" strokeDasharray="4 4" label={{ position: 'right', value: 'Limit', fill: '#e11d48', fontSize: 10 }} />
                                                  <ReferenceLine y={LIMIT_WARNING} stroke="#f59e0b" strokeDasharray="4 4" />
                                                  <ReferenceLine x={new Date().toISOString().split('T')[0]} stroke="#3b82f6" strokeDasharray="2 2" label={{ position: 'top', value: 'Today', fill: '#3b82f6', fontSize: 10 }} />

                                                     {modelComparisonMode ? modelNames.map((modelName: string) => (
                                                         <Line
                                                             key={modelName}
                                                             type="monotone"
                                                             dataKey={(entry: any) => entry.modelMeans?.[modelName]}
                                                             stroke={getModelColor(modelName)}
                                                             strokeWidth={2}
                                                             dot={false}
                                                             name={modelName}
                                                             animationDuration={0}
                                                             connectNulls={true}
                                                         />
                                                     )) : <Line
                                                         type="monotone"
                                                         dataKey="valMean"
                                                         stroke="#f97316" // orange
                                                         strokeWidth={2}
                                                         dot={false}
                                                         name="Mean"
                                                         animationDuration={0}
                                                         connectNulls={true}
                                                     />}

                                                    {/* Min line */}
                                                     {!modelComparisonMode && showMinMax && <Line
                                                        type="monotone"
                                                        dataKey="valMin"
                                                        stroke="#3b82f6" // blue
                                                        strokeWidth={2}
                                                        dot={false}
                                                        name="Min"
                                                         animationDuration={0}
                                                         connectNulls={true}
                                                    />}

                                                    {/* Max line */}
                                                     {!modelComparisonMode && showMinMax && <Line
                                                        type="monotone"
                                                        dataKey="valMax"
                                                        stroke="#ef4444" // red
                                                        strokeWidth={2}
                                                        dot={false}
                                                        name="Max"
                                                         animationDuration={0}
                                                         connectNulls={true}
                                                    />}

                                                    {/* Actual line */}
                                                    <Line
                                                        type="monotone"
                                                        dataKey="actual"
                                                        stroke="#22c55e" // green
                                                        strokeWidth={2}
                                                        dot={{ fill: '#22c55e', r: 2 }}
                                                        name="Actual SH"
                                                        animationDuration={0}
                                                        connectNulls={false}
                                                    />

                                                     {showStd && !modelComparisonMode && <Bar
                                                        dataKey="valStd"
                                                        yAxisId="std"
                                                        name="Std Dev"
                                                    >
                                                        {wheelTrends[selectedWheel.id].map((entry: any, index: number) => (
                                                            <Cell key={`cell-${index}`} fill={getStdColor(entry.valStd)} />
                                                        ))}
                                                    </Bar>}

                                             </ComposedChart>
                                         </ResponsiveContainer>
                                     ) : (
                                         <div className="flex items-center justify-center h-full text-slate-500 dark:text-slate-400">Loading trend data...</div>
                                     )}
                                 </div>
                                
                                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-indigo-100 bg-indigo-50 p-3 dark:border-indigo-900 dark:bg-indigo-950/40 sm:mt-4 sm:gap-4 sm:p-4">
                                     <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 sm:h-5 sm:w-5" />
                                     <div className="text-xs md:text-sm text-slate-700 dark:text-slate-300">
                                        <strong>Analysis Insight:</strong> 
                                        {selectedWheel.status === 'healthy' 
                                            ? " Wear rate is nominal. Next scheduled maintenance in 4 months." 
                                            : selectedWheel.status === 'warning' 
                                            ? " Accelerated wear detected. Recommend visual inspection at next depot stop."
                                            : " Critical wear limit approaching within 7 days. Immediate replacement required."}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
};
