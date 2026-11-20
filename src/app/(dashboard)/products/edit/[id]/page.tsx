import { authConfig } from "@/authConfig";
import ProductForm from "@/components/forms/ProductForm";
import { HOME_ROUTE, SIGN_IN_ROUTE } from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import ErrorDisplay from "@/components/misc/ErrorDisplay";
import { ICategory } from "@/interface/category";
import { ICountry } from "@/interface/location";
import { fetchCategories } from "@/services/categories.service";
import { fetchACountry } from "@/services/location.service";
import { fetchProductById } from "@/services/product.service";
import { NIGERIAN_COUNTRY_ID } from "@/constants/general";

interface IProps {
  params: Promise<{
    id: string;
  }>;
}

async function Page(props: IProps) {
  const session = await getServerSession(authConfig);
  const params = await props.params;

  if (!session) {
    redirect(SIGN_IN_ROUTE);
  }

  const user = session.user;
  const token = user?.token;

  const [country, categories, product] = await Promise.all([
    fetchACountry(NIGERIAN_COUNTRY_ID),
    fetchCategories("product"),
    fetchProductById(params.id, token, { cache: "no-cache" }),
  ]);

  if (!country?.success || !product?.success || !product?.data) {
    return <ErrorDisplay message="Failed to load product details for editing" />;
  }

  if (user.role !== USER_ROLE.ADMIN && product.data.userId !== user.id) {
    redirect(HOME_ROUTE);
  }

  return (
    <ProductForm
      country={country.data as ICountry}
      categories={(categories?.data as ICategory[]) || []}
      product={product.data}
      mode="edit"
    />
  );
}

export default Page;
