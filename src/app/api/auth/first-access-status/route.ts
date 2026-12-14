import { NextResponse } from 'next/server';
import fs from 'fs';
import { getDatabasePaths } from '@/lib/db/database';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { dbFile } = getDatabasePaths();
    if (!fs.existsSync(dbFile)) {
      return NextResponse.json({ isDefaultCredentials: true });
    }
    const raw = fs.readFileSync(dbFile, 'utf8');
    const db = JSON.parse(raw);
    const users = Array.isArray(db.users) ? db.users : [];
    const hasDefaultUser = users.some((u: any) => u.is_default_credentials === true);
    return NextResponse.json({ isDefaultCredentials: hasDefaultUser });
  } catch {
    return NextResponse.json({ isDefaultCredentials: false });
  }
}
