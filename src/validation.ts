export interface StudentInput {
  firstName: string;
  lastName: string;
  email: string;
  program: string;
  yearOfStudy: number;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns a list of problems with the body. Empty list means it's valid.
export function validateStudent(body: any): string[] {
  const errors: string[] = [];

  if (!body || typeof body !== "object") {
    return ["Request body must be a JSON object"];
  }

  for (const field of ["firstName", "lastName", "program"]) {
    if (typeof body[field] !== "string" || body[field].trim() === "") {
      errors.push(`${field} is required`);
    }
  }

  if (typeof body.email !== "string" || !emailPattern.test(body.email)) {
    errors.push("email must be a valid email address");
  }

  const year = Number(body.yearOfStudy);
  if (!Number.isInteger(year) || year < 1 || year > 5) {
    errors.push("yearOfStudy must be a whole number from 1 to 5");
  }

  return errors;
}

export function cleanStudent(body: any): StudentInput {
  return {
    firstName: body.firstName.trim(),
    lastName: body.lastName.trim(),
    email: body.email.trim().toLowerCase(),
    program: body.program.trim(),
    yearOfStudy: Number(body.yearOfStudy),
  };
}
