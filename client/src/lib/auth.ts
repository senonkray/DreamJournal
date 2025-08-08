import bcrypt from "bcryptjs";

export async function hashPin(pin: string): Promise<string> {
  const saltRounds = 10;
  return await bcrypt.hash(pin, saltRounds);
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(pin, hash);
}

export function generateDefaultPins() {
  return {
    bartender: "1234",
    manager: "9999"
  };
}

export function validatePinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}
