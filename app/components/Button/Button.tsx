import type { ReactNode } from "react";

type ButtonProps = {
  children: ReactNode
  variant?: "enable" | "disabled"
  type?: "submit" | "w-logo" | "logo"
  onClick?: () => void
  className?:string
};

export default function Button({
  children,
  variant = "enable",
  type = "submit",
  onClick,
  className=""

}: ButtonProps) {
  return (
    <button>
      {children}
    </button>
  );
}
