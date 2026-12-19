"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { NumericFormat } from "react-number-format";

import CustomInput from "../inputs/CustomInput";
import SelectInput, { ISelectOption } from "../inputs/SelectInput";
import TitleWithHR from "../misc/TitleWithHR";
import TextArea from "../inputs/TextArea";
import CustomButton from "../buttons/CustomButton";
import NewImagePreview, { IExistingImage } from "../files/NewImagePreview";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import {
  extractNumFromString,
  extractServerErrorMessage,
  showSubscriptionLimitToast,
  showToaster,
} from "@/lib/general";
import { fetchUserInfo } from "@/services/auth.service";
import { SUBSCRIPTION_ROUTE } from "@/constants/routes";
import {
  appendCaptionsToFormData,
  getFileCaption,
  isVideoFile,
  normalizeMediaUrl,
} from "@/lib/files";
import { SelectedImagePreview } from "@/interface/image";
import { ICategory } from "@/interface/category";
import {
  IProduct,
  parseProductMeta,
  PRODUCT_UNITS,
  PRODUCT_WARRANTY_OPTIONS,
} from "@/interface/product";
import { ICity, ICountry } from "@/interface/location";
import { createProduct, updateProduct } from "@/services/product.service";
import { revalidateProductData } from "@/actions/product";
import { useFormDraft } from "@/hooks/useFormDraft";
import { FormDraftBanner } from "./FormDraftBanner";
import {
  DuplicateTitleWarningDialog,
  isDuplicateTitleError,
} from "./DuplicateTitleWarningDialog";

const PRODUCT_CONDITIONS = [
  { label: "New", value: "new" },
  { label: "Used", value: "used" },
  { label: "Refurbished", value: "refurbished" },
  { label: "Not Applicable", value: "not_applicable" },
];

const PRODUCT_CAPTION_SUGGESTIONS = [
  "Front View",
  "Back View",
  "Detail View",
  "Packaging",
  "Specification Tag",
];

const ProductFormSchema = z
  .object({
    title: z.string().min(3, "Title must be at least 3 characters"),
    description: z.string().min(10, "Description must be at least 10 characters"),
    condition: z.enum(["new", "used", "refurbished", "not_applicable"]),
    brand: z.string().optional(),
    model: z.string().optional(),
    specifications: z.string().optional(),
    price: z.string().min(1, "Price is required"),
    quantity: z.string().min(1, "Quantity is required"),
    unit: z.string().default("piece"),
    minOrderQuantity: z.string().optional(),
    warranty: z.string().default("none"),
    negotiable: z.boolean().default(false),
    categoryId: z.string().min(1, "Category is required"),
    subcategoryId: z.string().optional(),
    stateId: z.string().min(1, "State is required"),
    cityId: z.string().min(1, "City is required"),
    address: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const qty = Number(data.quantity || 1);
    const moq = data.minOrderQuantity ? Number(data.minOrderQuantity) : 1;
    if (Number.isNaN(qty) || qty < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantity"],
        message: "Available quantity must be at least 1",
      });
    }
    if (data.minOrderQuantity && (Number.isNaN(moq) || moq < 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["minOrderQuantity"],
        message: "Minimum order quantity must be at least 1",
      });
    } else if (data.minOrderQuantity && !Number.isNaN(qty) && moq > qty) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["minOrderQuantity"],
        message: "Minimum order quantity cannot exceed available quantity",
      });
    }
  });

type ProductFormData = z.infer<typeof ProductFormSchema>;

interface Props {
  country: ICountry;
  categories: ICategory[];
  product?: IProduct;
  mode?: "create" | "edit";
}

