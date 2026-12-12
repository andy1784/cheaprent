import { useState } from 'react';

const links = [
  { href: '/#search', label: 'Find a rental' },
  { href: '/about', label: 'How it works' },
  { href: '/account/sign-in', label: 'Sign in' },
  { href: '/account/sign-up', label: 'Create account' },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative md:hidden">
      <button
        type="button"
        className="grid size-10 place-items-center rounded-full border border-black/10"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{open ? '×' : '☰'}</span>
      </button>
      {open && (
        <nav
          id="mobile-menu"
          className="absolute right-0 top-12 z-20 flex w-56 flex-col rounded-2xl border border-black/5 bg-white p-2 shadow-xl"
          aria-label="Mobile navigation"
        >
          {links.map((link) => (
            <a
              key={link.href}
              className="rounded-xl px-4 py-3 text-sm font-medium hover:bg-paper"
              href={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}
