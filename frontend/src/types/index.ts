export interface Category {
   id: number;
   name: string;
   color: string;
   is_protected: boolean;
}

export type TaskCategory = Pick<Category, "id" | "name" | "color">;

export interface LinkItem {
   id?: number | null;
   title: string;
   to: string;
   icon?: string;
   color?: string;
   tonal?: boolean;
   is_protected?: boolean;
}

export type RecurrenceType = "none" | "daily" | "weekly" | "monthly";
export type NotificationType = "success" | "error" | "warning" | "info";

export interface Task {
   id: number;
   title: string;
   notes: string | null;
   category_id: number | null;
   category: TaskCategory | null;
   date: string | null;
   time: string | null;
   recurrence_type: RecurrenceType;
   recurrence_days: number[] | null;
   done: boolean;
   occurrence_date: string | null;
}

export type TaskPayload = Omit<
   Task,
   "id" | "category" | "done" | "occurrence_date"
>;
export type CategoryPayload = Omit<Category, "id" | "is_protected">;

export interface AllCategoriesItem {
   id: null;
   name: string;
   color: null;
   is_protected: true;
   is_all: true;
}

export type CategoryNavItem = Category | AllCategoriesItem;

export const isAllCategoriesItem = (
   item: CategoryNavItem,
): item is AllCategoriesItem => "is_all" in item;

export type groupOption = "none" | "date" | "occurrence_date" | "category";

export interface ListItem {
   id: string | number | null;
   name: string;
}
