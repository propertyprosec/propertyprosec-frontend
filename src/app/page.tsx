import { authConfig } from "@/authConfig";
import GoogleOneTapLogin from "@/components/auth/GoogleOneTapLogin";
import FooterMenu from "@/components/footer/FooterMenu";
import HeaderMenu from "@/components/header/HeaderMenu";
import ImageSliderWrapper from "@/components/images/ImageSlider";
import ServicesCard from "@/components/services/ServicesCard";
import { ourServices } from "@/components/services/services";
import { PROPERTIES_ROUTE, PRODUCTS_ROUTE, MY_LISTING_ROUTE, ADMIN_PROPERTIES_ROUTE } from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import FeaturedProperties from "@/components/home/FeaturedProperties";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import Spinner from "@/components/misc/Spinner";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default async function Home() {
  const session = await getServerSession(authConfig);

  if (session) {
    const user = session.user;

    switch (user.role) {
      case USER_ROLE.LANDLORD:
      case USER_ROLE.DEVELOPER:
      case USER_ROLE.LAWYER:
        redirect(MY_LISTING_ROUTE);
        break;
      case USER_ROLE.ADMIN:
        redirect(ADMIN_PROPERTIES_ROUTE);
        break;
      case USER_ROLE.BUYER:
      case USER_ROLE.AFFILIATE:
      default:
        redirect(PROPERTIES_ROUTE);
        break;
    }
  }

  return (
    <main className="relative min-h-screen flex flex-col">
      <GoogleOneTapLogin />
      <HeaderMenu />
      <div className="relative">
        <ImageSliderWrapper />
      </div>
      <div className="mx-auto w-full max-w-screen-xl flex-1 space-y-16 px-4 py-12 sm:px-6 lg:py-16 lg:px-8">
        <section>
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1.5">
              Core Capabilities
            </p>
            <h2 className="font-bold text-2xl text-gray-900 md:text-3xl tracking-tight">
              What We Offer
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              End-to-end real estate services tailored for buyers, tenants, landlords, and developers.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:items-stretch lg:grid-cols-3">
            {ourServices.map((service, index) => (
              <ServicesCard
                key={index}
                {...service}
              />
            ))}
          </div>
        </section>

        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1.5">
                Verified Listings
              </p>
              <h2 className="font-bold text-2xl text-gray-900 md:text-3xl tracking-tight">
                Featured Properties
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Explore inspected residential and commercial properties ready for rent or purchase.
              </p>
            </div>
            <Link
              href={PROPERTIES_ROUTE}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-blue400 transition-colors shrink-0"
              prefetch
            >
              <span>View all properties</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <Suspense fallback={<Spinner fullScreen={false} size="md" message="Loading properties..." />}>
            <FeaturedProperties />
          </Suspense>
        </section>

        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1.5">
                Marketplace
              </p>
              <h2 className="font-bold text-2xl text-gray-900 md:text-3xl tracking-tight">
                Featured Products
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Building materials, fixtures, and home essentials from verified suppliers.
              </p>
            </div>
            <Link
              href={PRODUCTS_ROUTE}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-blue400 transition-colors shrink-0"
              prefetch
            >
              <span>View all products</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <Suspense fallback={<Spinner fullScreen={false} size="md" message="Loading products..." />}>
            <FeaturedProducts />
          </Suspense>
        </section>
      </div>
      <FooterMenu />
    </main>
  );
}
