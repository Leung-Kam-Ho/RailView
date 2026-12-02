import type { DownloadProgress } from '@/features/fleet/types';

interface DownloadProgressDialogProps {
    progress: DownloadProgress | null;
    onCancel: () => void;
}

export const DownloadProgressDialog = ({ progress, onCancel }: DownloadProgressDialogProps) => {
    if (!progress) return null;

    const progressPercent = progress.total > 0 ? (progress.current / progress.total) * 100 : 0;

    return (
        <div className="rv-progress-overlay fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <section className="rv-progress-card mx-4 w-full max-w-md p-4 md:p-6" role="dialog" aria-modal="true" aria-labelledby="download-progress-title">
                <div className="mb-4 flex items-center gap-3">
                    <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-green-600" />
                    <h2 id="download-progress-title" className="text-base font-semibold text-slate-800 dark:text-slate-200 md:text-lg">
                        Downloading coach views
                    </h2>
                </div>

                <div className="mb-2">
                    <div className="mb-1 flex justify-between text-xs text-slate-600 dark:text-slate-400 md:text-sm">
                        <span>Trainsets</span>
                        <span>{progress.current} / {progress.total}</span>
                    </div>
                    <div className="rv-progress-track h-2 w-full" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.current}>
                        <div className="rv-progress-fill h-2 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                    </div>
                </div>

                {progress.currentTrain && (
                    <div className="rv-progress-detail mb-4 p-2 md:p-3">
                        <div className="text-xs font-medium text-slate-700 dark:text-slate-300 md:text-sm">Current train: {progress.currentTrain}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 md:text-sm">Processing: {progress.currentCoach || 'Starting…'}</div>
                    </div>
                )}

                <button onClick={onCancel} className="rv-progress-cancel mt-4 w-full px-3 py-2 text-sm transition-colors md:px-4">
                    Cancel export
                </button>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 md:text-sm">
                    Capturing coach views. This may take several minutes.
                </p>
            </section>
        </div>
    );
};
