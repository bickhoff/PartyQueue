import type { NextRequest } from 'next/server';
import { subscribe } from '@/server/events';
import { singleton } from '@/server/singleton';

export const dynamic = 'force-dynamic';

const MAX_CONNECTIONS = 500;
const connections = () => singleton('connections', () => ({ open: 0 }));

/** Server-Sent Events: tells clients which data changed, never the data itself. */
export function GET(request: NextRequest) {
  if (connections().open >= MAX_CONNECTIONS) return new Response(null, { status: 503 });

  const encoder = new TextEncoder();
  let close = () => {};

  const stream = new ReadableStream({
    start(controller) {
      connections().open += 1;
      const send = (chunk: string) => controller.enqueue(encoder.encode(chunk));
      const unsubscribe = subscribe((event) => send(`data: ${event}\n\n`));
      // Comments keep the connection alive through proxies.
      const ping = setInterval(() => send(': ping\n\n'), 25_000);
      let closed = false;

      close = () => {
        if (closed) return;
        closed = true;
        connections().open -= 1;
        clearInterval(ping);
        unsubscribe();
      };
      request.signal.addEventListener('abort', close);
      send(': connected\n\n');
    },
    cancel: () => close(),
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
