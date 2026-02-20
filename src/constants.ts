import { Category } from './types';
import {
    Home,
    ShoppingCart,
    Car,
    Zap,
    HeartPulse,
    Shield,
    Tv,
    ShoppingBag,
    PiggyBank,
    DollarSign,
    MoreHorizontal,
    Banknote,
    Briefcase,
    Gift,
    Wrench,
    Coffee,
    Smartphone,
    Laptop,
    Plane,
    Train,
    Umbrella,
    Sun,
    Moon,
    Smile,
    Music,
    Book,
    GraduationCap,
    Dumbbell,
    Utensils,
    Wifi,
    Phone,
    Camera,
    Headphones,
    Gamepad,
    Ticket,
    Anchor,
    Bike,
    Pill
} from 'lucide-react';

export const CATEGORY_ICONS: Record<string, React.ElementType> = {
    [Category.HOUSING]: Home,
    [Category.MAINTENANCE]: Wrench,
    [Category.FOOD]: Utensils,
    [Category.MEDICINES]: Pill,
    [Category.TRANSPORT]: Car,
    [Category.UTILITIES]: Zap,
    [Category.HEALTH]: HeartPulse,
    [Category.INSURANCE]: Shield,
    [Category.ENTERTAINMENT]: Tv,
    [Category.SHOPPING]: ShoppingBag,
    [Category.SAVINGS]: PiggyBank,
    [Category.LOAN]: Banknote,
    [Category.WORK]: Briefcase,
    [Category.SALARY]: Briefcase,
    [Category.BONUS]: Gift,
    [Category.INCOME]: DollarSign,
    [Category.OTHER]: MoreHorizontal,
};

export const INCOME_CATEGORIES = [
    Category.SALARY,
    Category.BONUS,
    Category.INCOME,
    Category.SAVINGS,
    Category.OTHER
];

export const EXPENSE_CATEGORIES = [
    Category.HOUSING,
    Category.MAINTENANCE,
    Category.FOOD,
    Category.MEDICINES,
    Category.TRANSPORT,
    Category.UTILITIES,
    Category.HEALTH,
    Category.INSURANCE,
    Category.ENTERTAINMENT,
    Category.SHOPPING,
    Category.WORK,
    Category.OTHER
];

export const CATEGORY_COLORS: Record<string, string> = {
    [Category.HOUSING]: '#ef4444',
    [Category.MAINTENANCE]: '#f97316', // Orange
    [Category.FOOD]: '#f59e0b',
    [Category.MEDICINES]: '#14b8a6', // Teal
    [Category.TRANSPORT]: '#eab308',
    [Category.UTILITIES]: '#84cc16',
    [Category.HEALTH]: '#10b981',
    [Category.INSURANCE]: '#06b6d4',
    [Category.ENTERTAINMENT]: '#3b82f6',
    [Category.SHOPPING]: '#6366f1',
    [Category.SAVINGS]: '#8b5cf6',
    [Category.LOAN]: '#d946ef', // Fuchsia
    [Category.WORK]: '#475569', // Slate 600
    [Category.SALARY]: '#ec4899', // Pink
    [Category.BONUS]: '#f43f5e', // Rose
    [Category.INCOME]: '#10b981', // Green for income
    [Category.OTHER]: '#64748b',
};

export const ASSET_CATEGORIES = [
    Category.SAVINGS,
    Category.HOUSING,
    Category.LOAN,
    Category.OTHER
];

// Available icons for custom categories
export const ICON_LIBRARY: Record<string, React.ElementType> = {
    'Home': Home,
    'Food': ShoppingCart,
    'Meds': Pill,
    'Car': Car,
    'Zap': Zap,
    'Health': HeartPulse,
    'Shield': Shield,
    'Tv': Tv,
    'Bag': ShoppingBag,
    'Pig': PiggyBank,
    'Dollar': DollarSign,
    'Wrench': Wrench,
    'Coffee': Coffee,
    'Phone': Smartphone,
    'Laptop': Laptop,
    'Plane': Plane,
    'Train': Train,
    'Umbrella': Umbrella,
    'Sun': Sun,
    'Moon': Moon,
    'Smile': Smile,
    'Music': Music,
    'Book': Book,
    'Grad': GraduationCap,
    'Gym': Dumbbell,
    'Fork': Utensils,
    'Wifi': Wifi,
    'Call': Phone,
    'Camera': Camera,
    'Headphones': Headphones,
    'Game': Gamepad,
    'Ticket': Ticket,
    'Anchor': Anchor,
    'Bike': Bike,
    'Briefcase': Briefcase,
    'Gift': Gift,
    'More': MoreHorizontal,
};
