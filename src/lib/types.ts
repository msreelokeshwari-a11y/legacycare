export type UserRole = 'planner' | 'nominee' | 'provider' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  providerId?: string;
  createdAt: string;
}

export interface RitualCategory {
  id: string;
  name: string;
  description: string;
  defaultCustoms: string;
  defaultChecklist: string[];
  active: boolean;
}

export type ProviderCategory =
  | 'Funeral Agency'
  | 'Transportation'
  | 'Flowers & Decor';

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  available: boolean;
}

export interface ServiceProvider {
  id: string;
  name: string;
  category: ProviderCategory;
  city: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  description: string;
  verified: boolean;
  status: 'Pending' | 'Verified' | 'Rejected';
  rating: number;
  services: ServiceItem[];
  ownerUserId?: string;
  createdAt: string;
}

export interface SupportingDocument {
  id: string;
  title: string;
  type:
    | 'Will / Legal'
    | 'Medical Directive'
    | 'Insurance'
    | 'Identity'
    | 'Personal Letter'
    | 'Other';
  urlOrRef: string;
  notes: string;
  addedAt: string;
}

export interface NomineeContact {
  name: string;
  relation: string;
  phone: string;
  email: string;
  accessCode: string;
}

export interface SelectedProviderAllocation {
  agencyId?: string;
  agencyServiceId?: string;
  transportId?: string;
  transportServiceId?: string;
  decorId?: string;
  decorServiceId?: string;
}

export interface FuneralPlan {
  id: string;
  plannerUserId: string;
  status: 'Draft' | 'Finalized';
  fullName: string;
  dateOfBirth: string;
  city: string;
  preferredLocation: string;
  dispositionPreference:
    | 'Cremation'
    | 'Burial'
    | 'Eco-Burial'
    | 'Memorial Only';
  emergencyContact: string;
  ritualType: string;
  clergyPreference: string;
  clergyContact: string;
  musicPreferences: string;
  prayersAndReadings: string;
  customsAndInstructions: string;
  dressCodeOrTheme: string;
  selectedProviders: SelectedProviderAllocation;
  estimatedBudget: number;
  contingencyAllowance: number;
  documents: SupportingDocument[];
  personalNotes: string;
  nominee: NomineeContact;
  checklistProgress: Record<string, boolean>;
  createdAt: string;
  updatedAt: string;
}

export type ServiceRequestStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Completed'
  | 'Declined';

export interface ServiceRequest {
  id: string;
  planId: string;
  planHolderName: string;
  plannerEmail: string;
  providerId: string;
  providerName: string;
  category: ProviderCategory;
  serviceName: string;
  quotedPrice: number;
  preferredLocation: string;
  ritualType: string;
  notes: string;
  status: ServiceRequestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceLog {
  id: string;
  timestamp: string;
  severity: 'Info' | 'Warning' | 'Escalation';
  category:
    | 'Verification'
    | 'Data Privacy'
    | 'Provider SLA'
    | 'Plan Compliance';
  actor: string;
  message: string;
  resolved: boolean;
}

export interface LegacyCareDatabase {
  users: User[];
  rituals: RitualCategory[];
  providers: ServiceProvider[];
  plans: FuneralPlan[];
  requests: ServiceRequest[];
  logs: ComplianceLog[];
}
