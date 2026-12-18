"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useI18n } from "@/lib/i18n";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

export function LocaleLink({ href, ...props }: Props) {
  const { locale } = useI18n();
  const localizedHref = href === "/"
    ? `/${locale}`
    : href.startsWith("/") && !href.startsWith("//")
      ? `/${locale}${href}`
      : href;
  return <Link href={localizedHref} {...props} />;
}
