import {
  mdiAccountGroupOutline,
  mdiAccountKeyOutline,
  mdiAccountMultipleOutline,
  mdiAccountTieOutline,
  mdiCalendarCheckOutline,
  mdiCalendarClockOutline,
  mdiCartOutline,
  mdiCashMinus,
  mdiCashMultiple,
  mdiCashPlus,
  mdiChartBoxOutline,
  mdiChartLine,
  mdiChartPie,
  mdiChefHat,
  mdiClipboardListOutline,
  mdiClockOutline,
  mdiCloseOctagonOutline,
  mdiCogOutline,
  mdiCreditCardOutline,
  mdiDatabaseOutline,
  mdiFloorPlan,
  mdiFlashOutline,
  mdiFolderOutline,
  mdiFoodForkDrink,
  mdiGiftOutline,
  mdiHelpCircleOutline,
  mdiPackageVariant,
  mdiPackageVariantClosed,
  mdiPaletteOutline,
  mdiPercentCircleOutline,
  mdiPrinterPosOutline,
  mdiReceipt,
  mdiReceiptTextEditOutline,
  mdiResize,
  mdiRulerSquare,
  mdiShapeOutline,
  mdiShieldAccountOutline,
  mdiSilverwareForkKnife,
  mdiStoreOutline,
  mdiTableChair,
  mdiTagMultipleOutline,
  mdiTagOutline,
  mdiTextBoxSearchOutline,
  mdiTicketPercentOutline,
  mdiTruckDeliveryOutline,
  mdiTruckFastOutline,
  mdiViewDashboardOutline,
  mdiViewGridOutline,
  mdiWalletOutline,
} from "@mdi/js";

const ICONS = {
  Dashboard: mdiViewDashboardOutline,
  "POS Billing": mdiCartOutline,
  Expenses: mdiCashMinus,
  "Expenses Entry": mdiCashPlus,
  "Day Close": mdiCalendarCheckOutline,
  Products: mdiPackageVariantClosed,
  Combos: mdiFoodForkDrink,
  Reports: mdiChartBoxOutline,
  Customer: mdiAccountGroupOutline,
  Promotions: mdiTagMultipleOutline,
  Users: mdiAccountMultipleOutline,
  "Access Levels": mdiShieldAccountOutline,
  Help: mdiHelpCircleOutline,
  Settings: mdiCogOutline,
  "Bill Formats": mdiReceiptTextEditOutline,
  "Audit Log": mdiTextBoxSearchOutline,
  "Sales Report": mdiChartLine,
  "KIT Master": mdiShapeOutline,
  Coupons: mdiTicketPercentOutline,
  "Bill Buster": mdiFlashOutline,
  "Happy Hours": mdiClockOutline,
  Roles: mdiAccountKeyOutline,
  Category: mdiShapeOutline,
  SubCategory: mdiShapeOutline,
  Units: mdiRulerSquare,
  "Tax/GST": mdiPercentCircleOutline,
  "Payment Modes": mdiCreditCardOutline,
  "Expenses Heads": mdiWalletOutline,
  "Payment Collection": mdiCashMultiple,
  "Bill Summary": mdiReceipt,
  "Tax Breakup": mdiChartPie,
  "Customer Sales Report": mdiChartLine,
  "Bill Wise Sales Report": mdiReceipt,
  "Stock Status Report": mdiPackageVariant,
  "Stock Adjustment Report": mdiPackageVariant,
  "Stock Movement Report": mdiTruckFastOutline,
  "Transfer In Report": mdiTruckDeliveryOutline,
  "Transfer Out Report": mdiTruckFastOutline,
  "Sales Man Report": mdiAccountTieOutline,
  "Stock Transfer Out": mdiTruckFastOutline,
  "Stock Transfer In": mdiTruckDeliveryOutline,
  Teams: mdiAccountGroupOutline,
  Brand: mdiTagOutline,
  Colour: mdiPaletteOutline,
  Size: mdiResize,
  "Sales Man": mdiAccountTieOutline,
  "Purchase Wise Discounts": mdiTagOutline,
  "Product Wise Discounts": mdiTagOutline,
  "Group Wise Discounts": mdiTagMultipleOutline,
  "Business Profile": mdiStoreOutline,
  Subscription: mdiCreditCardOutline,
  "Table Types": mdiShapeOutline,
  Floors: mdiFloorPlan,
  Tables: mdiTableChair,
  "Table Layout": mdiViewGridOutline,
  "Table Reservation": mdiCalendarClockOutline,
  "KOT System": mdiPrinterPosOutline,
  "Kitchen Display System": mdiChefHat,
  "KOT Orders": mdiClipboardListOutline,
  Complimentary: mdiGiftOutline,
  "Profit Margin Report": mdiChartLine,
  "KOT Report": mdiClipboardListOutline,
  "Reservation Report": mdiCalendarCheckOutline,
  "Discounts & Offers Report": mdiTicketPercentOutline,
  "Cancellation Report": mdiCloseOctagonOutline,
  "Stock Adjustment": mdiPackageVariant,
};

