export interface DutchieRoomQuantity {
  roomId: number;
  room: string;
  quantityAvailable: number;
}

export class DutchieProduct {
  unitWeightUnit!: string;
  unitCost!: number;
  allocatedQuantity!: number | null;
  inventoryId!: number;
  productId!: number;
  sku!: string;
  productName!: string;
  description!: string;
  categoryId!: number;
  category!: string;
  imageUrl!: string | null;
  quantityAvailable!: number;
  quantityUnits!: string;
  unitWeight!: number;
  flowerEquivalent!: number;
  recFlowerEquivalent!: number | null;
  flowerEquivalentUnits!: string;
  batchId!: number;
  batchName!: string;
  packageId!: string;
  packageStatus!: string | null;
  unitPrice!: number;
  medUnitPrice!: number;
  recUnitPrice!: number;
  strainId!: number;
  strain!: string;
  strainType!: string;
  size!: string | null;
  labResults!: unknown | null;
  testedDate!: string;
  sampleDate!: string;
  packagedDate!: string;
  manufacturingDate!: string | null;
  lastModifiedDateUtc!: string;
  labTestStatus!: string | null;
  vendorId!: number;
  vendor!: string;
  expirationDate!: string | null;
  roomQuantities!: DutchieRoomQuantity[];
  pricingTierName!: string | null;
  alternateName!: string;
  tags!: string[];
  brandId!: number;
  brandName!: string;
  medicalOnly!: boolean;
  externalPackageId!: string;
  producer!: string | null;
  producerId!: number | null;
  potencyIndicator!: unknown | null;
  masterCategory!: string;
  effectivePotencyMg!: number;
  isCannabis!: boolean;
  packageNDC!: string | null;
  labResultUrl!: string | null;

  [key: string]: unknown;

  constructor(init?: Partial<DutchieProduct>) {
    Object.assign(this, init);
  }
}
