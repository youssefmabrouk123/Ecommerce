/** An error whose message can be shown to the visitor. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly field?: string,
  ) {
    super(message);
  }
}
