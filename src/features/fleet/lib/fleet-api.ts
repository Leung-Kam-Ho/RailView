import { Coach, Train, Wheel, WheelTrendPoint } from '@/types/fleet';
import { compareCoachFormation, LIMIT_CRITICAL, LIMIT_WARNING } from '@/features/fleet/lib/fleet-status';

interface FleetPredictionRecord {
    TrainID: string;
    CoachID: string;
    WheelID: string;
    mean: number;
    max: number;
    min: number;
    std: number;
}

interface TrendPredictionRecord {
    date: string;
    mean: number;
    min: number;
    max: number;
    std: number;
    modelName?: string;
}

interface MeasurementPoint {
    date: string;
    sh: number;
}

type MeasurementSegment = MeasurementPoint[];

// Fetch and build the Fleet Structure from MongoDB aggregated data
export const fetchFleet = async (date?: Date): Promise<Train[]> => {
    try {
        const fleetDateParam = date ? `?date=${date.toISOString().split('T')[0]}` : '';
        const response = await fetch(`/api/predictions${fleetDateParam}`);
        if (!response.ok) throw new Error(`Fleet request failed (${response.status})`);
        const records = await response.json() as FleetPredictionRecord[];

        // Group records by train, coach, wheel
        const grouped: Record<string, Record<string, Record<string, FleetPredictionRecord>>> = {};
        records.forEach(record => {
            const trainId = record.TrainID;
            const coachId = record.CoachID;
            const wheelId = record.WheelID;
            if (!grouped[trainId]) grouped[trainId] = {};
            if (!grouped[trainId][coachId]) grouped[trainId][coachId] = {};
            grouped[trainId][coachId][wheelId] = record;
        });

        const fleet: Train[] = [];
        for (const trainId in grouped) {
            const coaches: Coach[] = [];
            let trainStatus: 'healthy' | 'warning' | 'critical' = 'healthy';

            // Calculate baseIndex for coach order
            const trainNum = parseInt(trainId.slice(2));
            const baseIndex = 1 + (trainNum - 1) * 3;
            const coachIds = [
                `D${baseIndex.toString().padStart(3, '0')}`,   `P${baseIndex.toString().padStart(3, '0')}`,   `M${baseIndex.toString().padStart(3, '0')}`,
                `M${(baseIndex+1).toString().padStart(3, '0')}`, `P${(baseIndex+1).toString().padStart(3, '0')}`, `F${(baseIndex+1).toString().padStart(3, '0')}`,
                `M${(baseIndex+2).toString().padStart(3, '0')}`, `P${(baseIndex+2).toString().padStart(3, '0')}`, `D${(baseIndex+2).toString().padStart(3, '0')}`
            ];

            const coachMap = grouped[trainId];
            for (const coachId in coachMap) {
                const wheels: Wheel[] = [];
                let coachStatus: 'healthy' | 'warning' | 'critical' = 'healthy';

                const wheelMap = coachMap[coachId];
                for (const wheelId in wheelMap) {
                    const record = wheelMap[wheelId];

                     const currentVal = record.mean.toFixed(2);

                      // Wear status increases as the mean reaches the configured limits.
                      const meanVal = record.mean;
                     let status: 'healthy' | 'warning' | 'critical' = 'healthy';
                     if (meanVal >= LIMIT_CRITICAL) {
                         status = 'critical';
                     } else if (meanVal >= LIMIT_WARNING) {
                         status = 'warning';
                     }

                      wheels.push({
                          id: `${trainId}-${coachId}-${wheelId}`,
                          position: wheelId,
                          status: status,
                          currentVal: currentVal,
                          meanVal: record.mean.toFixed(2),
                          trend: [] // Will load on demand
                      });

                    if (status === 'critical') coachStatus = 'critical';
                    else if (status === 'warning' && coachStatus !== 'critical') coachStatus = 'warning';
                }

                const maxWear = Math.max(...wheels.map(w => parseFloat(w.meanVal)));
                const index = coachIds.indexOf(coachId);
                 coaches.push({
                     id: coachId,
                     index: index >= 0 ? index : 0,
                     status: coachStatus,
                     wheels: wheels,
                     maxWear: maxWear
                 });

                if (coachStatus === 'critical') trainStatus = 'critical';
                else if (coachStatus === 'warning' && trainStatus !== 'critical') trainStatus = 'warning';
            }

            coaches.sort(compareCoachFormation);

            fleet.push({
                id: trainId,
                status: trainStatus,
                coaches: coaches
            });
        }

        // Sort trains by ID
        fleet.sort((a, b) => a.id.localeCompare(b.id));

        return fleet;
    } catch (error) {
        console.error('Error fetching fleet:', error);
        return [];
    }
};

