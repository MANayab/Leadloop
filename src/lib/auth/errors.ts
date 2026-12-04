export class AuthenticationRequiredError extends Error {
  constructor() {
    super("Authentication required.");
    this.name = "AuthenticationRequiredError";
  }
}

export class AccessDeniedError extends Error {
  constructor() {
    super("Resource unavailable.");
    this.name = "AccessDeniedError";
  }
}

export class InvalidInputError extends Error {
  constructor() {
    super("Invalid request.");
    this.name = "InvalidInputError";
  }
}
