/** What can go wrong with a request or a sync. The end of a key is the code that the API sends. */
export const errors = {
  'error.tryAgain': 'Try again',
  'error.requestId': 'Request ID:',
  'error.inApp': 'Something went wrong in the app.',

  // The app itself adds these, when there is no answer of the API.
  'error.NETWORK_ERROR': 'The server cannot be reached. Check your connection.',
  'error.SERVER_UNAVAILABLE': 'The server is not available right now. Try again in a moment.',
  'error.UNEXPECTED_RESPONSE': 'The server sent an answer that the app does not understand.',

  'error.INTERNAL_ERROR': 'Something went wrong on our side.',
  'error.VALIDATION_FAILED': 'Some values are not valid.',
  'error.UNAUTHORIZED': 'Sign in to continue.',
  'error.FORBIDDEN': 'You are not allowed to do this.',
  'error.NOT_FOUND': 'There is nothing here.',
  'error.CONFLICT': 'This conflicts with the current state.',
  'error.UNAVAILABLE': 'Not available right now. Try again later.',
  'error.NOT_READY': 'The server is not ready yet. Try again in a moment.',

  'error.WAREHOUSE_NOT_FOUND': 'There is no such warehouse.',
  'error.SYNC_TRIGGER_DISABLED': 'A sync cannot be started by hand here.',
  'error.SYNC_INTERRUPTED': 'The API stopped before the run had finished.',
  'error.QUEUE_UNAVAILABLE': 'The queue cannot be reached. Try again later.',

  'error.SAP_UNREACHABLE': 'SAP cannot be reached.',
  'error.SAP_TIMEOUT': 'SAP did not answer in time.',
  'error.SAP_UNAVAILABLE': 'SAP is not available right now.',
  'error.SAP_TOO_MANY_REQUESTS': 'SAP is receiving too many requests.',
  'error.SAP_ACCESS_DENIED': 'SAP refused the credentials.',
  'error.SAP_SERVICE_NOT_FOUND': 'SAP does not offer this service.',
  'error.SAP_REQUEST_REJECTED': 'SAP rejected the request.',
  'error.SAP_RESPONSE_INVALID': 'SAP sent an answer that could not be understood.',
  'error.SAP_NO_WAREHOUSES': 'SAP has no warehouses for us.',
} as const;
