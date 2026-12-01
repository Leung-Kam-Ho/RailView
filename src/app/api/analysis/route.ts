import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { KNOWN_MODEL_NAMES } from '@/lib/model-names';

const DEFAULT_START_DATE = '2024-08-01';
const WARNING_THRESHOLD = 34;
const MATCH_TOLERANCE = 0.5;

export const dynamic = 'force-dynamic';

type DailyAggregate = {
  _id: {
    TrainID: unknown;
    CoachID: unknown;
    WheelID: unknown;
    date: unknown;
  };
  value: number;
};

type DailyModelAggregate = {
  _id: {
    TrainID: unknown;
    CoachID: unknown;
    WheelID: unknown;
    date: unknown;
    ModelName: unknown;
  };
  sum: number;
  count: number;
};

type NormalizedDailyAggregate = {
  _id: {
    TrainID: string;
    CoachID: string;
    WheelID: string;
    date: string;
  };
  value: number;
};

type WheelMetrics = {
  trainId: string;
  coachId: string;
  wheelId: string;
  pairedDays: number;
  withinToleranceDays: number;
  truePositive: number;
  falsePositive: number;
  falseNegative: number;
  trueNegative: number;
};

const dailyKey = (row: NormalizedDailyAggregate) =>
  JSON.stringify([row._id.TrainID, row._id.CoachID, row._id.WheelID, row._id.date]);

const normalizeIdentifier = (value: unknown): string | null => {
  if (typeof value === 'string') return value.trim() || null;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
};

const normalizeDailyAggregate = (row: DailyAggregate): NormalizedDailyAggregate | null => {
  const TrainID = normalizeIdentifier(row._id.TrainID);
  const CoachID = normalizeIdentifier(row._id.CoachID);
  const WheelID = normalizeIdentifier(row._id.WheelID);
  const date = normalizeIdentifier(row._id.date);
  if (!TrainID || !CoachID || !WheelID || !date) return null;

  return {
    ...row,
    _id: { TrainID, CoachID, WheelID, date }
  };
};

