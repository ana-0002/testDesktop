import type {
  AppState,
  AppStateSnapshot,
  EnvironmentReport,
  OnboardingAction,
} from '../src/shared/ipc.types';
import { transition } from '../src/shared/app-state';

const defaultPreferences: AppStateSnapshot['preferences'] = {
  theme: 'light',
  style: 'winforms-classic',
  dir: 'rtl',
};

export class OnboardingService {
  private state: AppState = 'boot';
  private termsAccepted = false;
  private setupCompleted = false;
  private learnerAlias = '';

  public constructor(private readonly readEnvironment: () => EnvironmentReport) {}

  public isWorkbenchReady = (): boolean => this.state === 'workbench';

  public getAppBootState = async (): Promise<AppStateSnapshot> => {
    if (this.state === 'boot') {
      this.state = transition(this.state, 'environment-check');
      this.checkEnvironment();
    }
    return this.snapshot();
  };

  public advanceOnboarding = async (action: OnboardingAction): Promise<AppStateSnapshot> => {
    switch (action.action) {
      case 'accept-terms':
        this.requireState('terms');
        this.termsAccepted = true;
        this.state = transition(this.state, 'login');
        break;
      case 'continue-login':
        this.requireState('login');
        this.state = transition(this.state, this.setupCompleted ? 'workbench' : 'setup');
        break;
      case 'complete-setup':
        this.requireState('setup');
        this.learnerAlias = action.learnerAlias?.trim().slice(0, 80) ?? '';
        this.setupCompleted = true;
        this.state = transition(this.state, 'workbench');
        break;
      case 'retry-environment':
        this.requireState('failure');
        this.state = transition(this.state, 'environment-check');
        this.checkEnvironment();
        break;
    }
    return this.snapshot();
  };

  private checkEnvironment(): void {
    const report = this.readEnvironment();
    if (!report.compatible) {
      this.state = transition(this.state, 'failure');
      return;
    }

    const nextState: AppState = !this.termsAccepted
      ? 'terms'
      : this.setupCompleted
        ? 'workbench'
        : 'login';
    this.state = transition(this.state, nextState);
  }

  private requireState(expected: AppState): void {
    if (this.state !== expected) {
      throw new Error(`الإجراء مش مسموح في حالة ${this.state}.`);
    }
  }

  private snapshot(): AppStateSnapshot {
    return {
      state: this.state,
      env: this.readEnvironment(),
      preferences: { ...defaultPreferences },
      onboarding: {
        termsAccepted: this.termsAccepted,
        setupCompleted: this.setupCompleted,
        learnerAlias: this.learnerAlias,
      },
    };
  }
}
