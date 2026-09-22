const HANDHELD_UA = /Android|iPhone|iPad|iPod|IEMobile|BlackBerry|Opera Mini/i;

export function isHandheldUserAgent(userAgent: string) {
  return HANDHELD_UA.test(userAgent);
}
