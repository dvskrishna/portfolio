import { askRecords } from '@/lib/ask/load';

// Built once with the site. The browser fetches it the first time the Ask panel opens.
export const dynamic = 'force-static';

export function GET() {
  return Response.json(askRecords());
}
