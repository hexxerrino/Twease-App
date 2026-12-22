// Email validation using a regular expression
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return emailRegex.test(email);
};

// Password validation - at least 8 characters, with at least one number and one letter
export const isValidPassword = (password: string): boolean => {
  return password.length >= 8 && /[0-9]/.test(password) && /[a-zA-Z]/.test(password);
};

// Name validation - at least 2 characters
export const isValidName = (name: string): boolean => {
  return name.trim().length >= 2;
};

// Username validation - alphanumeric, 3-20 characters
export const isValidUsername = (username: string): boolean => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;

  return usernameRegex.test(username);
};

// Phone number validation - simple check for now
export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^\+?[0-9]{10,15}$/;

  return phoneRegex.test(phone);
};

// Date validation - check if user is at least 18 years old
export const isAdult = (birthdate: Date): boolean => {
  const today = new Date();
  const eighteenYearsAgo = new Date(
    today.getFullYear() - 18,
    today.getMonth(),
    today.getDate()
  );

  return birthdate <= eighteenYearsAgo;
};

// Form validation helper
export const validateForm = (
  formData: Record<string, any>,
  rules: Record<string, (value: any) => boolean>
): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  let isValid = true;

  Object.keys(rules).forEach((field) => {
    if (!rules[field](formData[field])) {
      isValid = false;
      errors[field] = `Invalid ${field}`;
    }
  });

  return { isValid, errors };
};

export function normalizeBirthdate(value: string): string | null {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return null;

  const [, year, month, day] = match;
  const iso = [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-");
  const date = new Date(`${iso}T00:00:00Z`);

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso
    ? iso
    : null;
}
