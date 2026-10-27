export type InvestigationSectionError = {
  title: string;
  description: string;
  retryable: boolean;
};

export function getInvestigationSectionError(
  error: unknown,
  subject: string,
): InvestigationSectionError {
  const status = getStatus(error);
  if (status === 401) {
    return {
      title: "Your session has expired",
      description: `Sign in again before loading ${subject}.`,
      retryable: false,
    };
  }
  if (status === 403) {
    return {
      title: `${capitalize(subject)} unavailable`,
      description: `The signed-in account does not have permission to view ${subject} for this project.`,
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      title: `${capitalize(subject)} unavailable`,
      description: `The backend could not find ${subject} for this flow.`,
      retryable: false,
    };
  }
  if (status === 0) {
    return {
      title: `${capitalize(subject)} could not load`,
      description: "Threadline could not reach the API. Check the backend connection and try again.",
      retryable: true,
    };
  }
  return {
    title: `${capitalize(subject)} could not load`,
    description: error instanceof Error ? error.message : `Try loading ${subject} again.`,
    retryable: true,
  };
}

function getStatus(error: unknown) {
  return error &&
    typeof error === "object" &&
    "status" in error &&
    typeof error.status === "number"
    ? error.status
    : null;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
