'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { format } from 'date-fns';
import { Coach, Train, Wheel, WheelAnalysisResult, WheelTrendPoint } from '@/types/fleet';
import { FleetDashboard } from '@/features/fleet/components/FleetDashboard';
import { TrainDetail } from '@/features/fleet/components/TrainDetail';
import { DownloadProgressDialog } from '@/features/fleet/components/DownloadProgressDialog';
import { captureCoachScreenshot, downloadFile, generatePDF } from '@/features/fleet/lib/coach-export';
import { fetchFleet, fetchWheelTrend } from '@/features/fleet/lib/fleet-api';
import { getCriticalWheelIssues, getFilteredFleetItems } from '@/features/fleet/lib/selectors';
import type {
    DownloadProgress,
    FleetDashboardProps,
    FleetView,
    TrainDetailProps
} from '@/features/fleet/types';

const FleetPage = () => {
    const [fleetData, setFleetData] = useState<Train[]>([]);
    const [view, setView] = useState<FleetView>('FLEET');
    const [selectedTrainId, setSelectedTrainId] = useState<string | null>(null);
    const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);
    const [selectedWheel, setSelectedWheel] = useState<Wheel | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState<'trainset' | 'coach'>('coach');
    const [statusFilter, setStatusFilter] = useState<'all' | 'critical' | 'warning'>('all');
    const [coachTypeFilter, setCoachTypeFilter] = useState<'all' | 'D' | 'P' | 'M' | 'F'>('all');
    const [sortBy, setSortBy] = useState<'status' | 'trainset' | 'wear'>('status');
    const [wheelViewMode, setWheelViewMode] = useState<'compact' | 'detail'>('detail');
    const [wheelTrends, setWheelTrends] = useState<Record<string, WheelTrendPoint[]>>({});
    const [modelNames, setModelNames] = useState<string[]>([]);
    const [excludedModelName, setExcludedModelName] = useState('');
    const [modelComparisonMode, setModelComparisonMode] = useState(false);
    const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);
    const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);
    const [analysisResults, setAnalysisResults] = useState<WheelAnalysisResult[]>([]);
    const [analysisModelNames, setAnalysisModelNames] = useState<string[]>([]);
    const [analysisExcludedModel, setAnalysisExcludedModel] = useState('');
    const [analysisWarningThreshold, setAnalysisWarningThreshold] = useState(34);
    const [analysisTolerance, setAnalysisTolerance] = useState(0.5);
    const [analysisStartDate, setAnalysisStartDate] = useState('2024-08-01');
    const [sampleRate, setSampleRate] = useState<number>(3);
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
    const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
    const cancelledRef = useRef(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const isMobile = useIsMobile();

    const getStdColor = (val: number | null) => {
        if (!val || val <= 0.5) return '#6b7280';
        if (val > 0.8) return '#ef4444';
        return '#f59e0b';
    };

    const [isClient, setIsClient] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Load wheel trends concurrently so the coach view waits for the slowest wheel only.
    const loadAllWheelTrends = async (coach: Coach) => {
        const trends = await Promise.all(coach.wheels.map(async wheel => {
            const [trainId, coachId, wheelId] = wheel.id.split('-');
            const trend = await fetchWheelTrend(trainId, coachId, wheelId, sampleRate, selectedDate, excludedModelName, modelComparisonMode);
            return [wheel.id, trend] as const;
        }));
        setWheelTrends(prev => ({ ...prev, ...Object.fromEntries(trends) }));
    };

    const loadData = async () => {
        setIsLoading(true);
        const data = await fetchFleet(selectedDate);
        setFleetData(data);
        setIsClient(true);
        setIsLoading(false);
    };

    const loadAnalysis = async (excludedModel = analysisExcludedModel, startDate = analysisStartDate) => {
        setIsAnalysisOpen(true);
        setIsAnalysisLoading(true);
        setAnalysisError(null);
        try {
            const params = new URLSearchParams({ start_date: startDate });
            if (excludedModel) params.set('exclude_model', excludedModel);
            const response = await fetch(`/api/analysis?${params.toString()}`, { cache: 'no-store' });
            if (!response.ok) throw new Error(`Analysis request failed (${response.status})`);
            const payload = await response.json();
            setAnalysisResults(payload.results ?? []);
            setAnalysisModelNames(payload.modelNames ?? []);
            setAnalysisExcludedModel(payload.excludedModel ?? excludedModel);
            setAnalysisWarningThreshold(payload.warningThreshold ?? 34);
            setAnalysisTolerance(payload.matchTolerance ?? 0.5);
            setAnalysisStartDate(payload.startDate ?? startDate);
        } catch (error) {
            console.error('Error loading wheel analysis:', error);
            setAnalysisError('Could not load the wheel analysis. Check the connection and try again.');
        } finally {
            setIsAnalysisLoading(false);
        }
    };

    const changeAnalysisExcludedModel = (modelName: string) => {
        setAnalysisExcludedModel(modelName);
        loadAnalysis(modelName, analysisStartDate);
    };

    const changeAnalysisStartDate = (startDate: string) => {
        setAnalysisStartDate(startDate);
        loadAnalysis(analysisExcludedModel, startDate);
    };

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (isClient) {
            loadData();
        }
    }, [selectedDate]);

    useEffect(() => {
        if (view !== 'TRAIN' || modelNames.length > 0) return;

        fetch('/api/predictions?model_names=true')
            .then(response => {
                if (!response.ok) throw new Error(`Model list request failed (${response.status})`);
                return response.json();
            })
            .then((names: unknown) => {
                if (Array.isArray(names)) {
                    setModelNames(names.filter((name): name is string => typeof name === 'string'));
                }
            })
            .catch(error => console.error('Error fetching model names:', error));
    }, [view, modelNames.length]);

    const selectedTrainData = useMemo(() =>
        fleetData.find(t => t.id === selectedTrainId),
    [fleetData, selectedTrainId]);

    const selectedCoachData = useMemo(() =>
        selectedTrainData?.coaches.find(c => c.id === selectedCoachId),
    [selectedTrainData, selectedCoachId]);

    useEffect(() => {
        setWheelTrends({}); // Clear cached trends when chart filters change
    }, [sampleRate, excludedModelName, modelComparisonMode]);

    useEffect(() => {
        if (wheelViewMode === 'detail' && selectedCoachData) {
            loadAllWheelTrends(selectedCoachData);
        }
    }, [wheelViewMode, selectedCoachData, sampleRate, selectedDate, excludedModelName, modelComparisonMode]);

    const criticalIssues = useMemo(() => isClient ? getCriticalWheelIssues(fleetData) : [], [fleetData, isClient]);

    const filteredItems = useMemo(() => getFilteredFleetItems(fleetData, {
        viewMode,
        searchTerm,
        statusFilter,
        coachTypeFilter,
        sortBy
    }), [fleetData, viewMode, searchTerm, statusFilter, coachTypeFilter, sortBy]);

    const filteredCriticalCount = useMemo(() => {
        if (statusFilter === 'warning') return 0;
        return filteredItems.filter(item => item.status === 'critical').length;
    }, [filteredItems, statusFilter]);

    const filteredWarningCount = useMemo(() => {
        if (statusFilter === 'critical') return 0;
        return filteredItems.filter(item => item.status === 'warning').length;
    }, [filteredItems, statusFilter]);

    const handleTrainSelect = (id: string) => {
        setSelectedTrainId(id);
        const train = fleetData.find(t => t.id === id);
        if (train && train.coaches.length > 0) {
            // Default to the first coach when a train is selected
            setSelectedCoachId(train.coaches[0].id);
        }
        setView('TRAIN');
    };

    const handleWheelClick = async (wheel: Wheel) => {
        setSelectedWheel(wheel);
        if (!wheelTrends[wheel.id]) {
            const [trainId, coachId, wheelId] = wheel.id.split('-');
            const trend = await fetchWheelTrend(trainId, coachId, wheelId, sampleRate, selectedDate, excludedModelName, modelComparisonMode);
            setWheelTrends(prev => ({...prev, [wheel.id]: trend}));
        }
    };

    const handleAnalysisWheelSelect = (result: WheelAnalysisResult) => {
        const train = fleetData.find(item => item.id === result.trainId);
        const coach = train?.coaches.find(item => item.id === result.coachId);
        const wheel = coach?.wheels.find(item => item.position === result.wheelId);
        if (!train || !coach || !wheel) return;

        setSelectedWheel(null);
        setSelectedTrainId(train.id);
        setSelectedCoachId(coach.id);
        setWheelViewMode('detail');
        setView('TRAIN');
        setIsSidebarOpen(false);
        setIsAnalysisOpen(false);
        void handleWheelClick(wheel);
    };

    const downloadAllCoachViews = async () => {
        if (isDownloading) return;
        
        setIsDownloading(true);
        setDownloadProgress({ current: 0, total: fleetData.length, cancelled: false });
        cancelledRef.current = false;
        
        try {
            let totalCoachesProcessed = 0;
            
            // Process each train separately
            for (let trainIndex = 0; trainIndex < fleetData.length; trainIndex++) {
                // Check if cancelled
                if (cancelledRef.current) {
                    break;
                }
                const train = fleetData[trainIndex];
                
                    // Check if cancelled
                    if (cancelledRef.current) {
                        break;
                    }
                    
                    // Update progress for current train
                    setDownloadProgress({ 
                        current: trainIndex + 1, 
                        total: fleetData.length,
                        currentTrain: train.id,
                        currentCoach: 'Starting...',
                        cancelled: false
                    });
                
                try {
                    // Capture screenshots for all coaches in this train
                    const trainScreenshots: Array<{ trainId: string; coachId: string; image: string }> = [];
                    
                    for (let coachIndex = 0; coachIndex < train.coaches.length; coachIndex++) {
                        const coach = train.coaches[coachIndex];
                        
                        // Check if cancelled
                        if (cancelledRef.current) {
                            break;
                        }
                        
                        setDownloadProgress({ 
                            current: trainIndex + 1, 
                            total: fleetData.length,
                            currentTrain: train.id,
                            currentCoach: `Coach ${coach.id} (${coachIndex + 1}/${train.coaches.length})`,
                            cancelled: false
                        });
                        
                        try {
                            // Navigate to coach detail view
                            setSelectedTrainId(train.id);
                            setSelectedCoachId(coach.id);
                            setView('TRAIN');
                            
                            // Wait for charts to render and capture screenshot
                            const image = await captureCoachScreenshot(train.id, coach.id);
                            trainScreenshots.push({ trainId: train.id, coachId: coach.id, image });
                            
                            // Delay between captures for better quality
                            await new Promise(resolve => setTimeout(resolve, 1000));
                            
                        } catch (error) {
                            console.error(`Failed to capture ${train.id}-${coach.id}:`, error);
                            // Continue with next coach even if one fails
                        }
                    }
                    
                    // Generate and download PDF for this specific train
                    if (trainScreenshots.length > 0) {
                        const pdfBlob = await generatePDF(trainScreenshots);
                        const filename = `train-${train.id}-all-coaches-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.pdf`;
                        downloadFile(pdfBlob, filename);
                        
                        totalCoachesProcessed += trainScreenshots.length;
                        console.log(`Downloaded PDF for ${train.id} with ${trainScreenshots.length} coaches`);
                    }
                    
                    // Delay between trains to prevent browser overload
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    
                } catch (error) {
                    console.error(`Failed to process train ${train.id}:`, error);
                    // Continue with next train
                }
            }
            
            if (cancelledRef.current) {
                alert('Screenshot capture was cancelled.');
            } else if (totalCoachesProcessed === 0) {
                alert('No screenshots were captured. Please try again.');
            } else {
                alert(`Successfully downloaded ${fleetData.length} PDF files with ${totalCoachesProcessed} total coach views!`);
            }
            
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download coach views. Please try again.');
        } finally {
            setIsDownloading(false);
            setDownloadProgress(null);
        }
    };

    const closeWheelModal = () => {
        setSelectedWheel(null);
    };

    const cancelDownload = () => {
        cancelledRef.current = true;
        setDownloadProgress(prev => prev ? {...prev, cancelled: true} : null);
    };

    if (!isClient || isLoading) {
        return (
            <div className="rv-loading-screen">
                <div className="rv-loading-wordmark" aria-label="RailView"><span>RAIL<span>VIEW</span></span></div>
                <div className="rv-loading-line" />
                <p>ESTABLISHING NETWORK LINK<span> / LOADING FLEET DATA</span></p>
                <div className="rv-loading-ticks" aria-hidden="true">|||||||||||||||||||||||||||||||||||||||||||||</div>
                </div>
        );
    }
    
    

    const dashboardProps: FleetDashboardProps = {
        fleetData, setView, setSelectedTrainId, setSelectedCoachId, searchTerm, setSearchTerm,
        viewMode, setViewMode, statusFilter, setStatusFilter, coachTypeFilter, setCoachTypeFilter,
        sortBy, setSortBy, selectedDate, setSelectedDate, isLoading, loadData,
        filteredItems, filteredCriticalCount, filteredWarningCount, handleTrainSelect,
        handleWheelClick, handleAnalysisWheelSelect, downloadAllCoachViews, isDownloading,
        downloadProgress, criticalIssues, isMobile, isSidebarOpen, setIsSidebarOpen,
        loadAnalysis, isAnalysisOpen, setIsAnalysisOpen, isAnalysisLoading, analysisError,
        analysisResults, analysisWarningThreshold, analysisTolerance, analysisModelNames,
        analysisExcludedModel, changeAnalysisExcludedModel, analysisStartDate, changeAnalysisStartDate
    };
    const trainDetailProps: TrainDetailProps = {
        selectedTrainId, setView, selectedCoachId, setSelectedCoachId, selectedWheel,
        wheelViewMode, setWheelViewMode, wheelTrends, sampleRate, setSampleRate,
        modelNames, excludedModelName, setExcludedModelName, modelComparisonMode,
        setModelComparisonMode, selectedDate, setSelectedDate, getStdColor,
        selectedTrainData, selectedCoachData, handleWheelClick, closeWheelModal
    };

    return (
        <>
            <DownloadProgressDialog progress={downloadProgress} onCancel={cancelDownload} />
            <div className="relative">
                {view === 'FLEET' ? <FleetDashboard {...dashboardProps} /> : <TrainDetail {...trainDetailProps} />}
                {isMobile && isSidebarOpen && (
                    <div 
                        className="fixed inset-0 bg-black bg-opacity-50 z-10 md:hidden"
                        onClick={() => setIsSidebarOpen(false)}
                    />
                )}
            </div>
        </>
    );
};

export default FleetPage;
