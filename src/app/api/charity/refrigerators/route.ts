import { NextResponse } from 'next/server';
import { fetchPublicMosqueRefrigerators } from '@/lib/data/charity-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await fetchPublicMosqueRefrigerators();

  return NextResponse.json(
    {
      success: true,
      source: result.source,
      count: result.refrigerators.length,
      refrigerators: result.refrigerators,
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