export async function GET(request: NextRequest) {
  try {
    const excludedModel = request.nextUrl.searchParams.get('exclude_model');
    const requestedStartDate = request.nextUrl.searchParams.get('start_date') || DEFAULT_START_DATE;
    const analysisStartDate = new Date(`${requestedStartDate}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(requestedStartDate) ||
      Number.isNaN(analysisStartDate.getTime()) ||
      analysisStartDate.toISOString().slice(0, 10) !== requestedStartDate
    ) {
      return NextResponse.json({ error: 'Invalid start date' }, { status: 400 });
    }

    const db = await getDatabase();
    const predictions = db.collection(process.env.MONGODB_PREDICTIONS_COLLECTION || 'Prediction');
    const measurements = db.collection(process.env.MONGODB_MEASUREMENTS_COLLECTION || 'MeasurementRecords');
    const endDate = new Date();

    const predictionPipeline = [
      {
        $addFields: {
          parsedDatetime: {
            $convert: { input: '$Datetime', to: 'date', onError: null, onNull: null }
          },
          parsedPrediction: {
            $convert: { input: '$Prediction', to: 'double', onError: null, onNull: null }
          },
          normalizedModelName: {
            $trim: {
              input: {
                $convert: { input: '$ModelName', to: 'string', onError: '', onNull: '' }
              }
            }
          }
        }
      },
      { $match: { parsedDatetime: { $gte: analysisStartDate, $lte: endDate } } },
      {
        $addFields: {
          dateOnly: { $dateToString: { format: '%Y-%m-%d', date: '$parsedDatetime' } }
        }
      },
      {
        $group: {
          _id: {
            TrainID: '$TrainID',
            CoachID: '$CoachID',
            WheelID: '$WheelID',
            date: '$dateOnly',
            ModelName: '$normalizedModelName'
          },
          sum: { $sum: { $ifNull: ['$parsedPrediction', 0] } },
          count: { $sum: { $cond: [{ $ne: ['$parsedPrediction', null] }, 1, 0] } }
        }
      }
    ];

    const [dailyModelPredictions, dailyMeasurements, rawModelNames] = await Promise.all([
      predictions.aggregate<DailyModelAggregate>(predictionPipeline, { allowDiskUse: true }).toArray(),
      measurements.aggregate<DailyAggregate>([
        {
          $addFields: {
            parsedDatetime: {
              $convert: { input: '$Datetime', to: 'date', onError: null, onNull: null }
            },
            parsedSH: { $convert: { input: '$SH', to: 'double', onError: null, onNull: null } }
          }
        },
        { $match: { parsedDatetime: { $gte: analysisStartDate, $lte: endDate } } },
        {
          $addFields: {
            dateOnly: { $dateToString: { format: '%Y-%m-%d', date: '$parsedDatetime' } }
          }
        },
        {
          $group: {
            _id: {
              TrainID: '$TrainID',
              CoachID: '$CoachID',
              WheelID: '$WheelID',
              date: '$dateOnly'
            },
            value: { $avg: '$parsedSH' }
          }
        }
      ], { allowDiskUse: true }).toArray(),
      predictions.distinct('ModelName')
    ]);

    const modelNames = [...new Set([
      ...KNOWN_MODEL_NAMES,
      ...rawModelNames
        .filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
        .map(name => name.trim())
    ])].sort();

    const validDailyMeasurements = dailyMeasurements
      .map(normalizeDailyAggregate)
      .filter((row): row is NormalizedDailyAggregate => row !== null);

    const combinedPredictions = new Map<string, {
      _id: NormalizedDailyAggregate['_id'];
      sum: number;
      count: number;
    }>();
    const excludedModelName = excludedModel?.trim();
    for (const modelPrediction of dailyModelPredictions) {
      const modelName = normalizeIdentifier(modelPrediction._id.ModelName) ?? '';
      if (excludedModelName && modelName === excludedModelName) continue;
      if (modelPrediction.count <= 0) continue;

      const normalized = normalizeDailyAggregate({ _id: modelPrediction._id, value: 0 });
      if (!normalized) continue;
      const key = dailyKey(normalized);
      const current = combinedPredictions.get(key);
      if (current) {
        current.sum += modelPrediction.sum;
        current.count += modelPrediction.count;
      } else {
        combinedPredictions.set(key, {
          _id: normalized._id,
          sum: modelPrediction.sum,
          count: modelPrediction.count
        });
      }
    }

    const validDailyPredictions: NormalizedDailyAggregate[] = [...combinedPredictions.values()].map(row => ({
      _id: row._id,
      value: row.sum / row.count
    }));

    const measurementByDay = new Map(validDailyMeasurements.map(row => [dailyKey(row), row.value]));
    const metricsByWheel = new Map<string, WheelMetrics>();

    const ensureWheelMetrics = (trainId: string, coachId: string, wheelId: string) => {
      const wheelKey = JSON.stringify([trainId, coachId, wheelId]);
      let metrics = metricsByWheel.get(wheelKey);
      if (!metrics) {
        metrics = {
          trainId,
          coachId,
          wheelId,
          pairedDays: 0,
          withinToleranceDays: 0,
          truePositive: 0,
          falsePositive: 0,
          falseNegative: 0,
          trueNegative: 0
        };
        metricsByWheel.set(wheelKey, metrics);
      }
      return metrics;
    };

    for (const measurement of validDailyMeasurements) {
      const { TrainID, CoachID, WheelID } = measurement._id;
      ensureWheelMetrics(TrainID, CoachID, WheelID);
    }

    for (const prediction of validDailyPredictions) {
      const measurement = measurementByDay.get(dailyKey(prediction));
      if (measurement === undefined || !Number.isFinite(measurement) || !Number.isFinite(prediction.value)) {
        continue;
      }

      const { TrainID: trainId, CoachID: coachId, WheelID: wheelId } = prediction._id;
      const metrics = ensureWheelMetrics(trainId, coachId, wheelId);

      metrics.pairedDays += 1;
      if (Math.abs(prediction.value - measurement) <= MATCH_TOLERANCE) {
        metrics.withinToleranceDays += 1;
      }

      const actualIsWarning = measurement >= WARNING_THRESHOLD;
      const predictedIsWarning = prediction.value >= WARNING_THRESHOLD;
      if (actualIsWarning && predictedIsWarning) metrics.truePositive += 1;
      else if (!actualIsWarning && predictedIsWarning) metrics.falsePositive += 1;
      else if (actualIsWarning && !predictedIsWarning) metrics.falseNegative += 1;
      else metrics.trueNegative += 1;
    }

    const results = [...metricsByWheel.values()]
      .map(metrics => {
        const f1Denominator = 2 * metrics.truePositive + metrics.falsePositive + metrics.falseNegative;
        return {
          ...metrics,
          f1Score: f1Denominator === 0 ? null : (2 * metrics.truePositive) / f1Denominator,
          withinToleranceRate: metrics.pairedDays === 0
            ? null
            : metrics.withinToleranceDays / metrics.pairedDays
        };
      })
      .sort((a, b) => {
        const aScore = a.f1Score ?? -1;
        const bScore = b.f1Score ?? -1;
        return bScore - aScore || a.trainId.localeCompare(b.trainId) || a.coachId.localeCompare(b.coachId) || a.wheelId.localeCompare(b.wheelId);
      });

    return NextResponse.json({
      warningThreshold: WARNING_THRESHOLD,
      matchTolerance: MATCH_TOLERANCE,
      modelNames,
      excludedModel,
      startDate: requestedStartDate,
      results
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('Error analyzing prediction accuracy:', error);
    return NextResponse.json(
      { error: 'Failed to analyze prediction accuracy' },
      { status: 500, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }
}
