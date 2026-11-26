import { headers } from "next/headers";
import { SITE_ORIGIN } from "@/lib/site";

export async function requestSiteOrigin() {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const hostname = host.replace(/^\[|\]$/g, "").split(":")[0] ?? "";
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    const proto = headerList.get("x-forwarded-proto") ?? "http";
    return `${proto}://${host}`;
  }
  return SITE_ORIGIN;
}
