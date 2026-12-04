export async function createHealthResponse(check: () => Promise<unknown>) {
  try {
    await check();
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
