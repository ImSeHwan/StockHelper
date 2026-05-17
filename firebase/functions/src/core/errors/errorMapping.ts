import { AppError } from "./appError";

export function toAppError(
  error: unknown,
  fallbackMessage: string,
  fallbackCode = "INTERNAL",
): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new AppError(error.message, fallbackCode, 500);
  }

  return new AppError(fallbackMessage, fallbackCode, 500);
}
