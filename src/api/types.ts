export type Onboarding = {
  emailVerified: boolean; passwordSet: boolean; profileCompleted: boolean; kycStatus: string
  setupChecklist: { salaryDateSet: boolean; hasWallet: boolean; hasBeneficiary: boolean; hasSplitRule: boolean; completed: boolean }
  progress: { kycCompleted: boolean; setupCompleted: boolean; percent: number }
  nextStep: string
}
export type User = { id: string; email: string; firstName: string; lastName: string; phoneNumber: string | null; countryCode: string | null; profileImageUrl: string | null; kycStatus: string }
export type Me = { user: User; onboarding: Onboarding }
export type Page<T> = { data: T[]; pagination: { total: number; page: number; limit: number; pages: number } }
export type Income = { employerName: string; monthlyAmount: number; paydayDay: number }
export type SalaryAccount = { status: string; accountNumber: string | null; maskedAccountNumber: string | null; bankName: string | null; actionRequired: string | null; balance: number; currency: string; accountName: string }
export type Dashboard = {
  firstName: string
  salaryAccount: SalaryAccount
  income: Income | null
  splitAllocation: { amount: number; activeRules: number; percentOfSalary: number }
  wallets: { total: number; activeCount: number }
  nextSplitRun: { date: string | null; fundStatus: string }
  partition: { baselineSalary: number | null; toWallets: number; toBeneficiaries: number; remaining: number; remainingPercent: number }
  unreadNotifications: number
  onboarding: Onboarding
}
export type KycStatus = {
  kycStatus: string; currentStep: string
  steps: {
    profile: { completed: boolean; countryCode: string | null; phoneNumber: string | null }
    identity: { status: string; failureReason: string | null; attemptsRemaining: number; retryAvailableAt: string | null }
    liveness: { status: string; failureReason: string | null; attemptsRemaining: number; retryAvailableAt: string | null }
  }
  onboarding: Onboarding
}
export type Category = { id: string; name: string; slug: string }
export type Wallet = { id: string; name: string; category: Category; accentColor: string; accentHex: string; targetAmount: number | null; balance: number; progressPercent: number; currency: string }
export type Tx = {
  id: string; reference: string; type: string; status: string; title: string; direction: 'in' | 'out'
  amount: number; signedAmount: number; fee: number; currency: string; category: Category | null
  destination: { type: string; id: string | null; name: string }; narration: string | null
  createdAt: string; completedAt: string | null
  recipient?: { name: string; type: string; bankName: string | null; maskedAccountNumber: string | null }
  settlementReference?: string | null
}
export type Rule = {
  id: string; name: string; priority: number; status: 'active' | 'paused'; destinationType: 'wallet' | 'beneficiary'
  destination: { type: string; id: string; name: string; label: string; color: string; paused: boolean }
  method: 'fixed' | 'percentage'; value: number; displayValue: string; plannedAmount: number; allocatedThisMonth: number
}
export type RuleSummary = {
  baselineSalary: number | null; totalAllocated: number; allocatedPercent: number; remainder: number; remainderPercent: number
  overAllocated: boolean; activeRules: number
  segments: { ruleId: string; name: string; destinationName: string; color: string; amount: number; percent: number }[]
}
export type Beneficiary = { id: string; status?: string; [k: string]: unknown }
export type AppNotification = { id: string; type: string; title: string; body: string; read: boolean; createdAt: string }
