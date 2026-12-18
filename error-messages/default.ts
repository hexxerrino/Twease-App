import type { ErrorMessages } from "./types";

export const defaultErrorMessages: ErrorMessages = {
  fallback: "Something went wrong. Please try again.",
  statuses: {
    400: "Some of the information was invalid. Please check it and try again.",
    401: "Your session has expired. Please sign in again.",
    403: "You don’t have permission to do that.",
    404: "The requested information could not be found.",
    408: "The request took too long. Please try again.",
    409: "That change conflicts with newer information. Please try again.",
    429: "Too many requests were made. Please wait a moment and try again.",
    500: "The server encountered a problem. Please try again.",
    502: "A service is temporarily unavailable. Please try again.",
    503: "The service is temporarily unavailable. Please try again.",
    504: "The server took too long to respond. Please try again.",
  },
};
