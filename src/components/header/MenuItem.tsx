import Link from "next/link";

interface MenuItemProps {
  menu: {
    name: string;
    url: string;
    icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  };
  pathname: string;
}

const MenuItem = ({ menu, pathname }: MenuItemProps) => {
  const Icon = menu.icon;
  const isActive =
    pathname === menu.url ||
    (menu.url === "/loans" && pathname === "/take-loan") ||
    (menu.url !== "/" &&
      pathname?.startsWith(menu.url + "/") &&
      !(menu.url === "/properties" && pathname?.startsWith("/properties/me")) &&
      !(menu.url === "/products" && pathname?.startsWith("/products/me")));

  return (
    <li>
      <Link
        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
          isActive
            ? "bg-primary/10 text-primary font-semibold"
            : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/80"
        }`}
        href={menu.url}
        prefetch
      >
        <span className="md:hidden">
          {Icon && (
            <Icon
              className={`h-4 w-4 ${isActive ? "stroke-primary text-primary" : "text-gray-500"}`}
              aria-hidden={true}
            />
          )}
        </span>
        <span>{menu.name}</span>
      </Link>
    </li>
  );
};

export default MenuItem;