const SECTION_ICONS = [
  [/report/i, mdiChartBoxOutline],
  [/stock|inventory|transfer/i, mdiPackageVariant],
  [/promo|discount|coupon|offer/i, mdiTagMultipleOutline],
  [/user|access|role|team/i, mdiShieldAccountOutline],
  [/table|kot|kitchen|restaurant|floor/i, mdiSilverwareForkKnife],
  [/expense/i, mdiWalletOutline],
  [/setting|config|hardware/i, mdiCogOutline],
  [/master|product|catalog/i, mdiDatabaseOutline],
];

export const menuIcon = (label) => ICONS[label] ?? mdiFolderOutline;
export const sectionIcon = (title = "") =>
  SECTION_ICONS.find(([pattern]) => pattern.test(title))?.[1] ??
  ICONS[title] ??
  mdiFolderOutline;

export const slugOf = (label) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const pathOf = (label) =>
  label === "Dashboard" ? "/home" : `/m/${slugOf(label)}`;

// Permissions from the API become menu sections, the same way the app's drawer does it.
export function buildMenu(
  permissions = [],
  { kotEnabled = true, renewalOnly = false } = {},
) {
  if (renewalOnly) {
    return [
      {
        id: "renewal",
        title: "Renew Subscription",
        items: [{ id: "renewal", label: "Subscription" }],
      },
    ];
  }

  const sections = permissions.map((feature) => {
    const subs = feature?.subFeatures || [];
    const featureLevel =
      subs.length > 0 && subs.every((sub) => sub?.subFeature == null);

    if (featureLevel) {
      if (!subs.some((sub) => Number(sub?.view) === 1)) return null;
      const title =
        feature.feature === "Sales/Billing" ? "POS Billing" : feature.feature;
      return {
        id: feature.featureId,
        title,
        items: [{ id: feature.featureId, label: title }],
      };
    }

    const items = subs
      .filter((sub) => Number(sub?.view) === 1)
      .map((sub) => ({ id: sub.subFeatureId, label: sub.subFeature }));

    if (/report/i.test(feature.feature)) {
      const addReport = (label, pattern) => {
        if (
          items.some((item) => pattern.test(item.label || "")) &&
          !subs.some((sub) => sub.subFeature === label)
        ) {
          items.push({ id: slugOf(label), label });
        }
      };
      addReport("Stock Adjustment Report", /stock status|transfer/i);
      addReport(
        "Stock Movement Report",
        /stock status|stock adjustment|transfer/i,
      );
    }
    if (
      items.some((item) => item.label === "Products") &&
      !items.some((item) => item.label === "Combos")
    ) {
      items.push({ id: "combos", label: "Combos" });
    }
    return { id: feature.featureId, title: feature.feature, items };
  });

  return sections
    .filter(Boolean)
    .filter(
      (section) =>
        kotEnabled || !/^restaurant(?: menu)?$/i.test(section.title?.trim()),
    )
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => item.label !== "Dashboard"),
    }))
    .filter((section) => section.items.length > 0);
}
