/** Display phone numbers the way people type them: "+91 98765 43210". */
export function formatPhoneForInput(phone: string | null): string {
  if (!phone) return "";
  const m = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return m ? `+91 ${m[1]} ${m[2]}` : phone;
}
