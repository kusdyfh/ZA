import {
  LayoutDashboard,
  Shirt,
  FolderTree,
  LayoutGrid,
  Award,
  Tags,
  Palette,
  Ruler,
  ShoppingBag,
  ShoppingCart,
  Warehouse,
  Users,
  Star,
  FileText,
  Bell,
  UserCog,
  ShieldCheck,
  KeyRound,
  Settings,
  MapPin,
  Truck,
  Package,
  Coins,
  Type,
  CaseSensitive,
  BookOpen,
  Contact,
  Instagram,
  Handshake,
  Baby,
  type LucideIcon,
} from 'lucide-react';
import { defineMessages } from './i18n/define-messages';

export const navMessages = defineMessages(
  {
    dashboard: 'Dashboard',
    catalog: 'Catalog',
    products: 'Products',
    categories: 'Categories',
    collections: 'Collections',
    brands: 'Brands',
    tags: 'Tags',
    colors: 'Colors',
    sizes: 'Sizes',
    operations: 'Operations',
    orders: 'Orders',
    inventory: 'Inventory',
    customers: 'Customers',
    carts: 'Customer carts',
    marketing: 'Marketing',
    reviews: 'Reviews',
    cms: 'CMS',
    homepageTexts: 'Homepage texts',
    storeFonts: 'Store fonts',
    brandStory: 'Brand story',
    dolls: 'Dolls',
    storeContact: 'Contact & social',
    instagram: 'Instagram',
    collaborations: 'Collaborations',
    shipping: 'Shipping',
    shipments: 'Shipments',
    zones: 'Zones',
    methods: 'Methods',
    rates: 'Rates',
    system: 'System',
    notifications: 'Notifications',
    staff: 'Staff',
    roles: 'Roles',
    permissions: 'Permissions',
    settings: 'Settings',
  },
  {
    dashboard: 'الرئيسية',
    catalog: 'الكتالوج',
    products: 'المنتجات',
    categories: 'التصنيفات',
    collections: 'المجموعات',
    brands: 'العلامات التجارية',
    tags: 'الوسوم',
    colors: 'الألوان',
    sizes: 'المقاسات',
    operations: 'العمليات',
    orders: 'الطلبات',
    inventory: 'المخزون',
    customers: 'العملاء',
    carts: 'سلات العملاء',
    marketing: 'التسويق',
    reviews: 'التقييمات',
    cms: 'صفحات المتجر',
    homepageTexts: 'نصوص الصفحة الرئيسية',
    storeFonts: 'خطوط المتجر',
    brandStory: 'قصة البراند',
    dolls: 'الدمى',
    storeContact: 'التواصل والحسابات',
    instagram: 'إنستغرام',
    collaborations: 'طلبات التعاون',
    shipping: 'الشحن',
    shipments: 'الشحنات',
    zones: 'مناطق التوصيل',
    methods: 'طرق الشحن',
    rates: 'أسعار الشحن',
    system: 'النظام',
    notifications: 'الإشعارات',
    staff: 'الموظفون',
    roles: 'الأدوار',
    permissions: 'الصلاحيات',
    settings: 'الإعدادات',
  },
);

export type NavLabelKey = keyof (typeof navMessages)['en'];

export interface NavItem {
  label: NavLabelKey;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: NavLabelKey;
  items: NavItem[];
}

/**
 * Grouped by DDD module per docs/09-DESIGN-SYSTEM.md §7 (Catalog /
 * Operations / Marketing / System). Every item is always rendered —
 * this app has no reliable way to know the logged-in admin's
 * permission set ahead of time (ADR 0019 §3), so per-page 403 handling
 * is the real access gate, not nav visibility.
 */
export const DASHBOARD_ITEM: NavItem = {
  label: 'dashboard',
  href: '/',
  icon: LayoutDashboard,
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'catalog',
    items: [
      { label: 'products', href: '/products', icon: Shirt },
      { label: 'categories', href: '/categories', icon: FolderTree },
      { label: 'collections', href: '/collections', icon: LayoutGrid },
      { label: 'brands', href: '/brands', icon: Award },
      { label: 'tags', href: '/tags', icon: Tags },
      { label: 'colors', href: '/colors', icon: Palette },
      { label: 'sizes', href: '/sizes', icon: Ruler },
    ],
  },
  {
    label: 'operations',
    items: [
      { label: 'orders', href: '/orders', icon: ShoppingCart },
      { label: 'inventory', href: '/inventory', icon: Warehouse },
      { label: 'customers', href: '/customers', icon: Users },
      { label: 'carts', href: '/carts', icon: ShoppingBag },
    ],
  },
  {
    label: 'marketing',
    items: [
      { label: 'reviews', href: '/reviews', icon: Star },
      { label: 'cms', href: '/cms', icon: FileText },
      { label: 'homepageTexts', href: '/homepage-texts', icon: Type },
      { label: 'storeFonts', href: '/store-fonts', icon: CaseSensitive },
      { label: 'brandStory', href: '/brand-story', icon: BookOpen },
      { label: 'dolls', href: '/dolls', icon: Baby },
      { label: 'storeContact', href: '/store-contact', icon: Contact },
      { label: 'instagram', href: '/instagram', icon: Instagram },
      { label: 'collaborations', href: '/collaborations', icon: Handshake },
    ],
  },
  {
    label: 'shipping',
    items: [
      { label: 'shipments', href: '/shipping/shipments', icon: Truck },
      { label: 'zones', href: '/shipping/zones', icon: MapPin },
      { label: 'methods', href: '/shipping/methods', icon: Package },
      { label: 'rates', href: '/shipping/rates', icon: Coins },
    ],
  },
  {
    label: 'system',
    items: [
      { label: 'notifications', href: '/notifications', icon: Bell },
      { label: 'staff', href: '/staff', icon: UserCog },
      { label: 'roles', href: '/roles', icon: ShieldCheck },
      { label: 'permissions', href: '/permissions', icon: KeyRound },
      { label: 'settings', href: '/settings', icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = [
  DASHBOARD_ITEM,
  ...NAV_GROUPS.flatMap((group) => group.items),
];
