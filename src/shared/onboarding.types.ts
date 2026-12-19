export type OnboardingAction =
  | { action: 'accept-terms' }
  | { action: 'continue-login' }
  | { action: 'complete-setup'; learnerAlias?: string }
  | { action: 'retry-environment' };

export interface OnboardingSessionDTO {
  termsAccepted: boolean;
  setupCompleted: boolean;
  learnerAlias: string;
}

export type InternalOnboardingRequest =
  | { op: 'get-state' }
  | { op: 'advance'; action: OnboardingAction };
