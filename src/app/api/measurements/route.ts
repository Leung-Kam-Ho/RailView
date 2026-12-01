import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const train_id = searchParams.get('train_id');
  const coach_id = searchParams.get('coach_id');
  const wheel_id = searchParams.get('wheel_id');
  const date = searchParams.get('date');

  try {
    const db = await getDatabase();
    const measurements_collection = db.collection(process.env.MONGODB_MEASUREMENTS_COLLECTION || 'MeasurementRecords');

    let query: any = {};
    if (train_id) query.TrainID = train_id;
    if (coach_id) query.CoachID = coach_id;
    if (wheel_id) query.WheelID = wheel_id;

    const dateRange: { $gte: Date; $lte?: Date } = {
      $gte: new Date('2024-08-01T00:00:00.000Z')
    };
    if (date) dateRange.$lte = new Date(`${date}T23:59:59.999Z`);

    const filteredMeasurements = await measurements_collection.aggregate([
      { $match: query },
      {
        $addFields: {
          parsedDatetime: {
            $convert: { input: '$Datetime', to: 'date', onError: null, onNull: null }
          }
        }
      },
      { $match: { parsedDatetime: dateRange } },
      { $sort: { parsedDatetime: 1 } },
      { $project: { _id: 0, Datetime: '$parsedDatetime', SH: 1, SD: 1 } }
    ]).toArray();

    // Process into segments split by >60 days gap
    const processed = [];
    if (filteredMeasurements.length > 0) {
      let currentSegment = [];
      let lastDate = new Date(filteredMeasurements[0].Datetime);

      for (const record of filteredMeasurements) {
        const currentDate = new Date(record.Datetime);
        if ((currentDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24) > 60) {
          // Gap >60 days, start new segment
          if (currentSegment.length > 0) {
            processed.push(currentSegment);
            currentSegment = [];
          }
        }
        currentSegment.push({
          date: currentDate.toISOString().split('T')[0],
          sh: parseFloat(record.SH),
          sd: parseFloat(record.SD)
        });
        lastDate = currentDate;
      }
      if (currentSegment.length > 0) {
        processed.push(currentSegment);
      }
    }

    return NextResponse.json(processed);
  } catch (error) {
    console.error('Error fetching measurements:', error);
    return NextResponse.json({ error: 'Failed to fetch measurements' }, { status: 500 });
  }
}
