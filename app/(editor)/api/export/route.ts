type ExportPayload = {
  html?: string;
  json?: unknown;
};

export async function POST(request: Request) {
  let payload: ExportPayload;

  try {
    payload = (await request.json()) as ExportPayload;
  } catch {
    return Response.json(
      { ok: false, error: "JSON inválido." },
      { status: 400 },
    );
  }

  return Response.json({
    ok: true,
    message: "Exportação recebida. Geradores de PDF/EPUB serão conectados aqui.",
    received: {
      hasHtml: typeof payload.html === "string",
      hasJson: payload.json !== undefined,
    },
  });
}
