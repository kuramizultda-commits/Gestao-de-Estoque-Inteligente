"use client";

import type { ComponentProps } from "react";
import { Select } from "./campo";

/** Select de filtro que envia o formulário GET ao mudar. */
export function SelectAuto(props: ComponentProps<typeof Select>) {
  return <Select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
