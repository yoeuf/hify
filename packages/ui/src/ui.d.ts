declare module "@hify/ui" {
  import { ReactNode, FC, ForwardRefExoticComponent, RefAttributes } from "react";

  export const Button: ForwardRefExoticComponent<any>;
  export const Badge: ForwardRefExoticComponent<any>;
  export const Card: ForwardRefExoticComponent<any>;
  export const CardHeader: ForwardRefExoticComponent<any>;
  export const CardTitle: ForwardRefExoticComponent<any>;
  export const CardDescription: ForwardRefExoticComponent<any>;
  export const CardContent: ForwardRefExoticComponent<any>;
  export const CardFooter: ForwardRefExoticComponent<any>;
  export const Input: ForwardRefExoticComponent<any>;
  export const Textarea: ForwardRefExoticComponent<any>;
  export const Switch: ForwardRefExoticComponent<any>;
  export const Select: FC<any>;
  export const MultiSelect: FC<any>;
  export const Modal: FC<any>;
  export const Tabs: FC<any>;
  export const Table: ForwardRefExoticComponent<any>;
  export const TableHeader: ForwardRefExoticComponent<any>;
  export const TableBody: ForwardRefExoticComponent<any>;
  export const TableFooter: ForwardRefExoticComponent<any>;
  export const TableHead: ForwardRefExoticComponent<any>;
  export const TableRow: ForwardRefExoticComponent<any>;
  export const TableCell: ForwardRefExoticComponent<any>;
  export const KPICard: FC<any>;
  export const AdvancedSearch: FC<any>;
  export const ExportWidget: FC<any>;
  export const Tooltip: FC<any>;
  export const ToastContainer: FC<any>;
  export function triggerToast(message: string, type?: string, duration?: number): void;
}
