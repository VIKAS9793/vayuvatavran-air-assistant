import type { NavTab } from '@/machines/appStateMachine';

export interface NavItemDescriptor {
  readonly id: NavTab;
  readonly label: string;
  readonly hindiLabel: string;
  readonly iconName: string;
}

export const NAV_ITEMS: readonly NavItemDescriptor[] = [
  { id: 'today', label: 'Today', hindiLabel: 'आज', iconName: 'air' },
  { id: 'indoor', label: 'Home Tips', hindiLabel: 'घर के उपाय', iconName: 'home' },
  { id: 'companion', label: 'Ask Guide', hindiLabel: 'सहायक', iconName: 'auto_awesome' },
  { id: 'impact', label: 'My Habits', hindiLabel: 'मेरी आदतें', iconName: 'analytics' },
];