const ProductForm = (props: Props) => {
  const { data: sessionData } = useSession();
  const router = useRouter();

  const [files, setFiles] = useState<File[] | undefined>([]);
  const [newFiles, setNewFiles] = useState<File[] | undefined>([]);
  const [selectedStateId, setSelectedStateId] = useState<string>("");
  const [cities, setCities] = useState<ICity[]>([]);
  const [selectedPhoto, setSelectedPhoto] =
    useState<SelectedImagePreview | null>(null);
  const [existingImages, setExistingImages] = useState<IExistingImage[] | null>(
    null
  );
  const [removedExistingImages, setRemovedExistingImages] = useState<string[]>(
    []
  );
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [duplicateWarning, setDuplicateWarning] = useState<{
    open: boolean;
    message?: string;
    formData: FormData | null;
  }>({ open: false, formData: null });

  const isVideoUploadAllowed = React.useMemo(() => {
    const user = sessionData?.user as any;
    return user?.subscriptionStatus === "active" || user?.role === "admin";
  }, [sessionData?.user]);

  const userLimitsQuery = useQuery({
    queryKey: ["user-upload-limits", sessionData?.accessToken],
    queryFn: () => fetchUserInfo(sessionData!.accessToken!),
    enabled: Boolean(props.mode !== "edit" && sessionData?.accessToken),
    staleTime: 30_000,
  });

  const uploadLimits = userLimitsQuery.data?.data?.uploadLimits;
  const currentProductCount = uploadLimits?.productCount;
  const productUploadLimit = uploadLimits?.postLimit;
  const hasReachedProductLimit =
    props.mode !== "edit" &&
    typeof productUploadLimit === "number" &&
    typeof currentProductCount === "number" &&
    currentProductCount >= productUploadLimit;

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    getValues,
  } = useForm<ProductFormData>({
    resolver: zodResolver(ProductFormSchema),
    defaultValues: {
      title: "",
      description: "",
      condition: "new",
      brand: "",
      model: "",
      specifications: "",
      price: "",
      quantity: "1",
      unit: "piece",
      minOrderQuantity: "1",
      warranty: "none",
      negotiable: false,
      categoryId: "",
      subcategoryId: "",
      stateId: "",
      cityId: "",
      address: "",
    },
  });

  const draftOwnerId = (sessionData?.user as any)?.id;

  const draftMeta = React.useMemo(() => ({ captions }), [captions]);

  const { hasRestoredDraft, lastSavedAt, clearDraft, discardDraft } =
    useFormDraft<ProductFormData, { captions: Record<string, string> }>({
      storageKey: "product-upload-draft",
      ownerId: draftOwnerId,
      enabled: props.mode !== "edit",
      watch,
      getValues,
      reset,
      meta: draftMeta,
      files,
      setFiles,
      onRestore: (payload, restoredFiles) => {
        if (
          payload.meta?.captions &&
          typeof payload.meta.captions === "object"
        ) {
          setCaptions(payload.meta.captions);
        }
        if (payload.fields?.stateId) {
          const stateId = String(payload.fields.stateId);
          setSelectedStateId(stateId);
          const stateData = props.country?.states?.find(
            (state) => String(state.id) === stateId
          );
          if (stateData) {
            setCities(stateData.cities || []);
          }
        }
        if (restoredFiles.length > 0) {
          const firstFile = restoredFiles[0];
          setSelectedPhoto({
            image: {
              url: URL.createObjectURL(firstFile),
              name: firstFile.name,
              file: firstFile,
            },
            fileName: firstFile.name,
          });
        }
      },
      onDiscard: () => {
        setSelectedStateId("");
        setCities([]);
        setCaptions({});
        setSelectedPhoto(null);
      },
    });

  const handleSuccess = (data: IProduct) => {
    if (props.mode !== "edit") {
      void clearDraft();
    }

    showToaster(
      `Product ${props.mode === "edit" ? "updated" : "created"} successfully`,
      "success"
    );

    const productId = props.mode === "edit" ? props.product?.id : data?.id;
    revalidateProductData({ productId }).catch((error) => {
      console.error("Failed to revalidate product tags:", error);
    });

    if (productId) {
      router.push(`/products/${productId}`);
    } else {
      router.push("/products/me");
    }
  };

  const createMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: (data) => handleSuccess(data?.data as IProduct),
    onError: (error: any) => {
      if (isDuplicateTitleError(error)) {
        return;
      }
      const serverMessage = extractServerErrorMessage(error);
      if (serverMessage.includes("product upload limit")) {
        showSubscriptionLimitToast(serverMessage, () =>
          router.push(SUBSCRIPTION_ROUTE)
        );
        return;
      }
      const errorMessage = serverMessage || "Failed to create product";
      showToaster(errorMessage, "destructive");
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateProduct,
    onSuccess: (data) => handleSuccess(data?.data as IProduct),
    onError: (error: any) => {
      const errorMessage =
        extractServerErrorMessage(error) || "Failed to update product";
      showToaster(errorMessage, "destructive");
    },
  });

  const onSubmit: SubmitHandler<ProductFormData> = async (payload) => {
    if (!sessionData?.user || !sessionData?.accessToken) {
      showToaster("Please login to continue", "destructive");
      return;
    }

    if (props.mode !== "edit" && hasReachedProductLimit) {
      showSubscriptionLimitToast(
        `You have reached your product upload limit (${productUploadLimit}). Please upgrade your subscription to upload more products.`,
        () => router.push(SUBSCRIPTION_ROUTE)
      );
      return;
    }

    const totalMediaCount =
      props.mode === "edit"
        ? (existingImages?.length || 0) + (newFiles?.length || 0)
        : files?.length || 0;

    if (totalMediaCount < 2) {
      showToaster(
        "Please upload at least 2 images or videos of the product",
        "destructive"
      );
      return;
    }

    const formData = new FormData();
    const currentCategory = props.categories?.find(
      (cat) => cat.id === payload.categoryId
    );
    const serviceCategory =
      currentCategory?.name?.toLowerCase() === "services";

    formData.append("title", payload.title);
    formData.append("description", payload.description);
    formData.append(
      "condition",
      serviceCategory ? "not_applicable" : payload.condition
    );
    if (!serviceCategory && payload.brand) {
      formData.append("brand", payload.brand);
    }
    if (!serviceCategory && payload.model) {
      formData.append("model", payload.model);
    }
    if (payload.specifications) {
      formData.append("specifications", payload.specifications);
    }
    formData.append("price", String(extractNumFromString(String(payload.price))));
    formData.append("quantity", serviceCategory ? "1" : String(payload.quantity));
    formData.append("negotiable", String(Boolean(payload.negotiable)));
    formData.append("categoryId", payload.categoryId);
    if (payload.subcategoryId) {
      formData.append("subcategoryId", payload.subcategoryId);
    }
    formData.append("stateId", payload.stateId);
    formData.append("cityId", payload.cityId);
    if (payload.address) {
      formData.append("address", payload.address);
    }

    const parsedMoq = serviceCategory
      ? 1
      : Math.max(1, parseInt(payload.minOrderQuantity || "1", 10) || 1);

    formData.append(
      "meta",
      JSON.stringify({
        unit: serviceCategory ? "service" : payload.unit || "piece",
        minOrderQuantity: parsedMoq,
        warranty: serviceCategory ? "none" : payload.warranty || "none",
      })
    );

    if (props.mode === "edit" && removedExistingImages.length > 0) {
      removedExistingImages.forEach((imageId) => {
        formData.append("removedImages[]", imageId);
      });
    }

    const filesToUpload = props.mode === "edit" ? newFiles || [] : files || [];
    filesToUpload.forEach((file) => {
      formData.append("files[]", file);
    });

    appendCaptionsToFormData(formData, filesToUpload, captions, existingImages);

    const resetAfterSubmit = async () => {
      if (props.mode !== "edit") {
        await clearDraft();
      }
      reset();
      setFiles([]);
      setNewFiles([]);
      setSelectedPhoto(null);
      setExistingImages(null);
      setRemovedExistingImages([]);
      setCaptions({});
    };

    try {
      if (props.mode === "edit" && props.product?.id) {
        await updateMutation.mutateAsync({
          formData,
          accessToken: sessionData.accessToken,
          productId: props.product.id,
        });
      } else {
        await createMutation.mutateAsync({
          formData,
          accessToken: sessionData.accessToken,
        });
      }

      await resetAfterSubmit();
    } catch (error) {
      if (props.mode !== "edit" && isDuplicateTitleError(error)) {
        setDuplicateWarning({
          open: true,
          message: extractServerErrorMessage(error),
          formData,
        });
        return;
      }
      console.error("Product submission error:", error);
      throw error;
    }
  };

  const handleSkipDuplicateWarning = async () => {
    if (!duplicateWarning.formData || !sessionData?.accessToken) {
      setDuplicateWarning({ open: false, formData: null });
      return;
    }

    const formData = duplicateWarning.formData;
    formData.set("allowDuplicateTitle", "true");

    try {
      await createMutation.mutateAsync({
        formData,
        accessToken: sessionData.accessToken,
      });
      setDuplicateWarning({ open: false, formData: null });
      await clearDraft();
      reset();
      setFiles([]);
      setNewFiles([]);
      setSelectedPhoto(null);
      setExistingImages(null);
      setRemovedExistingImages([]);
      setCaptions({});
    } catch (error) {
      setDuplicateWarning({ open: false, formData: null });
      console.error("Product submission error:", error);
    }
  };

  const watchedCategoryId = watch("categoryId");

  const isServiceCategory = React.useMemo(() => {
    const category = props.categories?.find(
      (cat) => cat.id === watchedCategoryId
    );
    return category?.name?.toLowerCase() === "services";
  }, [props.categories, watchedCategoryId]);

  const subcategoryOptions = React.useMemo((): ISelectOption[] => {
    const category = props.categories?.find(
      (cat) => cat.id === watchedCategoryId
    );
    if (!category || !Array.isArray(category.subcategories)) return [];
    return category.subcategories.map((subcat) => ({
      label: subcat.name,
      value: String(subcat.id),
    }));
  }, [props.categories, watchedCategoryId]);

  useEffect(() => {
    if (!selectedStateId) return;
    const stateData = props.country?.states?.find(
      (state) => String(state.id) === selectedStateId
    );
    if (stateData) {
      setCities(stateData.cities || []);
    }
  }, [selectedStateId, props.country?.states]);

  useEffect(() => {
    if (props.mode === "edit" && props.product) {
      if (props.product.files) {
        const imageUrls = props.product.files.map((img) => ({
          id: img.id,
          url: normalizeMediaUrl(img.fileUrl),
          itemId: img.productId,
          mimeType: isVideoFile(img) ? "video/mp4" : "image/jpeg",
        }));
        setExistingImages(imageUrls);
        setFiles([]);
        setNewFiles([]);

        const initialCaptions: Record<string, string> = {};
        props.product.files.forEach((img) => {
          initialCaptions[`image-${img.id}`] = getFileCaption(img);
        });
        setCaptions(initialCaptions);

        const defaultUrl = normalizeMediaUrl(
          props.product.defaultImageUrl || props.product.files[0]?.fileUrl
        );
        const defaultFile =
          props.product.files.find(
            (f) => normalizeMediaUrl(f.fileUrl) === defaultUrl
          ) || props.product.files[0];
        if (defaultFile) {
          const key = `image-${defaultFile.id}`;
          const dummyFile = new File([], key, {
            type: isVideoFile(defaultFile) ? "video/mp4" : "image/jpeg",
          });
          setSelectedPhoto({
            image: {
              url: normalizeMediaUrl(defaultFile.fileUrl),
              name: key,
              file: dummyFile,
            },
            fileName: key,
          });
        }
      }

      const stateId = String(props.product.stateId || "");
      setSelectedStateId(stateId);
      const stateData = props.country?.states?.find(
        (state) => String(state.id) === stateId
      );
      if (stateData) {
        setCities(stateData.cities || []);
      }

      const meta = parseProductMeta(props.product.meta);

      reset({
        title: props.product.title || "",
        description: props.product.description || "",
        condition: props.product.condition || "new",
        brand: props.product.brand || "",
        model: props.product.model || "",
        specifications: props.product.specifications || "",
        price: String(props.product.price || ""),
        quantity: String(props.product.quantity ?? 1),
        unit: meta.unit || "piece",
        minOrderQuantity: meta.minOrderQuantity
          ? String(meta.minOrderQuantity)
          : "1",
        warranty: meta.warranty || "none",
        negotiable: !!props.product.negotiable,
        categoryId: props.product.categoryId || "",
        subcategoryId:
          props.product.subcategoryId || props.product.subCategoryId || "",
        stateId,
        cityId: String(props.product.cityId || ""),
        address: props.product.address || "",
      });
    }
  }, [props.product, props.mode, props.country?.states, reset]);

  if (props.mode === "edit" && props.product?.availability === "sold") {
    return (
      <div className="p-10 w-full bg-white rounded-[0.625rem] border-[0.6px] border-grey100">
        <div className="text-center py-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Product Cannot Be Edited
          </h2>
          <p className="text-gray-600">
            This product is marked as sold. Mark it as available first if you
            wish to edit its details.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-10 w-full bg-white rounded-2xl border border-gray-200 shadow-sm md:max-w-[1000px] mx-auto">
      {props.mode !== "edit" && (
        <FormDraftBanner
          hasRestoredDraft={hasRestoredDraft}
          lastSavedAt={lastSavedAt}
          onDiscard={discardDraft}
        />
      )}
      <form onSubmit={handleSubmit(onSubmit)}>
        <TitleWithHR title="Product Details" className="mb-0" />

        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Product Title"
              name={field.name}
              type="text"
              placeholder="e.g. 50kg Dangote Cement, 5KVA Inverter, Executive Office Desk"
              wrapperClassName="mb-6"
              errorMessage={errors.title?.message}
            />
          )}
        />

        <article className="md:flex gap-6">
          <Controller
            name="categoryId"
            control={control}
            render={({ field }) => (
              <SelectInput
                inputProps={{ ...field }}
                name={field.name}
                formLabel="Category"
                placeholder="Select product category"
                value={field.value || ""}
                options={
                  props.categories?.map((c) => ({
                    label: c.name,
                    value: c.id,
                  })) || []
                }
                onValueChange={(value) => {
                  field.onChange(value);
                  setValue("subcategoryId", "");
                  const selected = props.categories?.find(
                    (c) => c.id === value
                  );
                  if (selected?.name?.toLowerCase() === "services") {
                    setValue("condition", "not_applicable");
                    setValue("quantity", "1");
                    setValue("minOrderQuantity", "1");
                    setValue("unit", "service");
                    setValue("brand", "");
                    setValue("model", "");
                    setValue("warranty", "none");
                  } else {
                    if (getValues("unit") === "service") {
                      setValue("unit", "piece");
                    }
                    if (getValues("condition") === "not_applicable") {
                      setValue("condition", "new");
                    }
                  }
                }}
                wrapperClassName="mb-6 w-full"
                errorMessage={errors.categoryId?.message}
              />
            )}
          />

          <Controller
            name="subcategoryId"
            control={control}
            render={({ field }) => (
              <SelectInput
                inputProps={{ ...field }}
                name={field.name}
                formLabel="Subcategory (Optional)"
                placeholder={
                  subcategoryOptions.length
                    ? "Select subcategory"
                    : "No subcategories available"
                }
                value={field.value || ""}
                disabled={!watchedCategoryId || subcategoryOptions.length === 0}
                options={subcategoryOptions}
                onValueChange={field.onChange}
                wrapperClassName="mb-6 w-full"
                errorMessage={errors.subcategoryId?.message}
              />
            )}
          />
        </article>

        {isServiceCategory ? (
          <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-sm text-blue-800">
              Service Listing: Condition, Brand, Model, Stock Quantity, and
              Warranty fields are automatically hidden for services.
            </p>
          </div>
        ) : (
          <article className="md:flex gap-6">
            <Controller
              name="condition"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  name={field.name}
                  formLabel="Condition"
                  placeholder="Select condition"
                  value={field.value || "new"}
                  options={PRODUCT_CONDITIONS}
                  onValueChange={field.onChange}
                  wrapperClassName="mb-6 md:w-1/3"
                  errorMessage={errors.condition?.message}
                />
              )}
            />

            <Controller
              name="brand"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Brand (Optional)"
                  name={field.name}
                  type="text"
                  placeholder="e.g. Samsung, Dangote, LG"
                  wrapperClassName="mb-6 md:w-1/3"
                  errorMessage={errors.brand?.message}
                />
              )}
            />

            <Controller
              name="model"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Model (Optional)"
                  name={field.name}
                  type="text"
                  placeholder="e.g. Model number or series"
                  wrapperClassName="mb-6 md:w-1/3"
                  errorMessage={errors.model?.message}
                />
              )}
            />
          </article>
        )}

        <TitleWithHR title="Pricing & Inventory" className="mb-6" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6 items-start">
          <Controller
            name="price"
            control={control}
            render={({ field }) => (
              <NumericFormat
                {...field}
                label={isServiceCategory ? "Service Rate" : "Unit Price"}
                prefix="₦"
                name={field.name}
                placeholder="e.g. 150,000"
                wrapperClassName="w-full"
                errorMessage={errors.price?.message}
                thousandSeparator={true}
                customInput={CustomInput}
              />
            )}
          />

          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <SelectInput
                inputProps={{ ...field }}
                name={field.name}
                formLabel="Unit of Measurement"
                placeholder="Select unit"
                value={field.value || "piece"}
                options={PRODUCT_UNITS}
                onValueChange={field.onChange}
                wrapperClassName="w-full"
                errorMessage={errors.unit?.message}
              />
            )}
          />

          <div className="flex items-center space-x-2 md:pt-8">
            <Controller
              name="negotiable"
              control={control}
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  id="negotiable"
                />
              )}
            />
            <Label htmlFor="negotiable" className="cursor-pointer">
              Price is negotiable
            </Label>
          </div>
        </div>

        {!isServiceCategory && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Controller
              name="quantity"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  type="number"
                  min="1"
                  label="Available Quantity"
                  name={field.name}
                  placeholder="Enter available quantity"
                  errorMessage={errors.quantity?.message}
                />
              )}
            />

            <Controller
              name="minOrderQuantity"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  type="number"
                  min="1"
                  label="Minimum Order Quantity"
                  name={field.name}
                  placeholder="e.g. 1"
                  errorMessage={errors.minOrderQuantity?.message}
                />
              )}
            />

            <Controller
              name="warranty"
              control={control}
              render={({ field }) => (
                <SelectInput
                  inputProps={{ ...field }}
                  name={field.name}
                  formLabel="Warranty"
                  placeholder="Select warranty"
                  value={field.value || "none"}
                  options={PRODUCT_WARRANTY_OPTIONS}
                  onValueChange={field.onChange}
                  errorMessage={errors.warranty?.message}
                />
              )}
            />
          </div>
        )}

        <TitleWithHR title="Product Location" className="mb-6" />

        <article className="md:flex gap-6">
          <Controller
            name="stateId"
            control={control}
            render={({ field }) => (
              <SelectInput
                inputProps={{ ...field }}
                formLabel="State"
                value={field.value || ""}
                options={
                  props.country?.states?.map((state) => ({
                    label: state.name,
                    value: String(state.id),
                  })) || []
                }
                onValueChange={(value) => {
                  field.onChange(value);
                  setSelectedStateId(value);
                  setValue("cityId", "");
                }}
                name={field.name}
                placeholder="Select state"
                wrapperClassName="mb-6 md:w-1/2"
                errorMessage={errors.stateId?.message}
              />
            )}
          />

          <Controller
            name="cityId"
            control={control}
            render={({ field }) => (
              <SelectInput
                inputProps={{ ...field }}
                formLabel="City"
                name={field.name}
                value={field.value || ""}
                options={
                  cities?.map((city) => ({
                    label: city.name,
                    value: String(city.id),
                  })) || []
                }
                disabled={!cities?.length}
                placeholder="Select city"
                wrapperClassName="mb-6 md:w-1/2"
                onValueChange={field.onChange}
                errorMessage={errors.cityId?.message}
              />
            )}
          />
        </article>

        <Controller
          name="address"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Location (Optional)"
              name={field.name}
              type="text"
              placeholder="e.g. Plot 14, Lekki Phase 1"
              wrapperClassName="mb-6"
              errorMessage={errors.address?.message}
            />
          )}
        />

        <TitleWithHR title="Description & Specifications" className="mb-6" />

        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <TextArea
              {...field}
              label="Description"
              name={field.name}
              rows={5}
              placeholder="Provide a clear description of the product, its condition, and delivery/pickup details"
              wrapperClassName="mb-6"
              errorMessage={errors.description?.message}
            />
          )}
        />

        <Controller
          name="specifications"
          control={control}
          render={({ field }) => (
            <TextArea
              {...field}
              label="Technical Specifications (Optional)"
              name={field.name}
              rows={4}
              placeholder="List dimensions, capacity, warranty, or other specifications"
              wrapperClassName="mb-6"
              errorMessage={errors.specifications?.message}
            />
          )}
        />

        <TitleWithHR title="Product Media" className="mb-6" />

        <article className="mb-6">
          <span className="mb-2 font-medium text-grey6 text-sm block">
            Add at least 2 photos or videos of your product here (max 10 files).
          </span>
          <span className="mb-6 font-medium text-grey6 text-sm block">
            Supported formats: PNG, JPG, JPEG, WEBP, GIF for images and MP4,
            WEBP, MOV for videos (videos available to subscribed users).
          </span>
          <NewImagePreview
            existingImages={existingImages}
            format="multiple"
            name="files"
            files={props.mode === "edit" ? newFiles : files}
            setFiles={props.mode === "edit" ? setNewFiles : setFiles}
            selectedPhoto={selectedPhoto as SelectedImagePreview}
            setSelectedPhoto={setSelectedPhoto}
            fileType="both"
            isVideoUploadAllowed={isVideoUploadAllowed}
            maxFileNumber={10}
            captions={captions}
            onCaptionChange={(key, value) =>
              setCaptions((prev) => ({ ...prev, [key]: value }))
            }
            captionPlaceholder="e.g. Front view, Packaging, Close-up"
            captionSuggestions={PRODUCT_CAPTION_SUGGESTIONS}
            onRemoveNewFile={(removedName) => {
              setCaptions((prev) => {
                const next = { ...prev };
                delete next[removedName];
                return next;
              });
            }}
            onRemoveExistingImage={(imageId) => {
              setRemovedExistingImages((prev) => [...prev, imageId]);
              setExistingImages((prev) =>
                prev ? prev.filter((img) => img.id !== imageId) : null
              );
              setCaptions((prev) => {
                const next = { ...prev };
                delete next[`image-${imageId}`];
                return next;
              });
            }}
          />
        </article>

        <article className="mb-6 flex flex-col-reverse md:flex-row md:justify-end gap-3">
          <CustomButton
            variant="tertiary"
            type="button"
            onClick={() => router.back()}
          >
            Cancel
          </CustomButton>
          <CustomButton
            className="mb-2 md:mb-0"
            type="submit"
            loading={
              isSubmitting ||
              createMutation.isPending ||
              updateMutation.isPending
            }
          >
            {props.mode === "edit" ? "Update Product" : "Post Product"}
          </CustomButton>
        </article>
      </form>
      <DuplicateTitleWarningDialog
        open={duplicateWarning.open}
        onOpenChange={(open) => {
          if (!open && !createMutation.isPending) {
            setDuplicateWarning({ open: false, formData: null });
          }
        }}
        entityType="product"
        message={duplicateWarning.message}
        isSubmitting={createMutation.isPending}
        onCancel={() => setDuplicateWarning({ open: false, formData: null })}
        onConfirm={handleSkipDuplicateWarning}
      />
    </div>
  );
};

export default ProductForm;
