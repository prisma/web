import Link from "next/link";
import { PrismaLogoMenu } from "@prisma-docs/ui/components/prisma-logo-menu";
import { PrismaLockup } from "@/components/brand/prisma-lockup";

// Right-clicking the logo opens the shared brand menu (the same one the docs
// and blog headers use). On the site its links stay relative.
export function Logo() {
  return (
    <PrismaLogoMenu section="website" siteUrl="">
      <Link href="/" className="flex items-center">
        <PrismaLockup priority className="h-auto w-[110px]" />
      </Link>
    </PrismaLogoMenu>
  );
}
