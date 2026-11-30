import blueprint from '../../firebase-blueprint.json';
import { ProductCategory, RentalProduct, VisualPreset } from '../types/rental';

const productProps = blueprint.entities.RentalProduct.properties;
const userProps = blueprint.entities.UserPublicProfile.properties;

export const BLUEPRINT_CONSTRAINTS = {
  idPattern: new RegExp(productProps.id.pattern),
  maxIdLength: productProps.id.maxLength,
  maxDisplayNameLength: userProps.displayName.maxLength,
  maxPhotoUrlLength: userProps.photoUrl.maxLength,
  maxNameLength: productProps.name.maxLength,
  maxCategoryLength: productProps.category.maxLength,
  allowedCategories: productProps.category.enum as readonly ProductCategory[],
  maxDimensionsLength: productProps.dimensions.maxLength,
  maxMaterialLength: productProps.material.maxLength,
  maxDescriptionLength: productProps.description.maxLength,
  maxImageUrlLength: productProps.imageUrl.maxLength,
  maxVisualPresetLength: productProps.visualPreset.maxLength,
  allowedVisualPresets: productProps.visualPreset.enum as readonly VisualPreset[],
  maxRate: 100_000_000,
  maxStock: 1_000_000,
} as const;

export function isValidFirebaseId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_CONSTRAINTS.maxIdLength &&
    BLUEPRINT_CONSTRAINTS.idPattern.test(id)
  );
}

function clampString(value: string | undefined, maxLength: number, fallback: string): string {
  const trimmed = (value ?? '').trim();
  const next = trimmed || fallback;
  return next.slice(0, maxLength);
}

function clampPositiveNumber(value: number | undefined, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(BLUEPRINT_CONSTRAINTS.maxRate, Math.round(num * 100) / 100);
}

function clampPositiveInt(value: number | undefined, fallback: number, max: number = BLUEPRINT_CONSTRAINTS.maxStock): number {
  const num = Math.floor(Number(value));
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.min(max, num);
}

export interface SanitizedProductRecord {
  id: string;
  ownerUid: string;
  vendorId: string;
  name: string;
  category: ProductCategory;
  dailyRate: number;
  weekendRate: number;
  weeklyRate?: number;
  stockQty: number;
  minOrderQty: number;
  dimensions: string;
  material: string;
  description: string;
  imageUrl?: string;
  visualPreset: VisualPreset;
  isActive: boolean;
  isNew?: boolean;
}

export function sanitizeRentalProductPayload(
  input: Omit<RentalProduct, 'id'>,
  id: string,
  ownerUid: string
): SanitizedProductRecord {
  if (!isValidFirebaseId(id)) {
    throw new Error('Invalid product identifier format.');
  }
  if (!isValidFirebaseId(ownerUid)) {
    throw new Error('Invalid Firebase user identifier.');
  }
  if (!isValidFirebaseId(input.vendorId)) {
    throw new Error('Invalid vendor identifier.');
  }

  const category = BLUEPRINT_CONSTRAINTS.allowedCategories.includes(input.category)
    ? input.category
    : 'Furniture & Seating';

  const visualPreset = BLUEPRINT_CONSTRAINTS.allowedVisualPresets.includes(input.visualPreset)
    ? input.visualPreset
    : 'bentwood_chair';

  const stockQty = clampPositiveInt(input.stockQty, 1);
  const minOrderQty = clampPositiveInt(input.minOrderQty, 1, stockQty);
  const dailyRate = clampPositiveNumber(input.dailyRate, 1);
  const weekendRate = clampPositiveNumber(input.weekendRate, dailyRate);
  const weeklyRate =
    input.weeklyRate !== undefined && Number(input.weeklyRate) > 0
      ? clampPositiveNumber(input.weeklyRate, weekendRate)
      : undefined;

  const trimmedImage = (input.imageUrl ?? '').trim();
  const safeImageUrl =
    trimmedImage && trimmedImage.length <= BLUEPRINT_CONSTRAINTS.maxImageUrlLength
      ? trimmedImage
      : undefined;

  const record: SanitizedProductRecord = {
    id,
    ownerUid,
    vendorId: input.vendorId,
    name: clampString(input.name, BLUEPRINT_CONSTRAINTS.maxNameLength, 'Untitled Rental'),
    category,
    dailyRate,
    weekendRate,
    stockQty,
    minOrderQty,
    dimensions: clampString(
      input.dimensions,
      BLUEPRINT_CONSTRAINTS.maxDimensionsLength,
      'Standard commercial spec'
    ),
    material: clampString(
      input.material,
      BLUEPRINT_CONSTRAINTS.maxMaterialLength,
      'Event-grade finish'
    ),
    description: clampString(
      input.description,
      BLUEPRINT_CONSTRAINTS.maxDescriptionLength,
      'Available for multi-day event rentals.'
    ),
    visualPreset,
    isActive: Boolean(input.isActive),
  };

  if (weeklyRate !== undefined) {
    record.weeklyRate = weeklyRate;
  }
  if (safeImageUrl !== undefined) {
    record.imageUrl = safeImageUrl;
  }
  if (input.isNew !== undefined) {
    record.isNew = Boolean(input.isNew);
  }

  return record;
}
