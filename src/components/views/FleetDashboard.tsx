import React from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    ResponsiveContainer, ReferenceLine, Area, ComposedChart, BarChart, Bar, Cell
} from 'recharts';
import {
    AlertTriangle, Train as TrainIcon, Search, ChevronRight, Activity,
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
import { WheelAnalysisDialog } from '@/components/views/WheelAnalysisDialog';

const LIMIT_WARNING = 34.0;
const LIMIT_CRITICAL = 35.0;

export const FleetDashboard = (props: any) => {
    const { fleetData, setFleetData, view, setView, selectedTrainId, setSelectedTrainId, selectedCoachId, setSelectedCoachId, selectedWheel, setSelectedWheel, searchTerm, setSearchTerm, viewMode, setViewMode, statusFilter, setStatusFilter, coachTypeFilter, setCoachTypeFilter, sortBy, setSortBy, wheelViewMode, setWheelViewMode, wheelTrends, setWheelTrends, sampleRate, setSampleRate, selectedDate, setSelectedDate, downloadProgress, setDownloadProgress, cancelledRef, isDownloading, setIsDownloading, isSidebarOpen, setIsSidebarOpen, isMobile, getStdColor, isClient, setIsClient, isLoading, setIsLoading, loadAllWheelTrends, loadData, selectedTrainData, selectedCoachData, criticalIssues, filteredItems, filteredCriticalCount, filteredWarningCount, handleTrainSelect, handleWheelClick, handleAnalysisWheelSelect, downloadAllCoachViews, closeWheelModal, cancelDownload, loadAnalysis, isAnalysisOpen, setIsAnalysisOpen, isAnalysisLoading, analysisError, analysisResults, analysisWarningThreshold, analysisTolerance, analysisModelNames, analysisExcludedModel, changeAnalysisExcludedModel, analysisStartDate, changeAnalysisStartDate } = props;

        const filteredFleet = fleetData.filter((t: any) => 
            t.id.toLowerCase().includes(searchTerm.toLowerCase())
        );

        return (
            <div className="flex min-h-screen w-full min-w-0 bg-slate-50 dark:bg-slate-900 font-sans text-slate-800 dark:text-slate-200 overflow-x-hidden">
                <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-x-hidden">
                    <header className="flex w-full flex-col gap-3 border-b border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950 sm:p-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:p-6">
                             <div className="flex w-full min-w-0 items-center justify-between lg:w-auto lg:flex-none">
                                 <div className="flex min-w-0 items-center gap-2 md:gap-3">
                                     <button
                                         onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                                         className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors md:hidden"
                                     >
                                         <Menu className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                                     </button>
                                      <div className="min-w-0">
                                         <h1 className="text-base md:text-xl lg:text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1 md:gap-2 truncate">
                                             <TrainIcon className="w-4 h-4 md:w-5 md:h-5 text-indigo-600 flex-shrink-0" /> <span className="truncate">{'RailView'}</span>
                                         </h1>
                                         {selectedDate && (
                                             <p className="text-[9px] md:text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                                                 {format(selectedDate, 'PPP')}
                                             </p>
                                         )}
                                     </div>
                                 </div>
                             </div>
                          <div className="grid w-full min-w-0 grid-cols-3 items-center gap-2 sm:flex sm:flex-wrap lg:w-auto lg:flex-1 lg:justify-end lg:gap-3">
                                 <div className="relative col-span-3 min-w-0 sm:flex-1 lg:w-44 lg:flex-none xl:w-60">
                                     <Search className="absolute left-2 top-2 text-slate-400 dark:text-slate-500 w-3 h-3" />
                                     <input
                                         type="text"
                                         placeholder="Search..."
                                         aria-label="Search trains and coaches"
                                         className="h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white py-1.5 pl-7 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                               
                                <Popover>
                                    <PopoverTrigger asChild>
                             <button
                                         aria-label={selectedDate ? `Selected date: ${format(selectedDate, 'PPP')}` : 'Choose date'}
                                         className="flex h-9 min-w-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 sm:px-3"
                                    >
                                        <CalendarIcon className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                                        <span className="hidden sm:inline">{selectedDate ? format(selectedDate, 'PPP') : 'Date'}</span>
                                    </button>
                                    </PopoverTrigger>
                                   <PopoverContent className="w-auto p-0" align="start">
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
                                  <Tabs className="w-full sm:w-auto" value={viewMode} onValueChange={(value) => setViewMode(value as 'trainset' | 'coach')}>
                                      <TabsList className="grid h-9 w-full grid-cols-2 text-xs sm:w-36">
                                         <TabsTrigger value="trainset">Train</TabsTrigger>
                                         <TabsTrigger value="coach">Coach</TabsTrigger>
                                     </TabsList>
                                 </Tabs>

                                <button
                                    onClick={loadData}
                                    disabled={isLoading}
                                     aria-label={isLoading ? 'Fetching data' : 'Fetch data'}
                                     className="flex h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-indigo-600 px-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400 sm:px-3"
                                >
                                    <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                                    <span className="hidden md:inline">{isLoading ? 'Fetching...' : 'Fetch'}</span>
                                </button>

                                <button
                                    onClick={() => loadAnalysis()}
                                    disabled={isAnalysisLoading}
                                    aria-label="Analyze wheel predictions"
                                    className="flex h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-sky-700 px-2 text-xs font-medium text-white hover:bg-sky-800 disabled:cursor-wait disabled:opacity-70 sm:px-3"
                                >
                                    <Activity className={`h-3.5 w-3.5 ${isAnalysisLoading ? 'animate-pulse' : ''}`} />
                                    <span className="hidden md:inline">Analyze</span>
                                </button>
                                 
                                <button
                                    onClick={downloadAllCoachViews}
                                    disabled={isDownloading || fleetData.length === 0}
                                     aria-label="Download all coach views"
                                     className="flex h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-green-600 px-2 text-xs font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-400 sm:px-3"
                                >
                                    <Download className={`w-3 h-3 ${isDownloading ? 'animate-pulse' : ''}`} />
                                    <span className="hidden md:inline">{downloadProgress ? `Train ${downloadProgress.current}/${downloadProgress.total}` : 'Download All'}</span>
                                </button>
                         </div>
                     </header>

                       <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 sm:px-4 lg:px-6">
                            <div className="min-w-0">
                             Critical: {filteredCriticalCount} | Warning: {filteredWarningCount}
                           </div>
                            <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
                               <div className="flex rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden text-[10px] font-medium">
                                   <button onClick={() => setStatusFilter('all')} className={`flex items-center gap-0.5 px-2 py-1 border-r border-slate-300 dark:border-slate-600 transition-colors ${statusFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>All</button>
                                   <button onClick={() => setStatusFilter('critical')} className={`flex items-center gap-0.5 px-2 py-1 border-r border-slate-300 dark:border-slate-600 transition-colors ${statusFilter === 'critical' ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950'}`}>
                                       <div className="w-1.5 h-1.5 bg-rose-600 rounded-full"></div> Crit
                                   </button>
                                   <button onClick={() => setStatusFilter('warning')} className={`flex items-center gap-0.5 px-2 py-1 transition-colors ${statusFilter === 'warning' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950'}`}>
                                       <div className="w-1.5 h-1.5 bg-amber-500 rounded-full"></div> Warn
                                   </button>
                              </div>
                               {viewMode === 'coach' && (
                                   <>
                                        <div className="flex rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden text-[10px] font-medium">
                                            <button onClick={() => setCoachTypeFilter('all')} className={`flex items-center gap-0.5 px-2 py-1 border-r border-slate-300 dark:border-slate-600 transition-colors ${coachTypeFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>All</button>
                                            <button onClick={() => setCoachTypeFilter('D')} className={`flex items-center gap-0.5 px-2 py-1 border-r border-slate-300 dark:border-slate-600 transition-colors ${coachTypeFilter === 'D' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>D</button>
                                            <button onClick={() => setCoachTypeFilter('P')} className={`flex items-center gap-0.5 px-2 py-1 border-r border-slate-300 dark:border-slate-600 transition-colors ${coachTypeFilter === 'P' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>P</button>
                                            <button onClick={() => setCoachTypeFilter('M')} className={`flex items-center gap-0.5 px-2 py-1 border-r border-slate-300 dark:border-slate-600 transition-colors ${coachTypeFilter === 'M' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>M</button>
                                            <button onClick={() => setCoachTypeFilter('F')} className={`flex items-center gap-0.5 px-2 py-1 transition-colors ${coachTypeFilter === 'F' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>F</button>
                                        </div>
                                       <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                 <button className="flex max-w-full items-center gap-1 whitespace-nowrap rounded bg-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-300 sm:px-3">
                                                     <span className="sm:hidden">Sort: {sortBy === 'status' ? 'Status' : sortBy === 'trainset' ? 'Train' : 'Wear'}</span>
                                                     <span className="hidden sm:inline">Sort By: {sortBy === 'status' ? 'Status' : sortBy === 'trainset' ? 'Trainset' : 'Wear (Highest First)'}</span>
                                                    <ChevronDown className="w-3 h-3" />
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuRadioGroup value={sortBy} onValueChange={(value) => setSortBy(value as 'status' | 'trainset' | 'wear')}>
                                                    <DropdownMenuRadioItem value="status">Status</DropdownMenuRadioItem>
                                                    <DropdownMenuRadioItem value="trainset">Trainset</DropdownMenuRadioItem>
                                                    <DropdownMenuRadioItem value="wear">Wear (Highest First)</DropdownMenuRadioItem>
                                                </DropdownMenuRadioGroup>
                                            </DropdownMenuContent>
                                       </DropdownMenu>
                                   </>
                               )}
                          </div>
                      </div>

                    <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-4 lg:p-6">
                          {viewMode === 'trainset' ? (
                              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1 md:gap-2 lg:gap-3 xl:gap-4 p-1 md:p-0 w-full">
                                  {(filteredItems as Train[]).map(train => (
                                     <button
                                         key={train.id}
                                         onClick={() => handleTrainSelect(train.id)}
                                         className={`
                                              relative group p-2 md:p-3 lg:p-4 rounded-xl border transition-all duration-200 flex flex-col items-center justify-center gap-1 md:gap-2 lg:gap-3 h-24 md:h-28 lg:h-32
                                             ${train.status === 'critical' ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/50 hover:bg-rose-100 dark:hover:bg-rose-950 hover:border-rose-300 dark:hover:border-rose-800' :
                                             train.status === 'warning' ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-950 hover:border-amber-300 dark:hover:border-amber-800' :
                                             'bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800/50 hover:bg-green-100 dark:hover:bg-green-950 hover:border-green-300 dark:hover:border-green-800'}
                                         `}
                                     >
                                         <div className="flex items-center justify-between w-full absolute top-3 px-3">
                                             <StatusIndicator status={train.status} />
                                             <ChevronRight className={`w-4 h-4 ${train.status === 'critical' ? 'text-rose-400' : 'text-slate-300 dark:text-slate-600'}`} />
                                         </div>
                                         <TrainIcon className={`w-8 h-8 ${train.status === 'critical' ? 'text-rose-600' : train.status === 'warning' ? 'text-amber-600' : 'text-green-600 group-hover:text-green-700'}`} />
                                         <span className="font-bold text-lg text-slate-700 dark:text-slate-300">{train.id}</span>
                                     </button>
                                 ))}
                             </div>
                          ) : (
                               <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1 md:gap-2 lg:gap-3 xl:gap-4 p-1 md:p-0 w-full">
                                   {(filteredItems as FilteredCoach[]).map(coach => (
                                         <button
                                             key={`${coach.trainId}-${coach.id}`}
                                             onClick={() => { setSelectedTrainId(coach.trainId); setSelectedCoachId(coach.id); setView('TRAIN'); }}
                                             className={`
                                                 relative group p-3 md:p-4 rounded-xl border transition-all duration-200 flex flex-col items-center justify-center gap-2 md:gap-3 h-28 md:h-32
                                                 ${coach.status === 'critical' ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/50 hover:bg-rose-100 dark:hover:bg-rose-950 hover:border-rose-300 dark:hover:border-rose-800' :
                                                 coach.status === 'warning' ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-950 hover:border-amber-300 dark:hover:border-amber-800' :
                                                 'bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800/50 hover:bg-green-100 dark:hover:bg-green-950 hover:border-green-300 dark:hover:border-green-800'}
                                             `}
                                         >
                                             <div className="flex items-center justify-between w-full absolute top-3 px-3">
                                                 <StatusIndicator status={coach.status} />
                                                 <ChevronRight className={`w-4 h-4 ${coach.status === 'critical' ? 'text-rose-400' : 'text-slate-300 dark:text-slate-600'}`} />
                                             </div>
                                              <div className="text-center">
                                                  <div className="font-bold text-xl text-slate-700 dark:text-slate-300">{coach.id}</div>
                                                  <div className="text-sm text-slate-500 dark:text-slate-400">{coach.trainId}</div>
                                                  {coach.status !== 'healthy' && <div className="text-xs font-mono text-slate-600 dark:text-slate-400 mt-1">{coach.maxWear.toFixed(2)}mm</div>}
                                              </div>
                                         </button>
                                     ))}
                             </div>
                         )}
                     </main>
                </div>

                <div className={`${isMobile ? 'fixed inset-y-0 right-0 w-[min(20rem,88vw)] sm:w-80' : 'w-80 shrink-0'} z-20 flex min-h-screen flex-col border-l bg-white shadow-xl transition-transform duration-300 dark:bg-slate-950 ${isMobile ? 'border-l-0' : 'border-slate-200 dark:border-slate-800'} ${isMobile && !isSidebarOpen ? 'translate-x-full' : 'translate-x-0'}`}>
                    <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                        <h2 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <AlertTriangle className="text-rose-500 w-5 h-5" /> Action Required
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Wheels requiring attention ({LIMIT_WARNING}mm+)</p>
                    </div>
                    <div className="overflow-y-auto flex-1 p-2">
                        {criticalIssues.map((issue: any, idx: number) => (
                            <div 
                                key={idx} 
                                onClick={() => {
                                    handleTrainSelect(issue.train);
                                    setSelectedCoachId(issue.coach);
                                    handleWheelClick(issue.wheel);
                                }}
                                className={`border-l-4 ${issue.wheel.status === 'critical' ? 'border-l-rose-500' : 'border-l-amber-500'} bg-white dark:bg-slate-800 p-3 mb-2 rounded-r-lg cursor-pointer transition-colors group`}
                            >
                                <div className="flex justify-between items-center">
                                     <div>
                                         <div className="font-semibold text-slate-700 dark:text-slate-300">{issue.train} / {issue.coach} - {issue.wheel.position}</div>
                                          <div className="text-lg font-mono font-bold text-slate-800 dark:text-slate-200">{issue.wheel.meanVal}mm <span className="text-xs text-slate-500">Mean Wear</span></div>
                                     </div>
                                     <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-indigo-500" />
                                 </div>
                            </div>
                        ))}
                    </div>
                </div>
                <WheelAnalysisDialog
                    open={isAnalysisOpen}
                    loading={isAnalysisLoading}
                    error={analysisError}
                    results={analysisResults}
                    warningThreshold={analysisWarningThreshold}
                    matchTolerance={analysisTolerance}
                    modelNames={analysisModelNames}
                    excludedModel={analysisExcludedModel}
                    startDate={analysisStartDate}
                    onClose={() => setIsAnalysisOpen(false)}
                    onRetry={() => loadAnalysis()}
                    onExcludedModelChange={changeAnalysisExcludedModel}
                    onStartDateChange={changeAnalysisStartDate}
                    onSelectWheel={handleAnalysisWheelSelect}
                />
            </div>
        );
};
