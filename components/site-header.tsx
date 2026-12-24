"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LogOut, Menu } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import BrandMark from "@/components/brand-mark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const marketLinks = [
  { label: "Buy", href: "/?transaction=Buy" },
  { label: "Rent", href: "/?transaction=Rent" },
  { label: "Commercial", href: "/?category=commercial" },
  { label: "Explore", href: "/#featured-properties" },
];

const marketLinkClass =
  "whitespace-nowrap text-[13px] font-medium text-muted-foreground transition-colors hover:text-primary";
const ownerLinkClass =
  "whitespace-nowrap text-xs font-semibold text-foreground/80 transition-colors hover:text-primary xl:text-[13px]";
const mobileLinkClass =
  "flex min-h-12 items-center rounded-xl px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-primary";

export default function SiteHeader() {
  const router = useRouter();
  const { user, isLoading, role, roleLoading, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  async function handleLogout() {
    setLogoutError("");

    try {
      setIsMobileMenuOpen(false);
      await signOut();
      router.replace("/");
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out.",
      );
    }
  }

  return (
    <header
      data-scrolled={isScrolled}
      className={`sticky top-0 z-50 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300 ${
        isScrolled
          ? "border-border/70 bg-background/85 shadow-sm"
          : "border-border/55 bg-background/95"
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
        <div className="flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <Link
          href="/"
          aria-label="Nviraa home"
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/40 bg-forest-deep text-gold">
            <BrandMark className="h-7 w-7" />
          </span>
          <span className="font-display text-[22px] font-semibold tracking-[-0.06em] text-foreground">
            Nviraa
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden min-w-0 flex-1 items-center justify-end gap-3 lg:flex xl:gap-5"
        >
          <div className="flex items-center gap-3 xl:gap-5">
            {marketLinks.map((item) => (
              <Link key={item.label} href={item.href} className={marketLinkClass}>
                {item.label}
              </Link>
            ))}
          </div>
          {user && (
            <div className="flex items-center gap-3 border-l border-border pl-3 xl:gap-4 xl:pl-5">
              <Link href="/saved" className={ownerLinkClass}>
                Saved
              </Link>
              <Link href="/my-properties" className={ownerLinkClass}>
                My Properties
              </Link>
              <Link href="/my-leads" className={ownerLinkClass}>
                My Leads
              </Link>
              {!roleLoading && role === "admin" && (
                <Link href="/admin" className={ownerLinkClass}>
                  Admin
                </Link>
              )}
            </div>
          )}
          <div className="flex shrink-0 items-center gap-3 border-l border-border pl-3 xl:pl-5">
            <PostPropertyLink />
            {isLoading ? (
              <span className="h-9 w-9 animate-pulse rounded-full bg-secondary" />
            ) : user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open account menu"
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-xs font-semibold text-primary shadow-sm transition hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {user.email?.slice(0, 1).toUpperCase() ?? "U"}
                    <ChevronDown
                      size={11}
                      className="absolute -bottom-0.5 -right-0.5 rounded-full bg-card"
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52">
                  <div className="px-3 py-2 text-xs text-muted-foreground">
                    {user.email}
                  </div>
                  <DropdownMenuItem onSelect={() => void handleLogout()}>
                    <LogOut size={15} />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href="/login"
                className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-primary transition hover:bg-accent"
              >
                Login
              </Link>
            )}
          </div>
        </nav>

        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-primary transition hover:bg-accent lg:hidden"
            >
              <Menu size={19} />
            </button>
          </SheetTrigger>
          <SheetContent className="overflow-y-auto border-l-border bg-background p-0">
            <div className="border-b border-gold/30 px-6 pb-5 pt-7 pr-16">
              <SheetTitle className="font-display text-2xl font-semibold text-foreground">
                Nviraa
              </SheetTitle>
              <SheetDescription className="mt-1 text-sm text-muted-foreground">
                Find a place to call home.
              </SheetDescription>
            </div>
            <div className="space-y-6 px-5 py-5">
              <PostPropertyLink
                fullWidth
                onClick={() => setIsMobileMenuOpen(false)}
              />

              <nav aria-label="Explore properties" className="space-y-1">
                <p className="px-4 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  Explore
                </p>
                {[
                  { label: "Buy properties", href: "/?transaction=Buy" },
                  { label: "Rent properties", href: "/?transaction=Rent" },
                  { label: "Commercial", href: "/?category=commercial" },
                  { label: "Explore all homes", href: "/#featured-properties" },
                ].map((item) => (
                  <SheetClose asChild key={item.href}>
                    <Link href={item.href} className={mobileLinkClass}>
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>

              {user && (
                <nav aria-label="Owner account" className="space-y-1">
                  <p className="px-4 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                    Your account
                  </p>
                  {[
                    { label: "Saved properties", href: "/saved" },
                    { label: "My Properties", href: "/my-properties" },
                    { label: "My Leads", href: "/my-leads" },
                    ...(!roleLoading && role === "admin"
                      ? [{ label: "Admin", href: "/admin" }]
                      : []),
                  ].map((item) => (
                    <SheetClose asChild key={item.href}>
                      <Link href={item.href} className={mobileLinkClass}>
                        {item.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              )}

              <div className="space-y-2 border-t border-border pt-5">
                {isLoading ? (
                  <p className="px-4 py-3 text-sm text-muted-foreground">
                    Checking your account…
                  </p>
                ) : user ? (
                  <>
                    <p className="truncate px-4 text-xs text-muted-foreground">
                      {user.email}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
                    >
                      <LogOut size={17} />
                      Log out
                    </button>
                  </>
                ) : (
                  <SheetClose asChild>
                    <Link href="/login" className={mobileLinkClass}>
                      Login
                    </Link>
                  </SheetClose>
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>
        </div>
      </div>
      {logoutError && (
        <p
          role="alert"
          className="mx-auto max-w-[1440px] px-5 pb-3 text-right text-xs text-red-700 sm:px-8"
        >
          {logoutError}
        </p>
      )}
    </header>
  );
}

function PostPropertyLink({
  fullWidth = false,
  onClick,
}: {
  fullWidth?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href="/post-property"
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
        fullWidth ? "w-full" : "whitespace-nowrap"
      }`}
    >
      Post Property
      <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-gold">
        Free
      </span>
    </Link>
  );
}