// Fetch trend data for a specific wheel
export const fetchWheelTrend = async (trainId: string, coachId: string, wheelId: string, sampleRate: number = 3, date?: Date, excludedModel?: string, compareModels: boolean = false): Promise<WheelTrendPoint[]> => {
    try {
        const predictionDateParam = date ? `&date=${date.toISOString().split('T')[0]}` : '';
        const excludedModelParam = excludedModel ? `&exclude_model=${encodeURIComponent(excludedModel)}` : '';
        const compareModelsParam = compareModels ? '&compare_models=true' : '';
        const measurementDateParam = date ? `&date=${date.toISOString().split('T')[0]}` : '';
        const predictionUrl = `/api/predictions?train_id=${encodeURIComponent(trainId)}&coach_id=${encodeURIComponent(coachId)}&wheel_id=${encodeURIComponent(wheelId)}${predictionDateParam}${excludedModelParam}${compareModelsParam}`;
        const measurementUrl = `/api/measurements?train_id=${encodeURIComponent(trainId)}&coach_id=${encodeURIComponent(coachId)}&wheel_id=${encodeURIComponent(wheelId)}${measurementDateParam}`;
        const [response, actualResponse] = await Promise.all([
            fetch(predictionUrl),
            fetch(measurementUrl)
        ]);
        if (!response.ok || !actualResponse.ok) {
            throw new Error(`Wheel trend request failed (${response.status}/${actualResponse.status})`);
        }
        const [aggregated, actualSegments] = await Promise.all([
            response.json() as Promise<TrendPredictionRecord[]>,
            actualResponse.json() as Promise<MeasurementSegment[]>
        ]);

        // Sort by date
        aggregated.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        // Sample every sampleRate days
        const sampled: WheelTrendPoint[] = [];
        if (compareModels) {
            const dailyPoints = new Map<string, WheelTrendPoint>();
            aggregated.forEach(record => {
                if (typeof record.modelName !== 'string' || !record.modelName) return;
                const day = new Date(record.date).toISOString().split('T')[0];
                let point = dailyPoints.get(day);
                if (!point) {
                    point = {
                        date: day,
                        valMean: null,
                        valMin: null,
                        valMax: null,
                        valStd: null,
                        actual: null,
                        modelMeans: {}
                    };
                    dailyPoints.set(day, point);
                }
                point.modelMeans![record.modelName] = record.mean;
            });
            sampled.push(...dailyPoints.values());
        } else {
            for (let i = 0; i < aggregated.length; i += sampleRate) {
                const r = aggregated[i];
                sampled.push({
                    date: new Date(r.date).toISOString().split('T')[0],
                    valMean: r.mean,
                    valMin: r.min,
                    valMax: r.max,
                    valStd: r.std,
                    actual: null
                });
            }

            // Always include the latest data point to match currentVal
            const latest = aggregated[aggregated.length - 1];
            if (latest && (sampled.length === 0 || sampled[sampled.length - 1].date !== new Date(latest.date).toISOString().split('T')[0])) {
                sampled.push({
                    date: new Date(latest.date).toISOString().split('T')[0],
                    valMean: latest.mean,
                    valMin: latest.min,
                    valMax: latest.max,
                    valStd: latest.std,
                    actual: null
                });
            }
        }

        // Flatten segments into a map date -> sh
        const actualMap: { [key: string]: number } = {};
        actualSegments.forEach(segment => {
            segment.forEach(point => {
                actualMap[point.date] = point.sh;
            });
        });

        // Add actual to sampled data
        sampled.forEach(point => {
            if (Object.prototype.hasOwnProperty.call(actualMap, point.date)) {
                point.actual = actualMap[point.date];
            }
        });

        // Also add actual points that are not in sampled (but only up to selected date)
        const cutoffDate = date ? date.toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
        const sampledDates = new Set(sampled.map(point => point.date));
        Object.keys(actualMap).forEach(date => {
            if (!sampledDates.has(date) && date <= cutoffDate) {
                sampled.push({
                    date,
                    valMean: null,
                    valMin: null,
                    valMax: null,
                    valStd: null,
                    actual: actualMap[date],
                    ...(compareModels ? { modelMeans: {} } : {})
                });
            }
        });

        // Sort by date again
        sampled.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        return sampled;
    } catch (error) {
        console.error('Error fetching wheel trend:', error);
        return [];
    }
};
