import ProductCard from "@/components/products/ProductCard";
import { fetchAllProducts } from "@/services/product.service";
import { IProduct } from "@/interface/product";

export default async function FeaturedProducts() {
  let products;
  try {
    products = await fetchAllProducts(
      { limit: 6, frontPage: "true" },
      {
        cache: "force-cache",
        next: { revalidate: 300, tags: ["products"] },
      }
    );
  } catch (error) {
    console.error("Failed to fetch products:", error);
  }

  const publishedProducts =
    products?.data?.data?.filter(
      (product: IProduct) => product.status === "published"
    ) || [];
  const hasPublishedProducts = publishedProducts.length > 0;

  return (
    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {!products && (
        <p className="col-span-full text-center text-gray-500">
          Unable to load products. Please try again later.
        </p>
      )}
      {products && !hasPublishedProducts && (
        <p className="col-span-full text-center text-gray-500">
          No published products available at the moment.
        </p>
      )}
      {hasPublishedProducts &&
        publishedProducts.map((product: IProduct, index: number) => (
          <ProductCard key={product.id || index} product={product} />
        ))}
    </div>
  );
}
