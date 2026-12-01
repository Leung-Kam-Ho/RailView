import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';

const START_DATE = new Date('2024-08-01T00:00:00.000Z');
const WARNING_THRESHOLD = 34;
const MATCH_TOLERANCE = 0.5;

export const dynamic = 'force-dynamic';

type DailyAggregate = {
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

const dailyKey = (row: DailyAggregate) =>
  JSON.stringify([row._id.TrainID, row._id.CoachID, row._id.WheelID, row._id.date]);

export async function GET(request: NextRequest) {
  try {
    const excludedModel = request.nextUrl.searchParams.get('exclude_model');
    const db = await getDatabase();
    const predictions = db.collection(process.env.MONGODB_PREDICTIONS_COLLECTION || 'Prediction');
    const measurements = db.collection(process.env.MONGODB_MEASUREMENTS_COLLECTION || 'MeasurementRecords');
    const endDate = new Date();

    const predictionPipeline: any[] = [];
    if (excludedModel) predictionPipeline.push({ $match: { ModelName: { $ne: excludedModel } } });
    predictionPipeline.push(
      {
        $addFields: {
          parsedDatetime: {
            $convert: { input: '$Datetime', to: 'date', onError: null, onNull: null }
          }
        }
      },
      { $match: { parsedDatetime: { $gte: START_DATE, $lte: endDate } } },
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
          value: { $avg: '$Prediction' }
        }
      }
    );

    const [dailyPredictions, dailyMeasurements, rawModelNames] = await Promise.all([
      predictions.aggregate<DailyAggregate>(predictionPipeline, { allowDiskUse: true }).toArray(),
      measurements.aggregate<DailyAggregate>([
        {
          $addFields: {
            parsedDatetime: {
              $convert: { input: '$Datetime', to: 'date', onError: null, onNull: null }
            },
            parsedSH: { $convert: { input: '$SH', to: 'double', onError: null, onNull: null } }
          }
        },
        { $match: { parsedDatetime: { $gte: START_DATE, $lte: endDate } } },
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

    const modelNames = rawModelNames
      .filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
      .sort();

    const measurementByDay = new Map(dailyMeasurements.map(row => [dailyKey(row), row.value]));
    const metricsByWheel = new Map<string, WheelMetrics>();

    for (const prediction of dailyPredictions) {
      const measurement = measurementByDay.get(dailyKey(prediction));
      if (measurement === undefined || !Number.isFinite(measurement) || !Number.isFinite(prediction.value)) {
        continue;
      }

      const { TrainID: trainId, CoachID: coachId, WheelID: wheelId } = prediction._id;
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
            ? 0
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
