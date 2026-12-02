import type {
    Coach,
    FilteredCoach,
    Train,
    Wheel,
    WheelAnalysisResult,
    WheelTrendPoint
} from '@/types/fleet';

export type FleetView = 'FLEET' | 'TRAIN';
export type FleetViewMode = 'trainset' | 'coach';
export type FleetStatusFilter = 'all' | 'critical' | 'warning';
export type CoachTypeFilter = 'all' | 'D' | 'P' | 'M' | 'F';
export type FleetSortMode = 'status' | 'trainset' | 'wear';
export type WheelViewMode = 'compact' | 'detail';

export interface DownloadProgress {
    current: number;
    total: number;
    currentTrain?: string;
    currentCoach?: string;
    cancelled?: boolean;
}

export interface WheelIssue {
    train: string;
    coach: string;
    wheel: Wheel;
}

export interface CoachScreenshot {
    trainId: string;
    coachId: string;
    image: string;
}

export interface FleetDashboardProps {
    fleetData: Train[];
    setView: (view: FleetView) => void;
    setSelectedTrainId: (id: string | null) => void;
    setSelectedCoachId: (id: string | null) => void;
    searchTerm: string;
    setSearchTerm: (term: string) => void;
    viewMode: FleetViewMode;
    setViewMode: (mode: FleetViewMode) => void;
    statusFilter: FleetStatusFilter;
    setStatusFilter: (status: FleetStatusFilter) => void;
    coachTypeFilter: CoachTypeFilter;
    setCoachTypeFilter: (type: CoachTypeFilter) => void;
    sortBy: FleetSortMode;
    setSortBy: (sort: FleetSortMode) => void;
    selectedDate: Date | undefined;
    setSelectedDate: (date: Date | undefined) => void;
    isLoading: boolean;
    loadData: () => Promise<void>;
    filteredItems: Array<Train | FilteredCoach>;
    filteredCriticalCount: number;
    filteredWarningCount: number;
    handleTrainSelect: (id: string) => void;
    handleWheelClick: (wheel: Wheel) => Promise<void>;
    handleAnalysisWheelSelect: (result: WheelAnalysisResult) => void;
    downloadAllCoachViews: () => Promise<void>;
    isDownloading: boolean;
    downloadProgress: DownloadProgress | null;
    criticalIssues: WheelIssue[];
    isMobile: boolean;
    isSidebarOpen: boolean;
    setIsSidebarOpen: (open: boolean) => void;
    loadAnalysis: () => Promise<void>;
    isAnalysisOpen: boolean;
    setIsAnalysisOpen: (open: boolean) => void;
    isAnalysisLoading: boolean;
    analysisError: string | null;
    analysisResults: WheelAnalysisResult[];
    analysisWarningThreshold: number;
    analysisTolerance: number;
    analysisModelNames: string[];
    analysisExcludedModel: string;
    changeAnalysisExcludedModel: (modelName: string) => void;
    analysisStartDate: string;
    changeAnalysisStartDate: (date: string) => void;
}

export interface TrainDetailProps {
    selectedTrainId: string | null;
    setView: (view: FleetView) => void;
    selectedCoachId: string | null;
    setSelectedCoachId: (id: string | null) => void;
    selectedWheel: Wheel | null;
    wheelViewMode: WheelViewMode;
    setWheelViewMode: (mode: WheelViewMode) => void;
    wheelTrends: Record<string, WheelTrendPoint[]>;
    sampleRate: number;
    setSampleRate: (sampleRate: number) => void;
    modelNames: string[];
    excludedModelName: string;
    setExcludedModelName: (modelName: string) => void;
    modelComparisonMode: boolean;
    setModelComparisonMode: (enabled: boolean) => void;
    selectedDate: Date | undefined;
    setSelectedDate: (date: Date | undefined) => void;
    getStdColor: (value: number | null) => string;
    selectedTrainData: Train | undefined;
    selectedCoachData: Coach | undefined;
    handleWheelClick: (wheel: Wheel) => Promise<void>;
    closeWheelModal: () => void;
}
