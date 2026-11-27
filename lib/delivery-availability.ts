import "server-only";

export const indianPinPattern = /^[1-9][0-9]{5}$/;

export function isDeliveryAvailable(pin: string) {
  if (!indianPinPattern.test(pin)) return false;
  const configured = process.env.DELIVERY_PIN_CODES;
  if (configured?.trim()) return configured.split(",").some((entry) => entry.trim() === pin);
  return true;
}
