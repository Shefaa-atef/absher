import {
  DropIcon,
  FlameIcon,
  GraduationCapIcon,
  HeartbeatIcon,
  HouseIcon,
  LightningIcon,
  PhoneIcon,
  ReceiptIcon,
  WifiHighIcon,
} from '@phosphor-icons/react';

// Bill categories. Ids match the `category` column in the database; labels are { ar, en } pairs.
export const BILL_CATEGORIES = [
  { id: 'electricity', label: { ar: 'كهرباء', en: 'Electricity' }, icon: LightningIcon },
  { id: 'water', label: { ar: 'مياه', en: 'Water' }, icon: DropIcon },
  { id: 'gas', label: { ar: 'غاز', en: 'Gas' }, icon: FlameIcon },
  { id: 'internet', label: { ar: 'إنترنت', en: 'Internet' }, icon: WifiHighIcon },
  { id: 'phone', label: { ar: 'اتصالات', en: 'Phone' }, icon: PhoneIcon },
  { id: 'rent', label: { ar: 'إيجار', en: 'Rent' }, icon: HouseIcon },
  { id: 'medical', label: { ar: 'علاج', en: 'Medical' }, icon: HeartbeatIcon },
  { id: 'education', label: { ar: 'تعليم', en: 'Education' }, icon: GraduationCapIcon },
  { id: 'other', label: { ar: 'أخرى', en: 'Other' }, icon: ReceiptIcon },
];

const byId = Object.fromEntries(BILL_CATEGORIES.map((category) => [category.id, category]));

export function getCategory(id) {
  return byId[id] ?? byId.other;
}
