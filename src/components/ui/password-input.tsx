import { forwardRef, useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const PasswordInput = forwardRef<HTMLInputElement, Omit<ComponentProps<"input">, "type">>(
  ({ className, disabled, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    const label = visible ? "Hide password" : "Show password";
    return (
      <div className="relative">
        <Input {...props} ref={ref} disabled={disabled} type={visible ? "text" : "password"} className={cn("pr-11", className)} />
        <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={label} title={label} aria-pressed={visible}
          className="absolute right-0 top-0 size-9 text-muted-foreground" onClick={() => setVisible((value) => !value)}>
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </Button>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";