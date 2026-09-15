export async function POST(request: Request) {
  let body: unknown = null;

  try {
    body = await request.json();
  } catch {
    body = null;
  }

  return Response.json({
    ok: true,
    provider: "mock",
    message: "Endpoint pronto para receber o Vercel AI SDK.",
    received: body,
  });
}
